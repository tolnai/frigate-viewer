import {
  AppState,
  DeviceEventEmitter,
  NativeModules,
  PermissionsAndroid,
} from 'react-native';
import {setSsid} from '../store/network';
import {store} from '../store/store';

/** Reads the name of the current Wi-Fi. Null when it is not available. */
export const updateSsid = async (): Promise<string | null> => {
  const ssid: string | null = await NativeModules.Network.getSsid();
  store.dispatch(setSsid(ssid));
  return ssid;
};

/** Android gives the name of the Wi-Fi only with location permission. */
export const requestSsidPermission = async () => {
  const {ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION} =
    PermissionsAndroid.PERMISSIONS;
  const result = await PermissionsAndroid.requestMultiple([
    ACCESS_FINE_LOCATION,
    ACCESS_COARSE_LOCATION,
  ]);
  return result[ACCESS_FINE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED;
};

export const watchNetwork = async () => {
  // The name is hidden from apps in the background, so it is read again on return.
  const update = () => {
    if (AppState.currentState === 'active') {
      updateSsid();
    }
  };
  DeviceEventEmitter.addListener('wifiChanged', update);
  AppState.addEventListener('change', update);
  await updateSsid();
};
