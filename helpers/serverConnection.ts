import {NativeModules} from 'react-native';
import {selectServer, Server} from '../store/settings';
import {store} from '../store/store';
import {authorizationHeader, buildServerUrl} from './rest';

let configuredServer: Server | undefined;

const configure = () => {
  const server = selectServer(store.getState());
  if (server === configuredServer) {
    return;
  }
  configuredServer = server;
  NativeModules.Tls.configure(
    server.host || null,
    !!server.allowSelfSigned,
    server.clientCertAlias ?? null,
  );
  NativeModules.StreamProxy.configure(
    buildServerUrl(server) ?? null,
    authorizationHeader(server).Authorization ?? null,
  );
};

/** Keeps the native HTTP client and the stream proxy up to date with the server settings. */
export const watchServerConnection = () => {
  configure();
  store.subscribe(configure);
};
