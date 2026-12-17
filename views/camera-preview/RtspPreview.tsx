import {IconOutline} from '@ant-design/icons-react-native';
import VLCPlayer from '@lunarr/vlc-player';
import React, {FC, useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  AppState,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {ZoomableView} from '../../components/ZoomableView';

// No picture for this long means that the stream is down.
const STALL_TIMEOUT = 15000;

// The native player ignores the last option, hence the trailing empty one.
const vlcOptions = ['--rtsp-tcp', '--network-caching=500', ''];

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
  loading: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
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
  url: string;
  streamName: string;
  onNextStream?: () => void;
  // The stream can't be opened, or it stopped and can't be reopened.
  onFail: () => void;
}

export const RtspPreview: FC<IRtspPreviewProps> = ({
  url,
  streamName,
  onNextStream,
  onFail,
}) => {
  const [active, setActive] = useState(AppState.currentState !== 'background');
  const [muted, setMuted] = useState(true);
  const volume = muted ? 0 : 100;
  const player = useRef<VLCPlayer>(null);
  const [playing, setPlaying] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const stallTimer = useRef<NodeJS.Timeout>();

  // Every change of this key opens a new connection.
  const connection = `${url} ${attempt}`;

  // The player does not stop by itself in the background.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setActive(state !== 'background'),
    );
    return () => subscription.remove();
  }, []);

  const reconnect = useCallback(() => {
    if (playing) {
      setAttempt(count => count + 1);
    } else {
      onFail();
    }
  }, [playing, onFail]);

  const reconnectRef = useRef(reconnect);
  reconnectRef.current = reconnect;

  const watchForStall = useCallback(() => {
    clearTimeout(stallTimer.current);
    stallTimer.current = setTimeout(
      () => reconnectRef.current(),
      STALL_TIMEOUT,
    );
  }, []);

  useEffect(() => {
    setPlaying(false);
    if (active) {
      watchForStall();
    }
    return () => clearTimeout(stallTimer.current);
  }, [connection, active, watchForStall]);

  // The native player drops the volume set before it is created, so set it again on start.
  const applyVolume = () => player.current?.setNativeProps({volume});

  const onProgress = () => {
    if (!playing) {
      applyVolume();
      setPlaying(true);
    }
    watchForStall();
  };

  return (
    <View style={styles.wrapper}>
      {active && (
        <ZoomableView>
          <VLCPlayer
            key={connection}
            ref={player}
            source={{uri: url}}
            initOptions={vlcOptions}
            volume={volume}
            onVideoStateChange={applyVolume}
            style={styles.player}
            onProgress={onProgress}
            onError={reconnect}
            onEnd={reconnect}
          />
        </ZoomableView>
      )}
      {!playing && (
        <View style={styles.loading} pointerEvents="none">
          <ActivityIndicator size="large" color="white" />
        </View>
      )}
      <View style={styles.tools}>
        <TouchableOpacity
          style={styles.button}
          onPress={() => setMuted(!muted)}>
          <IconOutline
            name="sound"
            color={muted ? 'gray' : 'white'}
            size={20}
          />
        </TouchableOpacity>
        {onNextStream && (
          <TouchableOpacity style={styles.button} onPress={onNextStream}>
            <Text style={styles.buttonText}>{streamName}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};
