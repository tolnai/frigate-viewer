import VLCPlayer, {VLCStateChangeEvent} from '@lunarr/vlc-player';
import React, {FC, useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {format} from 'date-fns';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {ZoomableView} from '../../components/ZoomableView';
import {LivePreview} from './LivePreview';
import {Icon} from '../../components/icons/Icon';
import {
  askNotificationPermission,
  hideLiveAlarm,
  showLiveAlarm,
} from '../../helpers/liveAlarm';
import {
  liveStatus,
  shouldAlarm,
  shouldGiveUp,
  shouldReconnect,
  wasSuspended,
} from './liveStatus';
import {messages} from './messages';
import {useDateLocale} from '../../helpers/locale';
import {StatusBadge} from './StatusBadge';
import {
  enterPip,
  pipSupported,
  useAppVisible,
  usePipMode,
} from '../../helpers/pip';

const vlcOptions = ['--rtsp-tcp'];
// Options of the stream. Options of the player (vlcOptions) can't change these, the player
// sets 1.5 s caching for every stream.
const streamOptions = [
  // Buffer before the playback starts.
  ':network-caching=500',
  // Must hold a whole keyframe. A keyframe that does not fit is dropped, and the video starts
  // only with the next one. Daylight keyframes of a 2560x1440 camera are around 500 KB.
  ':rtsp-frame-buffer-size=2000000',
];

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    height: '100%',
    backgroundColor: 'black',
  },
  player: {
    width: '100%',
    height: '100%',
  },
  stillImage: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'black',
  },
  pipBadge: {
    top: 'auto',
    bottom: 8,
  },
  loading: {
    position: 'absolute',
    right: 12,
    top: 56,
  },
  tools: {
    position: 'absolute',
    left: 8,
    top: 8,
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    minWidth: 40,
    height: 40,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 4,
    backgroundColor: '#000000a0',
  },
  buttonText: {
    color: 'white',
  },
});

interface IRtspPreviewProps {
  cameraName: string;
  url: string;
  streamName: string;
  onNextStream?: () => void;
  // The stream showed no picture for some time. Called once, the stream is still tried again.
  onFail: () => void;
  // One of several cameras on the screen: plays with sound, only the mute button is shown.
  compact?: boolean;
  // Replaces the notification of the stopped picture: called with true when it is due, again
  // when it repeats, and with false when the picture is back.
  onAlarm?: (on: boolean, lastPictureAt: number) => void;
}

