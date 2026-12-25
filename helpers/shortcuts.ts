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

const camerasUrlPrefix = 'frigateviewerce://cameras/';

export const camerasFromUrl = (url: string | null) =>
  url?.startsWith(camerasUrlPrefix)
    ? url
        .slice(camerasUrlPrefix.length)
        .split(',')
        .filter(Boolean)
        .map(decodeURIComponent)
    : undefined;

/** Shortcut of the live view of several cameras. */
export const pinCamerasShortcut = (cameras: string[]): Promise<boolean> =>
  NativeModules.Shortcut.pin(
    `${camerasUrlPrefix}${cameras.map(encodeURIComponent).join(',')}`,
    cameras.join(' + '),
  );

const openCamera = async (url: string | null) => {
  const cameraName = cameraFromUrl(url);
  const cameras = camerasFromUrl(url);
  if (cameraName) {
    await Navigation.dismissAllModals();
    Navigation.showModal({
      component: {name: 'CameraPreview', passProps: {cameraName}},
    });
  } else if (cameras) {
    await Navigation.dismissAllModals();
    Navigation.showModal({
      component: {name: 'MultiLive', passProps: {cameras}},
    });
  }
};

/** Opens the camera or cameras of the shortcut that started the app, or is tapped while the app runs. */
export const handleShortcuts = () => {
  Linking.getInitialURL().then(openCamera);
  Linking.addEventListener('url', ({url}) => openCamera(url));
};
