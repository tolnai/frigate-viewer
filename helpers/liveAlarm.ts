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

// Notification channels: users can set their sound and importance in the Android settings.
export type AlarmChannel = 'live_stopped' | 'live_activity';

// `tag` identifies the notification: a new one with the same tag replaces it.
export const showLiveAlarm = (
  tag: string,
  channel: AlarmChannel,
  channelName: string,
  title: string,
  text: string,
) => NativeModules.LiveAlarm?.show(tag, channel, channelName, title, text);

export const hideLiveAlarm = (tag: string) =>
  NativeModules.LiveAlarm?.hide(tag);

export const keepScreenOn = (on: boolean) =>
  NativeModules.LiveAlarm?.keepScreenOn(on);
