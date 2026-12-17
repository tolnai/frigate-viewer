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
import VLCPlayer, {
  VLCPlayerInstance,
  VLCProgressEvent,
} from '@lunarr/vlc-player';
import RNFetchBlob from 'rn-fetch-blob';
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
  canVlcConnect,
} from '../../helpers/rest';
import Share from 'react-native-share';
import {clipFilename} from '../camera-events/eventHelpers';
import {ICameraEvent} from '../camera-events/CameraEvent';
import {IconOutline} from '@ant-design/icons-react-native';
import {TouchableHighlight} from 'react-native-gesture-handler';
import {useTheme, useStyles} from '../../helpers/colors';
import {useDateLocale} from '../../helpers/locale';
import {formatPlaybackTimestamp} from './playbackTime';

interface ICameraEventClipProps {
  event: ICameraEvent;
}

// Seconds of footage shown before and after the event.
const WINDOW_PADDING = 5 * 60;

interface IVideoPlayerProps {
  // Downloaded for sharing, and for playback when there is no streamUrl.
  clipUrl?: string;
  fileName?: string;
  streamUrl?: string;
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
    overlayWrapper: {
      position: 'absolute',
      left: 0,
      top: 0,
      width: '100%',
      height: '100%',
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.background,
    },
    errorText: {
      color: theme.text,
      fontSize: 18,
      textAlign: 'center',
    },
    progressText: {
      color: theme.text,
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
  const [stopped, setStopped] = useState(false);
  const [progressInfo, setProgressInfo] = useState<VLCProgressEvent>();
  const player = useRef<VLCPlayerInstance>(null);
  const server = useAppSelector(selectServer);
  const [uri, setUri] = useState<string | undefined>(streamUrl);
  const [loading, setLoading] = useState<boolean>(!streamUrl);
  const initialSeekDone = useRef(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string>();
  // Position of the slider while it is dragged.
  const [scrubTime, setScrubTime] = useState<number>();
  const pausedByScrub = useRef(false);
  const scrubEnd = useRef<NodeJS.Timeout>();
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

  const resumeIfStopped = useCallback(() => {
    if (player.current && stopped) {
      player.current.resume(true);
      setStopped(false);
    }
  }, [stopped]);

  const onPaused = useCallback(
    (pause: boolean) => {
      resumeIfStopped();
      setPaused(pause);
    },
    [resumeIfStopped],
  );

  // The player does not stop by itself in the background.
  const pausedByApp = useRef(false);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background' && !paused) {
        pausedByApp.current = true;
        setPaused(true);
      } else if (state === 'active' && pausedByApp.current) {
        pausedByApp.current = false;
        setPaused(false);
      }
    });
    return () => subscription.remove();
  }, [paused]);

  const onProgress = useCallback(
    (info: VLCProgressEvent) => {
      setProgressInfo(info);
      if (eventRange && !initialSeekDone.current && info.duration > 0) {
        initialSeekDone.current = true;
        player.current?.seek(eventRange.start);
      }
    },
    [eventRange],
  );

  const onEnd = () => {
    setProgressInfo({
      duration: 0,
      ...progressInfo,
      currentTime: progressInfo?.duration || 0,
    });
  };

  const onStopped = useCallback(() => {
    setStopped(true);
  }, []);

  const seek = useCallback(
    (pos: number) => {
      if (player.current) {
        resumeIfStopped();
        player.current.seek(pos);
        // A paused player does not report its new position.
        setProgressInfo(info => info && {...info, currentTime: pos});
      }
    },
    [resumeIfStopped],
  );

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
    const filePath = `${RNFetchBlob.fs.dirs.CacheDir}/${fileName}`;
    RNFetchBlob.session('playback').dispose();
    await RNFetchBlob.config({
      fileCache: true,
      session: 'playback',
      path: filePath,
    }).fetch('GET', clipUrl, authorizationHeader(server));
    return filePath;
  }, [clipUrl, fileName, server]);

  useEffect(() => {
    if (streamUrl) {
      initialSeekDone.current = false;
      setUri(streamUrl);
      setLoading(false);
      return;
    }
    if (!clipUrl) {
      return;
    }
    (async () => {
      try {
        setLoading(true);
        const dirs = RNFetchBlob.fs.dirs;
        const filePath = `${dirs.CacheDir}/${fileName}`;
        RNFetchBlob.session('playback').dispose();
        const downloader = RNFetchBlob.config({
          fileCache: true,
          session: 'playback',
          path: filePath,
        });
        await downloader
          .fetch('GET', clipUrl, authorizationHeader(server))
          .progress((received, total) => {
            const progress = Math.round((received / total) * 100);
            setProgress(progress);
          });
        setUri(filePath);
        setLoading(false);
      } catch (err) {
        crashlytics().recordError(err as Error);
        setLoading(false);
        setError(JSON.stringify(err));
      }
    })();
  }, [clipUrl, server, streamUrl]);

  const share = async () => {
    try {
      const filePath = streamUrl ? await download() : uri;
      await Share.open({url: `file://${filePath}`});
    } catch (err) {
      crashlytics().recordError(err as Error);
    }
  };

  if (error) {
    return (
      <View style={styles.overlayWrapper}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.overlayWrapper}>
        <ActivityIndicator size="large" color={theme.text} />
        <Text style={styles.progressText}>{progress}%</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      {uri && (
        <ZoomableView>
          <VideoHUD
            paused={paused}
            currentTime={progressInfo?.currentTime}
            duration={progressInfo?.duration}
            onPaused={onPaused}
            onSeek={seek}>
            <VLCPlayer
              ref={player}
              paused={paused}
              source={{uri}}
              style={[styles.player]}
              onProgress={onProgress}
              onStopped={onStopped}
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
            <IconOutline name="share-alt" color="white" size={20} />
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

  // Servers that VLC can't connect to keep the download path.
  const stream = useMemo(() => {
    if (!canVlcConnect(server)) {
      return undefined;
    }
    const now = Math.floor(Date.now() / 1000);
    const eventEnd = event.end_time || now;
    const windowStart = Math.floor(event.start_time - WINDOW_PADDING);
    const windowEnd = Math.min(eventEnd + WINDOW_PADDING, now);
    const url = buildVodUrl(server, event.camera, windowStart, windowEnd);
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
  }, [event, server]);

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
