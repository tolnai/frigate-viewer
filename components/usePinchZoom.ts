import {LayoutChangeEvent} from 'react-native';
import {Gesture} from 'react-native-gesture-handler';
import {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

const MAX_SCALE = 6;
const IDLE = 0;
const PANNING = 1;
const PINCHING = 2;

interface IUsePinchZoomOptions {
  // Only take over once a second finger is down, so single touches reach children.
  requireTwoTouches?: boolean;
}

/**
 * Pinch-to-zoom anchored at the fingers' focal point; zoom persists after release and
 * can be panned with one finger while zoomed. The gesture must be attached to a wrapper
 * that is NOT transformed; apply `animatedStyle` to an inner view.
 */
export const usePinchZoom = ({
  requireTwoTouches,
}: IUsePinchZoomOptions = {}) => {
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedScale = useSharedValue(1);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);
  const size = useSharedValue({width: 0, height: 0});
  const startFocal = useSharedValue({x: 0, y: 0});
  const startScale = useSharedValue(1);
  // The first update of a pinch sets its starting point.
  const pinchStarted = useSharedValue(false);
  // Only one of pan/pinch may move the image at a time.
  const mode = useSharedValue(IDLE);

  const onLayout = (event: LayoutChangeEvent) => {
    const {width, height} = event.nativeEvent.layout;
    size.value = {width, height};
  };

  const pinch = Gesture.Pinch()
    .manualActivation(!!requireTwoTouches)
    .onTouchesDown((event, manager) => {
      if (requireTwoTouches && event.numberOfTouches > 1) {
        manager.activate();
      }
    })
    .onStart(() => {
      mode.value = PINCHING;
      pinchStarted.value = false;
    })
    .onUpdate(event => {
      if (mode.value !== PINCHING) {
        return;
      }
      // When the second finger activates the pinch, the start event still has the position of
      // the first finger, so start from the first update, where both fingers are counted.
      if (!pinchStarted.value) {
        pinchStarted.value = true;
        // Start from wherever a pan left the image.
        savedScale.value = scale.value;
        savedX.value = translateX.value;
        savedY.value = translateY.value;
        startFocal.value = {x: event.focalX, y: event.focalY};
        startScale.value = event.scale;
        return;
      }
      const s = Math.min(
        Math.max((savedScale.value * event.scale) / startScale.value, 1),
        MAX_SCALE,
      );
      const ratio = s / savedScale.value;
      const cx = size.value.width / 2;
      const cy = size.value.height / 2;
      // Keeps the content point first touched under the fingers as they move/zoom.
      const x =
        event.focalX - cx - ratio * (startFocal.value.x - cx - savedX.value);
      const y =
        event.focalY - cy - ratio * (startFocal.value.y - cy - savedY.value);
      const maxX = ((s - 1) * size.value.width) / 2;
      const maxY = ((s - 1) * size.value.height) / 2;
      scale.value = s;
      translateX.value = Math.min(Math.max(x, -maxX), maxX);
      translateY.value = Math.min(Math.max(y, -maxY), maxY);
    })
    // Lifting a finger shifts the focal point, so freeze at the last two-finger state.
    .onTouchesUp(() => {
      if (mode.value === PINCHING) {
        mode.value = IDLE;
      }
    })
    .onEnd(() => {
      mode.value = IDLE;
      if (scale.value <= 1.01) {
        scale.value = withSpring(1);
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
        savedScale.value = 1;
        savedX.value = 0;
        savedY.value = 0;
      } else {
        savedScale.value = scale.value;
        savedX.value = translateX.value;
        savedY.value = translateY.value;
      }
    });

  // The finger that moves the image. Its own position is used, because the translation of
  // the pan gesture is the average of all fingers, and that jumps when a second finger lands.
  const panTouch = useSharedValue({id: -1, x: 0, y: 0});

  const pan = Gesture.Pan()
    .manualActivation(true)
    .maxPointers(1)
    .onTouchesDown((event, manager) => {
      if (event.numberOfTouches > 1) {
        // A pinch takes over, the image must not follow this finger any more.
        if (mode.value === PANNING) {
          mode.value = IDLE;
        }
        panTouch.value = {id: -1, x: 0, y: 0};
        return;
      }
      if (scale.value > 1 && mode.value === IDLE) {
        const touch = event.changedTouches[0];
        panTouch.value = {id: touch.id, x: touch.absoluteX, y: touch.absoluteY};
        savedX.value = translateX.value;
        savedY.value = translateY.value;
        mode.value = PANNING;
        manager.activate();
      }
    })
    .onTouchesMove(event => {
      if (mode.value !== PANNING || event.numberOfTouches !== 1) {
        return;
      }
      const touch = event.allTouches.find(t => t.id === panTouch.value.id);
      if (!touch) {
        return;
      }
      const maxX = ((scale.value - 1) * size.value.width) / 2;
      const maxY = ((scale.value - 1) * size.value.height) / 2;
      translateX.value = Math.min(
        Math.max(savedX.value + touch.absoluteX - panTouch.value.x, -maxX),
        maxX,
      );
      translateY.value = Math.min(
        Math.max(savedY.value + touch.absoluteY - panTouch.value.y, -maxY),
        maxY,
      );
    })
    .onFinalize(() => {
      if (mode.value === PANNING) {
        mode.value = IDLE;
      }
      panTouch.value = {id: -1, x: 0, y: 0};
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {translateX: translateX.value},
      {translateY: translateY.value},
      {scale: scale.value},
    ],
  }));

  return {gesture: Gesture.Simultaneous(pinch, pan), animatedStyle, onLayout};
};
