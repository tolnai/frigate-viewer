import React, {FC, useState} from 'react';
import {DimensionValue, Text, TouchableOpacity, View} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import {useTheme, useStyles} from '../../helpers/colors';
import {formatVideoTime} from '../../helpers/locale';
import {Icon} from '../../components/icons/Icon';

const BALL_SIZE = 18;

interface IProgressBarProps {
  paused: boolean;
  currentTime: number;
  duration: number;
  marker?: {start: number; end: number};
  // Parts without recording.
  gaps?: {start: number; end: number}[];
  onPausePress?: (paused: boolean) => void;
  muted?: boolean;
  onMutePress?: (muted: boolean) => void;
  // Position while dragging, undefined when the dragging ends.
  onScrub?: (pos?: number) => void;
  onSeek?: (pos: number) => void;
}

export const ProgressBar: FC<IProgressBarProps> = ({
  paused,
  currentTime,
  duration,
  marker,
  gaps,
  onPausePress,
  muted,
  onMutePress,
  onScrub,
  onSeek,
}) => {
  const styles = useStyles(({theme}) => ({
    playerBar: {
      position: 'absolute',
      left: 0,
      bottom: 0,
      width: '100%',
      height: 52,
      paddingRight: 12,
      backgroundColor: theme.overlay,
      flexDirection: 'row',
      alignItems: 'center',
    },
    button: {
      width: 56,
      height: 52,
      alignItems: 'center',
      justifyContent: 'center',
    },
    muteButton: {
      width: 44,
      height: 52,
      marginRight: -12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: {
      minWidth: 40,
      fontSize: 13,
      fontWeight: '600',
      color: theme.text,
      textAlign: 'center',
    },
    touchArea: {
      flex: 1,
      height: 52,
      marginHorizontal: 12,
      justifyContent: 'center',
    },
    track: {
      height: 6,
      borderRadius: 3,
      backgroundColor: theme.border,
    },
    progress: {
      height: '100%',
      borderRadius: 3,
      backgroundColor: theme.text,
    },
    eventMarker: {
      position: 'absolute',
      top: -4,
      height: 14,
      minWidth: 4,
      borderRadius: 2,
      backgroundColor: '#b7791f',
    },
    gap: {
      position: 'absolute',
      top: 0,
      height: '100%',
      minWidth: 2,
      backgroundColor: theme.background,
    },
    ball: {
      position: 'absolute',
      top: (52 - BALL_SIZE) / 2,
      marginLeft: -BALL_SIZE / 2,
      width: BALL_SIZE,
      height: BALL_SIZE,
      borderRadius: BALL_SIZE / 2,
      backgroundColor: theme.text,
    },
  }));
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [dragged, setDragged] = useState<number>();

  const position = dragged ?? currentTime;
  const percentage = (time: number) =>
    `${
      duration > 0 ? Math.max(0, Math.min(100, (time / duration) * 100)) : 0
    }%` as DimensionValue;

  const timeAt = (x: number) =>
    width > 0 ? Math.max(0, Math.min(1, x / width)) * duration : 0;

  const drag = (x: number) => {
    const time = timeAt(x);
    setDragged(time);
    onScrub?.(time);
  };

  const gesture = Gesture.Pan()
    .runOnJS(true)
    .minDistance(0)
    .onBegin(({x}) => drag(x))
    .onUpdate(({x}) => drag(x))
    .onFinalize(({x}, success) => {
      setDragged(undefined);
      if (success) {
        onSeek?.(timeAt(x));
      }
      onScrub?.(undefined);
    });

  return (
    <View style={styles.playerBar}>
      <TouchableOpacity
        style={styles.button}
        onPress={() => onPausePress?.(!paused)}>
        <Icon name={paused ? 'play' : 'pause'} color={theme.text} size={32} />
      </TouchableOpacity>
      <Text style={styles.text}>{formatVideoTime(position)}</Text>
      <GestureDetector gesture={gesture}>
        <View
          style={styles.touchArea}
          onLayout={event => setWidth(event.nativeEvent.layout.width)}>
          <View style={styles.track}>
            {marker && duration > 0 && (
              <View
                style={[
                  styles.eventMarker,
                  {
                    left: percentage(marker.start),
                    width: percentage(marker.end - marker.start),
                  },
                ]}
              />
            )}
            <View style={[styles.progress, {width: percentage(position)}]} />
            {duration > 0 &&
              gaps?.map(gap => (
                <View
                  key={gap.start}
                  style={[
                    styles.gap,
                    {
                      left: percentage(gap.start),
                      width: percentage(gap.end - gap.start),
                    },
                  ]}
                />
              ))}
          </View>
          <View style={[styles.ball, {left: percentage(position)}]} />
        </View>
      </GestureDetector>
      <Text style={styles.text}>{formatVideoTime(duration)}</Text>
      {onMutePress && (
        <TouchableOpacity
          style={styles.muteButton}
          onPress={() => onMutePress(!muted)}>
          <Icon
            name={muted ? 'volume-x' : 'volume-2'}
            color={theme.text}
            size={24}
          />
        </TouchableOpacity>
      )}
    </View>
  );
};
