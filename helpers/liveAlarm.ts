import {NativeModules, PermissionsAndroid, Platform} from 'react-native';

let permissionAsked = false;

// Asked once a run, when a live video plays first. Android stops asking after two refusals.
export const askNotificationPermission = () => {
  if (permissionAsked || (Platform.Version as number) < 33) {
    return;
  }
  permissionAsked = true;
  PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
  ).catch(() => undefined);
};

export const showLiveAlarm = (
  camera: string,
  channelName: string,
  title: string,
  text: string,
) => NativeModules.LiveAlarm?.show(camera, channelName, title, text);

export const hideLiveAlarm = (camera: string) =>
  NativeModules.LiveAlarm?.hide(camera);

export const keepScreenOn = (on: boolean) =>
  NativeModules.LiveAlarm?.keepScreenOn(on);
