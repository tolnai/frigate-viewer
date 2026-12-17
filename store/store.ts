import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
  createTransform,
} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {NativeModules} from 'react-native';
import {configureStore} from '@reduxjs/toolkit';
import {TypedUseSelectorHook, useDispatch, useSelector} from 'react-redux';
import {
  selectServer,
  settingsMigrations,
  Server,
  settingsStore,
  State as SettingsState,
} from './settings';
import {eventsStore} from './events';
import {networkStore} from './network';

const settingsReducer = persistReducer<SettingsState>(
  {
    key: 'settings',
    storage: AsyncStorage,
    transforms: [
      createTransform(
        state => state,
        state => ({...state, ...settingsMigrations(state)}),
      ),
    ],
  },
  settingsStore.reducer,
);

export const store = configureStore({
  reducer: {
    settings: settingsReducer,
    events: eventsStore.reducer,
    network: networkStore.reducer,
  },
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

// Pass the TLS settings of the server to the native HTTP client.
let tlsServer: Server | undefined;
store.subscribe(() => {
  const server = selectServer(store.getState());
  if (server !== tlsServer) {
    tlsServer = server;
    NativeModules.Tls?.configure(
      server.allowSelfSigned ? server.host : null,
      server.clientCertAlias ?? null,
    );
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
export const persistor = persistStore(store);