export const RtspPreview: FC<IRtspPreviewProps> = ({
  cameraName,
  url,
  streamName,
  onNextStream,
  onFail,
  compact = false,
  onAlarm,
}) => {
  const intl = useIntl();
  const dateLocale = useDateLocale();
  const active = useAppVisible();
  const pip = usePipMode();
  const [muted, setMuted] = useState(!compact);
  const volume = muted ? 0 : 100;
  const [pictureShown, setPictureShown] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [now, setNow] = useState(Date.now());
  // Time of the last picture, or of the opening while there was none.
  const lastPictureAt = useRef(Date.now());
  const lastAttemptAt = useRef(Date.now());
  const hadPicture = useRef(false);
  const alarmAt = useRef<number>(undefined);
  const failReported = useRef(false);
  const lastCheckAt = useRef(Date.now());

  // Every change of this key opens a new connection.
  const connection = `${url} ${attempt}`;

  // Without a player in the background the connection is closed, it is opened on return.
  // In picture-in-picture the video goes on.
  // Time in the background is not counted.
  useEffect(() => {
    if (active) {
      lastPictureAt.current = Date.now();
      lastAttemptAt.current = Date.now();
      lastCheckAt.current = Date.now();
    }
  }, [active]);

  useEffect(() => {
    setPictureShown(false);
  }, [connection, active]);

  const alarm = (on: boolean) => {
    if (onAlarm) {
      onAlarm(on, lastPictureAt.current);
    } else if (on) {
      showLiveAlarm(
        cameraName,
        'live_stopped',
        intl.formatMessage(messages['alarm.channel']),
        intl.formatMessage(messages['alarm.title'], {camera: cameraName}),
        intl.formatMessage(messages['alarm.text'], {
          time: format(lastPictureAt.current, 'pp', {locale: dateLocale}),
        }),
      );
    } else {
      hideLiveAlarm(cameraName);
    }
  };
  const alarmRef = useRef(alarm);
  alarmRef.current = alarm;

  useEffect(() => () => alarmRef.current(false), [cameraName]);

  const reconnect = () => {
    lastAttemptAt.current = Date.now();
    setAttempt(count => count + 1);
  };

  const check = () => {
    const time = Date.now();
    // After a stop of the app the stream is opened again: it starts like a new one.
    const suspended = wasSuspended(time - lastCheckAt.current);
    lastCheckAt.current = time;
    if (suspended) {
      lastPictureAt.current = time;
      lastAttemptAt.current = time;
      alarmAt.current = undefined;
      alarm(false);
    }
    const age = time - lastPictureAt.current;
    setNow(time);
    if (!failReported.current && shouldGiveUp(age, hadPicture.current)) {
      failReported.current = true;
      onFail();
    }
    if (shouldReconnect(age, time - lastAttemptAt.current)) {
      reconnect();
    }
    const sinceAlarm =
      alarmAt.current === undefined ? undefined : time - alarmAt.current;
    if (shouldAlarm(age, hadPicture.current, sinceAlarm)) {
      alarmAt.current = time;
      alarm(true);
    }
  };
  const checkRef = useRef(check);
  checkRef.current = check;

  useEffect(() => {
    if (!active) {
      return;
    }
    const timer = setInterval(() => checkRef.current(), 1000);
    return () => clearInterval(timer);
  }, [active]);

  const onPicture = () => {
    lastPictureAt.current = Date.now();
    setNow(lastPictureAt.current);
    if (!hadPicture.current) {
      hadPicture.current = true;
      askNotificationPermission();
    }
    if (alarmAt.current !== undefined) {
      alarmAt.current = undefined;
      alarm(false);
    }
  };

  const onBuffer = ({type}: VLCStateChangeEvent) => {
    // Sent by our patch of the player: the first picture, then once a second while new frames
    // are decoded.
    if (type === 'FirstFrame') {
      setPictureShown(true);
      onPicture();
    } else if (type === 'Frame') {
      onPicture();
    }
  };

  // A stream that ended or failed after showing a picture is opened again at once, otherwise
  // the next attempt comes with the timer.
  const onStreamEnd = () => {
    if (pictureShown) {
      reconnect();
    }
  };

  const age = now - lastPictureAt.current;
  const status = liveStatus(age, hadPicture.current);

  return (
    <View style={styles.wrapper}>
      <ZoomableView>
        {active && (
          <VLCPlayer
            key={connection}
            source={{
              uri: url,
              initOptions: vlcOptions,
              mediaOptions: streamOptions,
            }}
            continueAudioInBackground={false}
            showNowPlaying={false}
            volume={volume}
            onBuffer={onBuffer}
            style={styles.player}
            onError={onStreamEnd}
            onEnd={onStreamEnd}
          />
        )}
        {/* Zoomed together with the video, so the zoom stays when the video starts. */}
        {!pictureShown && (
          <View style={styles.stillImage}>
            <LivePreview cameraName={cameraName} zoomable={false} />
          </View>
        )}
      </ZoomableView>
      {!pictureShown && status !== 'images' && (
        <ActivityIndicator style={styles.loading} size="large" color="white" />
      )}
      <StatusBadge
        status={status}
        age={age}
        // The buttons of the picture-in-picture window are at the top.
        style={pip && styles.pipBadge}
        // Several cameras share the small window.
        dotOnly={pip && compact}
      />
      {!pip && (
        <View style={styles.tools}>
          <TouchableOpacity
            style={styles.button}
            onPress={() => setMuted(!muted)}>
            <Icon
              name={muted ? 'volume-x' : 'volume-2'}
              color="white"
              size={20}
            />
          </TouchableOpacity>
          {pipSupported && !compact && (
            <TouchableOpacity
              style={styles.button}
              accessibilityLabel={intl.formatMessage(messages.pip)}
              onPress={enterPip}>
              <Icon name="picture-in-picture-2" color="white" size={20} />
            </TouchableOpacity>
          )}
          {onNextStream && !compact && (
            <TouchableOpacity style={styles.button} onPress={onNextStream}>
              <Text style={styles.buttonText}>{streamName}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};
