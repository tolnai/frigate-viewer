import React, {
  FC,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {ActivityIndicator, AppState, Text, View} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import VLCPlayer, {VLCPlayerRef, VLCProgressEvent} from '@lunarr/vlc-player';
import BlobUtil from 'react-native-blob-util';
import crashlytics from '../../helpers/crashlytics';
import {ModalTopBar} from '../../components/ModalTopBar';
import {ZoomableView} from '../../components/ZoomableView';
import {selectServer} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {ProgressBar} from './ProgressBar';
import {ScrubPreview} from './ScrubPreview';
import {VideoHUD} from './VideoHUD';
import {
  authorizationHeader,
  buildServerApiUrl,
  buildVodUrl,
} from '../../helpers/rest';
import Share from 'react-native-share';
import {clipFilename} from '../camera-events/eventHelpers';
import {ICameraEvent} from '../camera-events/CameraEvent';
import {TouchableHighlight} from 'react-native-gesture-handler';
import {useTheme, useStyles} from '../../helpers/colors';
import {useDateLocale} from '../../helpers/locale';
import {formatPlaybackTimestamp} from './playbackTime';
import {Icon} from '../../components/icons/Icon';

interface ICameraEventClipProps {
  event: ICameraEvent;
}

// Seconds of footage shown before and after the event.
const WINDOW_PADDING = 5 * 60;

// Kept for the next video until the app is closed.
let playbackMuted = false;

interface IVideoPlayerProps {
  streamUrl?: string;
  // File to share. Sharing is not possible without it.
  clipUrl?: string;
  fileName?: string;
  // Time of the first frame, for the timestamp.
  startTime?: number;
  // Recording of this camera is previewed while dragging the slider.
  cameraName?: string;
  // Offsets in seconds from the start of the stream.
  eventRange?: {start: number; end: number};
}

export const VideoPlayer: FC<IVideoPlayerProps> = ({
  clipUrl,
  fileName = 'clip.mp4',
  streamUrl,
  startTime,
  cameraName,
  eventRange,
}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      height: '100%',
      backgroundColor: theme.background,
    },
    player: {
      width: '100%',
      height: '100%',
    },
    tools: {
      position: 'absolute',
      left: 0,
      top: 0,
    },
    tool: {
      padding: 12,
    },
    timestamp: {
      position: 'absolute',
      right: 4,
      top: 4,
      paddingHorizontal: 6,
      paddingVertical: 3,
      backgroundColor: '#000000a0',
    },
    timestampText: {
      color: 'white',
      fontSize: 12,
      fontWeight: '600',
    },
  }));
  const theme = useTheme();
  const dateLocale = useDateLocale();

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(playbackMuted);
  const onMuted = (value: boolean) => {
    playbackMuted = value;
    setMuted(value);
  };
  const [ended, setEnded] = useState(false);
  // A player that reached the end can't seek or play, a new one replaces it.
  const [playerKey, setPlayerKey] = useState(0);
  const [progressInfo, setProgressInfo] = useState<VLCProgressEvent>();
  const player = useRef<VLCPlayerRef>(null);
  const server = useAppSelector(selectServer);
  // Position to seek to when the new player starts.
  const pendingSeek = useRef<number>(undefined);
  // Position of the slider while it is dragged.
  const [scrubTime, setScrubTime] = useState<number>();
  const pausedByScrub = useRef(false);
  const scrubEnd = useRef<ReturnType<typeof setTimeout>>(undefined);
  const timestamp =
    progressInfo &&
    startTime !== undefined &&
    formatPlaybackTimestamp(
      startTime,
      scrubTime ?? progressInfo.currentTime,
      dateLocale,
    );
  const scrubPreviewUrl =
    scrubTime !== undefined && cameraName && startTime !== undefined
      ? buildServerApiUrl(
          server,
          [
            cameraName,
            'recordings',
            `${Math.round(startTime + scrubTime)}`,
            'snapshot.jpg',
          ],
          {height: 360},
        )
      : undefined;

  const restart = useCallback((pos: number) => {
    pendingSeek.current = pos;
    setEnded(false);
    setPlayerKey(key => key + 1);
  }, []);

  const onPaused = useCallback(
    (pause: boolean) => {
      if (ended && !pause) {
        restart(0);
      }
      setPaused(pause);
    },
    [ended, restart],
  );

  const onProgress = (info: VLCProgressEvent) => {
    if (pendingSeek.current !== undefined && info.duration > 0) {
      player.current?.seek(pendingSeek.current);
      setProgressInfo({...info, currentTime: pendingSeek.current});
      pendingSeek.current = undefined;
      return;
    }
    setProgressInfo(info);
  };

  const onEnd = () => {
    setEnded(true);
    setPaused(true);
    setProgressInfo(info => info && {...info, currentTime: info.duration});
  };

  const seek = (pos: number) => {
    if (ended) {
      restart(pos);
      setPaused(false);
    } else {
      player.current?.seek(pos);
    }
    // A paused player does not report its new position.
    setProgressInfo(info => info && {...info, currentTime: pos});
  };

  // Without preview images the video itself follows the slider.
  const followsSlider = !cameraName || startTime === undefined;

  const scrub = (pos?: number) => {
    clearTimeout(scrubEnd.current);
    if (pos !== undefined) {
      if (!followsSlider && !paused && !pausedByScrub.current) {
        pausedByScrub.current = true;
        setPaused(true);
      }
      setScrubTime(pos);
      return;
    }
    if (pausedByScrub.current) {
      pausedByScrub.current = false;
      setPaused(false);
    }
    // Keep the preview until the player shows the new position.
    scrubEnd.current = setTimeout(() => setScrubTime(undefined), 1000);
  };
  useEffect(() => () => clearTimeout(scrubEnd.current), []);

  const followedTime =
    followsSlider && scrubTime !== undefined
      ? Math.round(scrubTime)
      : undefined;
  useEffect(() => {
    if (followedTime !== undefined) {
      const timer = setTimeout(() => player.current?.seek(followedTime), 150);
      return () => clearTimeout(timer);
    }
  }, [followedTime]);

  const download = useCallback(async () => {
    if (!clipUrl) {
      return;
    }
    // Names come from the server, they must not lead out of the cache.
    const safeName = fileName.replace(/[^\p{L}\p{N}._-]/gu, '_');
    const filePath = `${BlobUtil.fs.dirs.CacheDir}/${safeName}`;
    BlobUtil.session('playback').dispose();
    await BlobUtil.config({
      fileCache: true,
      session: 'playback',
      path: filePath,
    }).fetch('GET', clipUrl, authorizationHeader(server));
    return filePath;
  }, [clipUrl, fileName, server]);

  useEffect(() => {
    pendingSeek.current = eventRange?.start;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streamUrl]);

  const share = async () => {
    try {
      const filePath = await download();
      await Share.open({url: `file://${filePath}`});
    } catch (err) {
      crashlytics().recordError(err as Error);
    }
  };

  return (
    <View style={styles.wrapper}>
      {streamUrl && (
        <ZoomableView>
          <VideoHUD
            paused={paused}
            currentTime={progressInfo?.currentTime}
            duration={progressInfo?.duration}
            onPaused={onPaused}
            onSeek={seek}>
            <VLCPlayer
              key={playerKey}
              ref={player}
              paused={paused}
              source={{uri: streamUrl}}
              volume={muted ? 0 : 100}
              style={[styles.player]}
              onProgress={onProgress}
              continueAudioInBackground={false}
              showNowPlaying={false}
              onEnd={onEnd}
            />
            {scrubPreviewUrl && <ScrubPreview url={scrubPreviewUrl} />}
          </VideoHUD>
        </ZoomableView>
      )}
      {progressInfo && (
        <ProgressBar
          paused={paused && !pausedByScrub.current}
          currentTime={scrubTime ?? progressInfo.currentTime}
          duration={progressInfo.duration}
          marker={eventRange}
          onPausePress={onPaused}
          muted={muted}
          onMutePress={onMuted}
          onScrub={scrub}
          onSeek={seek}
        />
      )}
      {timestamp && (
        <View style={styles.timestamp} pointerEvents="none">
          <Text style={styles.timestampText}>{timestamp}</Text>
        </View>
      )}
      {clipUrl && (
        <View style={styles.tools}>
          <TouchableHighlight style={styles.tool} onPress={share}>
            <Icon name="share-2" color="white" size={20} />
          </TouchableHighlight>
        </View>
      )}
    </View>
  );
};

