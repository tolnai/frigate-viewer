import {IconOutline} from '@ant-design/icons-react-native';
import VLCPlayer, {
  VLCPlayerInstance,
  VLCStateChangeEvent,
} from '@lunarr/vlc-player';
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
import {LivePreview} from './LivePreview';

// The picture appears with the first keyframe. Some cameras send one only every 10 seconds.
const START_TIMEOUT = 30000;
// No picture for this long means that the stream is down.
const STALL_TIMEOUT = 15000;

const vlcOptions = ['--rtsp-tcp', '--network-caching=500'];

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
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'black',
  },
  loading: {
    position: 'absolute',
    right: 12,
    top: 12,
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
  // The stream can't be opened, or it stopped and can't be reopened.
  onFail: () => void;
}

export const RtspPreview: FC<IRtspPreviewProps> = ({
  cameraName,
  url,
  streamName,
  onNextStream,
  onFail,
}) => {
  const [active, setActive] = useState(AppState.currentState !== 'background');
  const [muted, setMuted] = useState(true);
  const volume = muted ? 0 : 100;
  const player = useRef<VLCPlayerInstance>(null);
  const [playing, setPlaying] = useState(false);
  const [pictureShown, setPictureShown] = useState(false);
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

  const watchForStall = useCallback((timeout: number) => {
    clearTimeout(stallTimer.current);
    stallTimer.current = setTimeout(() => reconnectRef.current(), timeout);
  }, []);

  useEffect(() => {
    setPlaying(false);
    setPictureShown(false);
    if (active) {
      watchForStall(START_TIMEOUT);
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
    watchForStall(STALL_TIMEOUT);
  };

  const onVideoStateChange = ({type}: VLCStateChangeEvent) => {
    applyVolume();
    // Sent by our patch of the player.
    if (type === 'FirstFrame') {
      setPictureShown(true);
    }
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
            onVideoStateChange={onVideoStateChange}
            style={styles.player}
            onProgress={onProgress}
            onError={reconnect}
            onEnd={reconnect}
          />
        </ZoomableView>
      )}
      {!pictureShown && (
        <>
          <View style={styles.stillImage}>
            <LivePreview cameraName={cameraName} />
          </View>
          <ActivityIndicator
            style={styles.loading}
            size="large"
            color="white"
          />
        </>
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
