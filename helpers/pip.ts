import {useEffect, useState} from 'react';
import {AppState, DeviceEventEmitter, NativeModules} from 'react-native';

const Pip = NativeModules.Pip;

export const pipSupported: boolean = !!Pip?.getConstants?.().supported;

export const enterPip = (): Promise<boolean> =>
  Pip ? Pip.enter() : Promise.resolve(false);

// Number of open views that ask for picture-in-picture when the user leaves the app.
let autoPipCount = 0;

/**
 * Picture-in-picture when the user leaves the app with the home button or a gesture, while
 * the view is open. Several views can ask for it, for example a camera opened from the multi
 * view.
 */
export const useAutoPip = (on: boolean) => {
  useEffect(() => {
    if (!on) {
      return;
    }
    autoPipCount += 1;
    Pip?.setAutoEnter(true);
    return () => {
      autoPipCount -= 1;
      Pip?.setAutoEnter(autoPipCount > 0);
    };
  }, [on]);
};

/** True while the app is shown in the picture-in-picture window. */
export const usePipMode = () => {
  const [pip, setPip] = useState(false);
  useEffect(() => {
    Pip?.isActive().then(setPip);
    const subscription = DeviceEventEmitter.addListener(
      'pipModeChanged',
      setPip,
    );
    return () => subscription.remove();
  }, []);
  return pip;
};

// Entering and leaving picture-in-picture change the app state and the picture-in-picture
// mode one after the other. A short state between them is not taken as hidden.
const HIDE_DELAY = 500;

/** True while the app is on the screen, also in the picture-in-picture window. */
export const useAppVisible = () => {
  const pip = usePipMode();
  const [foreground, setForeground] = useState(
    AppState.currentState !== 'background',
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setForeground(state !== 'background'),
    );
    return () => subscription.remove();
  }, []);

  const shown = foreground || pip;
  const [visible, setVisible] = useState(shown);
  useEffect(() => {
    if (shown) {
      setVisible(true);
      return;
    }
    const timer = setTimeout(() => setVisible(false), HIDE_DELAY);
    return () => clearTimeout(timer);
  }, [shown]);
  return visible;
};
