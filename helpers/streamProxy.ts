import {NativeModules} from 'react-native';

let prefix: string | undefined;

export const startStreamProxy = async () => {
  prefix = await NativeModules.StreamProxy.start();
};

/** URL for VLC of a path on the server, see StreamProxyModule.java. */
export const streamUrl = (path: string) =>
  prefix ? `${prefix}${path}` : undefined;
