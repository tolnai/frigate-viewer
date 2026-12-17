import {Linking, NativeModules} from 'react-native';
import {Navigation} from 'react-native-navigation';

const cameraUrlPrefix = 'frigateviewerce://camera/';

export const cameraFromUrl = (url: string | null) =>
  url?.startsWith(cameraUrlPrefix)
    ? decodeURIComponent(url.slice(cameraUrlPrefix.length))
    : undefined;

export const pinCameraShortcut = (cameraName: string): Promise<boolean> =>
  NativeModules.Shortcut.pin(
    `${cameraUrlPrefix}${encodeURIComponent(cameraName)}`,
    cameraName,
  );

const openCamera = async (url: string | null) => {
  const cameraName = cameraFromUrl(url);
  if (cameraName) {
    await Navigation.dismissAllModals();
    Navigation.showModal({
      component: {name: 'CameraPreview', passProps: {cameraName}},
    });
  }
};

/** Opens the camera of the shortcut that started the app, or is tapped while the app runs. */
export const handleShortcuts = () => {
  Linking.getInitialURL().then(openCamera);
  Linking.addEventListener('url', ({url}) => openCamera(url));
};
