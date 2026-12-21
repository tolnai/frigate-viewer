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
  useRest,
} from '../../helpers/rest';
import Share from 'react-native-share';
import {clipFilename} from '../camera-events/eventHelpers';
import {ICameraEvent} from '../camera-events/CameraEvent';
import {TouchableHighlight} from 'react-native-gesture-handler';
import {useTheme, useStyles} from '../../helpers/colors';
import {useDateLocale} from '../../helpers/locale';
import {formatPlaybackTimestamp} from './playbackTime';
import {
  buildTimeline,
  IRecording,
  ITimeline,
  timelineGaps,
  toPlayerTime,
  toWindowTime,
  withVideoLength,
} from './recordingTimeline';
import {Icon} from '../../components/icons/Icon';
import {enterPip, pipSupported, usePipMode} from '../../helpers/pip';
import {messages as previewMessages} from '../camera-preview/messages';
import {useIntl} from 'react-intl';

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
  // End of the recordings of the camera in the stream. With the start time and the camera,
  // the slider shows the time of the recordings, also where they are missing.
  endTime?: number;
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
  endTime,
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
      flexDirection: 'row',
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
  const intl = useIntl();

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(playbackMuted);
  const onMuted = (value: boolean) => {
    playbackMuted = value;
    setMuted(value);
  };
  const [ended, setEnded] = useState(false);
  const pip = usePipMode();
  // Closing the picture-in-picture window leaves the app in the background: stop there.
  const wasPip = useRef(false);
  useEffect(() => {
    if (pip) {
      wasPip.current = true;
      return;
    }
    if (!wasPip.current) {
      return;
    }
    wasPip.current = false;
    const timer = setTimeout(() => {
      if (AppState.currentState === 'background') {
        setPaused(true);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [pip]);
  // A player that reached the end can't seek or play, a new one replaces it.
  const [playerKey, setPlayerKey] = useState(0);
  const [progressInfo, setProgressInfo] = useState<VLCProgressEvent>();
  const player = useRef<VLCPlayerRef>(null);
  const server = useAppSelector(selectServer);
  // Position to seek to when the new player starts.
  const pendingSeek = useRef<number>(undefined);
  // Undefined while it is read, null when the stream has no timeline.
  const [timeline, setTimeline] = useState<ITimeline | null>();
  const {get} = useRest();

  const timelineWindow =
    cameraName && startTime !== undefined && endTime !== undefined
      ? {cameraName, startTime, endTime}
      : undefined;
  const timelineKey = timelineWindow && JSON.stringify(timelineWindow);
  useEffect(() => {
    if (!timelineWindow) {
      setTimeline(null);
      return;
    }
    setTimeline(undefined);
    let current = true;
    get<IRecording[]>(server, `${timelineWindow.cameraName}/recordings`, {
      queryParams: {
        after: `${timelineWindow.startTime}`,
        before: `${timelineWindow.endTime}`,
      },
    })
      .then(recordings => {
        if (current) {
          setTimeline(
            buildTimeline(
              recordings,
              timelineWindow.startTime,
              timelineWindow.endTime,
            ),
          );
        }
      })
      .catch(() => current && setTimeline(null));
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timelineKey, server]);

  const videoLength = progressInfo?.duration;
  const activeTimeline = useMemo(
    () =>
      timeline && videoLength
        ? withVideoLength(timeline, videoLength)
        : timeline ?? undefined,
    [timeline, videoLength],
  );
  // The slider, the timestamp and the seeking use the time of the recordings (shown time).
  const toShown = (playerTime: number) =>
    activeTimeline ? toWindowTime(activeTimeline, playerTime) : playerTime;
  const toPlayer = (shownTime: number, active = activeTimeline) =>
    active ? toPlayerTime(active, shownTime) : shownTime;
  const shownDuration = activeTimeline?.duration ?? progressInfo?.duration;
  const shownTime = progressInfo && toShown(progressInfo.currentTime);
  const gaps = useMemo(
    () =>
      activeTimeline &&
      timelineGaps(activeTimeline, Math.max(3, activeTimeline.duration / 200)),
    [activeTimeline],
  );
  // Position of the slider while it is dragged.
  const [scrubTime, setScrubTime] = useState<number>();
  const pausedByScrub = useRef(false);
  const scrubEnd = useRef<ReturnType<typeof setTimeout>>(undefined);
  const timestamp =
    progressInfo &&
    startTime !== undefined &&
    formatPlaybackTimestamp(startTime, scrubTime ?? shownTime!, dateLocale);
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
    // Waits for the timeline, the position is in shown time.
    if (
      pendingSeek.current !== undefined &&
      info.duration > 0 &&
      timeline !== undefined
    ) {
      const target = toPlayer(
        pendingSeek.current,
        timeline ? withVideoLength(timeline, info.duration) : undefined,
      );
      player.current?.seek(target);
      setProgressInfo({...info, currentTime: target});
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

  // `pos` is shown time.
  const seek = (pos: number) => {
    const playerPos = toPlayer(pos);
    if (ended) {
      restart(pos);
      setPaused(false);
    } else {
      player.current?.seek(playerPos);
    }
    // A paused player does not report its new position.
    setProgressInfo(info => info && {...info, currentTime: playerPos});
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
      // Only without a timeline, the shown time is the player time.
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
            currentTime={shownTime}
            duration={shownDuration}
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
      {progressInfo && !pip && (
        <ProgressBar
          paused={paused && !pausedByScrub.current}
          currentTime={scrubTime ?? shownTime!}
          duration={shownDuration!}
          marker={eventRange}
          gaps={gaps}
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
      {!pip && (clipUrl || (pipSupported && streamUrl)) && (
        <View style={styles.tools}>
          {clipUrl && (
            <TouchableHighlight style={styles.tool} onPress={share}>
              <Icon name="share-2" color="white" size={20} />
            </TouchableHighlight>
          )}
          {pipSupported && streamUrl && (
            <TouchableHighlight
              style={styles.tool}
              accessibilityLabel={intl.formatMessage(previewMessages.pip)}
              onPress={enterPip}>
              <Icon name="picture-in-picture-2" color="white" size={20} />
            </TouchableHighlight>
          )}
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
          endTime: windowEnd,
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
          endTime={stream?.endTime}
          cameraName={event.camera}
          eventRange={stream?.eventRange}
        />
      </View>
    </View>
  );
};
