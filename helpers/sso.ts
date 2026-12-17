import {Navigation} from 'react-native-navigation';
import {NativeModules} from 'react-native';
import type {Server} from '../store/settings';

/**
 * Single sign-on of a proxy in front of Frigate. The user logs in on the web page of the proxy.
 * Its session cookie is shared with all requests of the app by the Android cookie store.
 */

let pendingLogin: Promise<boolean> | undefined;
let stopped = false;

const hostOf = (url: string) => url.match(/^https?:\/\/([^/:?#]+)/i)?.[1];

/** True when the proxy answered instead of Frigate: it refused the request or sent a login page. */
export const isSsoLoginNeeded = (
  server: Server,
  response: Pick<Response, 'status' | 'url' | 'headers'>,
) =>
  server.auth === 'sso' &&
  (response.status === 401 ||
    response.status === 403 ||
    !!response.headers.get('content-type')?.includes('text/html') ||
    (!!response.url &&
      hostOf(response.url)?.toLowerCase() !== server.host.toLowerCase()));

/** After a cancelled or failed login the page does not open again until `resetSso`. */
export const isSsoStopped = () => stopped;
export const stopSso = () => {
  stopped = true;
};
export const resetSso = () => {
  stopped = false;
};

/** Opens the login page. Parallel requests wait for the same login. */
export const requestSsoLogin = async (): Promise<boolean> => {
  if (stopped) {
    return false;
  }
  if (!pendingLogin) {
    pendingLogin = new Promise<boolean>(onDone => {
      Navigation.showModal({
        component: {name: 'SsoLogin', passProps: {onDone}},
      }).catch(() => onDone(false));
    }).finally(() => {
      pendingLogin = undefined;
    });
  }
  const success = await pendingLogin;
  if (!success) {
    stopSso();
  }
  return success;
};

export const clearSession = () =>
  new Promise<void>(resolve =>
    NativeModules.Networking.clearCookies(() => resolve()),
  );
