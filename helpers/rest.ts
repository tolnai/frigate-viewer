import {Buffer} from 'buffer';
import {ToastAndroid} from 'react-native';
import crashlytics from './crashlytics';
import {Server} from '../store/settings';
import {useIntl} from 'react-intl';
import {messages} from './rest.messages';
import {isSsoLoginNeeded, isSsoStopped, requestSsoLogin, stopSso} from './sso';
import {streamUrl} from './streamProxy';

export const buildServerUrl = (server: Server) => {
  const {protocol, host, port, path} = server;
  const pathPart = path
    ? `${path
        .split('/')
        .filter(p => p !== '')
        .join('/')}/`
    : '';
  return protocol && host
    ? `${protocol}://${host}${port ? `:${port}` : ''}/${pathPart}`
    : undefined;
};

export const buildQueryString = (
  queryParams: Record<string, string | number | boolean>,
) =>
  Object.entries(queryParams)
    .map(([key, value]) => {
      const normalizedValue =
        typeof value === 'boolean' ? Number(value) : value;
      return `${encodeURIComponent(key)}=${encodeURIComponent(
        normalizedValue.toString(),
      )}`;
    })
    .join('&');

export const buildServerApiUrl = (
  server: Server,
  endpoint?: string | string[],
  queryParams?: Record<string, string | number | boolean>,
) => {
  const serverUrl = buildServerUrl(server);
  if (!serverUrl) {
    throw new Error('Cannot build an API URL without a configured server.');
  }

  const endpointSegments =
    typeof endpoint === 'string' ? endpoint.split('/') : endpoint ?? [];
  const endpointPath = endpointSegments.length
    ? `/${endpointSegments
        .filter(segment => segment !== '')
        .map(encodeURIComponent)
        .join('/')}`
    : '';
  const queryString = queryParams ? `?${buildQueryString(queryParams)}` : '';

  return `${serverUrl}api${endpointPath}${queryString}`;
};

const encodePath = (path: string) =>
  path.split('/').map(encodeURIComponent).join('/');

// Path on the server of a file in the media directory of Frigate.
const mediaPath = (path: string) =>
  encodePath(path.replace(/^\/media\/frigate\//, ''));

export const buildMediaUrl = (server: Server, path: string) =>
  `${buildServerUrl(server)}${mediaPath(path)}`;

// URLs for VLC.
export const buildMediaStreamUrl = (path: string) => streamUrl(mediaPath(path));

export const buildVodUrl = (camera: string, start: number, end: number) =>
  streamUrl(
    `vod/${encodeURIComponent(camera)}/start/${Math.floor(
      start,
    )}/end/${Math.ceil(end)}/index.m3u8`,
  );

export const authorizationHeader: (server: Server) => {
  Authorization?: string;
} = server =>
  server.auth === 'basic'
    ? {
        Authorization: `Basic ${Buffer.from(
          `${server.credentials.username}:${server.credentials.password}`,
        ).toString('base64')}`,
      }
    : {};

class SsoError extends Error {}

// The server could not be reached.
export const isNetworkError = (error: unknown) =>
  error instanceof TypeError && error.message === 'Network request failed';

// Errors of reading are shown once, not on every refresh, until a request succeeds again.
const shownErrors = new Set<string>();

export const forgetShownErrors = () => shownErrors.clear();

export const useRest = () => {
  const intl = useIntl();

  const login = async (server: Server) => {
    const url = buildServerApiUrl(server, 'login');
    crashlytics().log(`POST ${url}`);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        user: server.credentials.username,
        password: server.credentials.password,
      }),
    });
    if (response.status === 400) {
      throw new Error(
        intl.formatMessage(messages['frigateAuth.wrongCredentials']),
      );
    }
    if (!response.ok) {
      throw new Error(
        intl.formatMessage(messages['error.http'], {status: response.status}),
      );
    }
    return await response.json();
  };

  interface QueryOptions {
    queryParams?: Record<string, string>;
    json?: boolean;
  }

  const query = async <T>(
    server: Server,
    method: 'GET' | 'POST' | 'DELETE',
    endpoint: string,
    options: QueryOptions = {},
  ): Promise<T> => {
    // Tell it only once, not on every refresh.
    const ssoErrorShown = isSsoStopped();
    try {
      const {queryParams, json} = options;
      const url = buildServerApiUrl(server, endpoint, queryParams);
      const executeFetch = () =>
        fetch(url, {
          method,
          headers: {
            ...authorizationHeader(server),
          },
        });
      crashlytics().log(`${method} ${url}`);
      let loggedIn = false;
      const request = async () => {
        let response = await executeFetch();
        if (response.status === 401 && server.auth === 'frigate' && !loggedIn) {
          await login(server);
          loggedIn = true;
          response = await executeFetch();
        }
        if (isSsoLoginNeeded(server, response) && !loggedIn) {
          loggedIn = true;
          if (await requestSsoLogin()) {
            response = await executeFetch();
          }
        }
        if (isSsoLoginNeeded(server, response)) {
          stopSso();
          throw new SsoError(intl.formatMessage(messages['error.sso']));
        }
        if (response.status === 401) {
          crashlytics().log(`Unauthorized`);
          throw new Error(
            intl.formatMessage(messages['error.unauthorized'], {url}),
          );
        }
        if (!response.ok) {
          crashlytics().log(`HTTP/${response.status}: ${method} ${url}`);
          throw new Error(
            intl.formatMessage(messages['error.http'], {
              status: response.status,
            }),
          );
        }
        return response;
      };

      const readResponse = async (): Promise<T> => {
        const response = await request();
        if (json === false) {
          return (await response.text()) as T;
        }
        return await response.json();
      };
      try {
        const result = await readResponse();
        shownErrors.clear();
        return result;
      } catch (error) {
        if (method !== 'GET') {
          throw error;
        }
        crashlytics().log(`Retrying ${method} ${url}`);
        await new Promise(resolve => setTimeout(resolve, 300));
        const result = await readResponse();
        shownErrors.clear();
        return result;
      }
    } catch (error) {
      crashlytics().recordError(error as Error);
      const message =
        error instanceof SyntaxError
          ? intl.formatMessage(messages['error.invalidResponse'])
          : isNetworkError(error)
          ? intl.formatMessage(messages['error.connection'], {
              url: buildServerUrl(server),
            })
          : error instanceof Error
          ? error.message
          : String(error);
      if (error instanceof SsoError && ssoErrorShown) {
        throw error;
      }
      if (method === 'GET' && shownErrors.has(message)) {
        throw error;
      }
      if (method === 'GET') {
        shownErrors.add(message);
      }
      ToastAndroid.show(message, ToastAndroid.LONG);
      throw error;
    }
  };

  const get = async <T>(
    server: Server,
    endpoint: string,
    options?: QueryOptions,
  ): Promise<T> => {
    return query(server, 'GET', endpoint, options);
  };

  const post = async <T>(
    server: Server,
    endpoint: string,
    options?: QueryOptions,
  ): Promise<T> => {
    return query(server, 'POST', endpoint, options);
  };

  const del = async <T>(
    server: Server,
    endpoint: string,
    options?: QueryOptions,
  ): Promise<T> => {
    return query(server, 'DELETE', endpoint, options);
  };

  return {
    get,
    post,
    del,
  };
};
