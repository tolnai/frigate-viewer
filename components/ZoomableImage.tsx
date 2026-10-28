import React, {FC} from 'react';
import {ImageProps, View} from 'react-native';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import {usePinchZoom} from './usePinchZoom';

type IZoomableImageProps = ImageProps;

export const ZoomableImage: FC<IZoomableImageProps> = ({
  style,
  ...imageProps
}) => {
  const {gesture, animatedStyle, onLayout} = usePinchZoom();
  const gestures = Gesture.Race(Gesture.Native(), gesture);

  return (
    <GestureDetector gesture={gestures}>
      <View style={style} onLayout={onLayout}>
        <Animated.Image style={[{flex: 1}, animatedStyle]} {...imageProps} />
      </View>
    </GestureDetector>
  );
};
