import React, {FC} from 'react';
import {View, ViewProps} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import {usePinchZoom} from './usePinchZoom';

type IZoomableViewProps = ViewProps;

export const ZoomableView: FC<IZoomableViewProps> = ({
  style,
  children,
  ...viewProps
}) => {
  const {gesture, animatedStyle, onLayout} = usePinchZoom({
    requireTwoTouches: true,
  });
  const gestures = Gesture.Race(Gesture.Native(), gesture);

  return (
    <GestureDetector gesture={gestures}>
      <View
        style={[{width: '100%', height: '100%'}, style]}
        onLayout={onLayout}
        {...viewProps}>
        <Animated.View style={[{width: '100%', height: '100%'}, animatedStyle]}>
          {children}
        </Animated.View>
      </View>
    </GestureDetector>
  );
};