export const CameraEventClip: NavigationFunctionComponent<
  ICameraEventClipProps
> = ({componentId, event}) => {
  const server = useAppSelector(selectServer);

  const clipUrl = useMemo(
    () => buildServerApiUrl(server, ['events', event.id, 'clip.mp4']),
    [event.id, server],
  );

  const fileName = useMemo(() => clipFilename(event), [event]);

  const stream = useMemo(() => {
    const now = Math.floor(Date.now() / 1000);
    const eventEnd = event.end_time || now;
    const windowStart = Math.floor(event.start_time - WINDOW_PADDING);
    const windowEnd = Math.min(eventEnd + WINDOW_PADDING, now);
    const url = buildVodUrl(event.camera, windowStart, windowEnd);
    return url
      ? {
          url,
          startTime: windowStart,
          eventRange: {
            start: event.start_time - windowStart,
            end: eventEnd - windowStart,
          },
        }
      : undefined;
  }, [event]);

  return (
    <View style={{flex: 1}}>
      <ModalTopBar
        title={`${event.camera} · ${event.label}`}
        onClose={() => Navigation.dismissModal(componentId)}
      />
      <View style={{flex: 1}}>
        <VideoPlayer
          clipUrl={clipUrl}
          fileName={fileName}
          streamUrl={stream?.url}
          startTime={stream?.startTime ?? event.start_time}
          cameraName={event.camera}
          eventRange={stream?.eventRange}
        />
      </View>
    </View>
  );
};
