import {createSelector, createSlice, PayloadAction} from '@reduxjs/toolkit';
import {RootState} from './store';
import {DateFormat, LangCode, TimeFormat} from '../helpers/dateFormat';

/**
 * STORE MODEL
 **/

export interface Credentials {
  username: string;
  password: string;
}

export interface RtspSettings {
  enabled: boolean;
  // Port of the go2rtc restream on the Frigate host.
  port?: number | null;
  credentials?: Partial<Credentials>;
  // Use RTSP only on the local network.
  localOnly?: boolean;
  // Selected go2rtc stream by camera name.
  streams?: Record<string, string>;
}

export interface ServerConnection {
  protocol: 'http' | 'https';
  host: string;
  port: number | null;
  path: string;
  // sso: login page of a proxy in front of Frigate
  auth: 'basic' | 'frigate' | 'sso' | 'none';
  credentials: Credentials;
  // Accept any TLS certificate from this host.
  allowSelfSigned?: boolean;
  // Android KeyChain alias of the client certificate (mTLS).
  clientCertAlias?: string;
}

export interface Server extends ServerConnection {
  rtsp?: RtspSettings;
  // Connection to use on the listed Wi-Fi networks.
  local?: {
    enabled: boolean;
    ssids: string[];
    connection: ServerConnection;
  };
}

export interface LiveAlerts {
  motion?: boolean;
  audio?: boolean;
}

/** Customization of a view of the camera list. See camerasViews.ts. */
export interface ICamerasView {
  id: string;
  name?: string;
  order?: string[];
  hidden?: string[];
  numColumns?: number;
}

export interface ISettings {
  servers: Server[];
  locale: {
    language: 'auto' | LangCode;
    dateFormat: DateFormat;
    timeFormat: TimeFormat;
    datesDisplay: 'descriptive' | 'numeric';
  };
  app: {
    colorScheme: 'auto' | 'light' | 'dark';
  };
  // Notifications while the live view of a camera is open, by camera name.
  liveAlerts?: Record<string, LiveAlerts>;
  // Live view of several cameras on one screen.
  multiLive?: {
    // The cameras chosen last.
    cameras: string[];
    // Plays the smaller stream of each camera, if there is one.
    subStream?: boolean;
  };
  cameras: {
    refreshFrequency: number;
    liveView: boolean;
    showBoundingBoxes: boolean;
    // Strip of the latest events above the cameras.
    showRecentEvents: boolean;
    numColumns: number;
    previewHeight: number;
    actionWhenPressed: 'events' | 'preview';
    // Picture-in-picture when leaving the app from the camera preview.
    autoPip?: boolean;
    views: ICamerasView[];
    activeView: string;
  };
  events: {
    numColumns: number;
    snapshotHeight: number;
    photoPreference: 'snapshot' | 'thumbnail';
    lockLandscapePlaybackOrientation: boolean;
  };
}

export const emptyServer = (): Server => ({
  protocol: 'http',
  host: '',
  port: 5000,
  path: '',
  auth: 'none',
  credentials: {
    username: '',
    password: '',
  },
  allowSelfSigned: false,
  rtsp: {
    enabled: false,
    port: 8554,
  },
});

export const initialSettings: ISettings = {
  servers: [],
  app: {
    colorScheme: 'auto',
  },
  locale: {
    language: 'auto',
    dateFormat: 'auto',
    timeFormat: 'auto',
    datesDisplay: 'descriptive',
  },
  cameras: {
    refreshFrequency: 10,
    liveView: false,
    showBoundingBoxes: true,
    showRecentEvents: true,
    numColumns: 1,
    previewHeight: 222,
    actionWhenPressed: 'events',
    views: [],
    activeView: 'all',
  },
  events: {
    numColumns: 1,
    snapshotHeight: 222,
    photoPreference: 'snapshot',
    lockLandscapePlaybackOrientation: false,
  },
};

/**
 * MIGRATIONS
 **/

export interface State {
  v1: ISettings;
}

const fillGaps: <T extends object>(initial: T, current?: Partial<T>) => T = <
  T extends object,
>(
  initial: T,
  current?: Partial<T>,
) =>
  Object.keys(initial).reduce<T>((settings: T, k: string) => {
    const key: keyof T = k as keyof T;
    return {
      ...settings,
      [key]:
        typeof initial[key] === 'object' && !Array.isArray(initial[key])
          ? fillGaps(
              initial[key] as object,
              current ? (current[key] as object) : {},
            )
          : current !== undefined && current[key] !== undefined
          ? current[key]
          : initial[key],
    } as T;
  }, {} as T);

const v1Migrations = (settings?: ISettings): ISettings | undefined => {
  if (!settings) {
    return settings;
  }
  type DeprecatedV1Settings = {server?: Server};
  const {server, servers, ...restSettings} = settings as ISettings &
    DeprecatedV1Settings;
  return {
    ...restSettings,
    servers: server ? [server] : servers,
  };
};

export const settingsMigrations = (settings: ISettings): ISettings => {
  return fillGaps(initialSettings, v1Migrations(settings));
};

/**
 * REDUCERS
 **/

export const settingsStore = createSlice({
  name: 'settings',
  initialState: {
    v1: initialSettings,
  },
  reducers: {
    saveSettings: (state, action: PayloadAction<ISettings>) => {
      state.v1 = action.payload;
    },
    setCameraPreviewHeight: (state, action: PayloadAction<number>) => {
      state.v1.cameras.previewHeight = action.payload;
    },
    // Creates the view or updates the given properties.
    saveCamerasView: (state, action: PayloadAction<ICamerasView>) => {
      const {views} = state.v1.cameras;
      const index = views.findIndex(({id}) => id === action.payload.id);
      if (index === -1) {
        views.push(action.payload);
      } else {
        views[index] = {...views[index], ...action.payload};
      }
    },
    removeCamerasView: (state, action: PayloadAction<string>) => {
      const {cameras} = state.v1;
      cameras.views = cameras.views.filter(({id}) => id !== action.payload);
    },
    setActiveCamerasView: (state, action: PayloadAction<string>) => {
      state.v1.cameras.activeView = action.payload;
    },
    setCameraStream: (
      state,
      action: PayloadAction<{camera: string; stream: string}>,
    ) => {
      const rtsp = state.v1.servers[0]?.rtsp;
      if (rtsp) {
        const {camera, stream} = action.payload;
        rtsp.streams = {...rtsp.streams, [camera]: stream};
      }
    },
    setLiveAlert: (
      state,
      action: PayloadAction<{
        camera: string;
        kind: keyof LiveAlerts;
        on: boolean;
      }>,
    ) => {
      const {camera, kind, on} = action.payload;
      const alerts = state.v1.liveAlerts ?? {};
      alerts[camera] = {...alerts[camera], [kind]: on};
      state.v1.liveAlerts = alerts;
    },
    setMultiLiveCameras: (state, action: PayloadAction<string[]>) => {
      state.v1.multiLive = {...state.v1.multiLive, cameras: action.payload};
    },
    setMultiLiveSubStream: (state, action: PayloadAction<boolean>) => {
      state.v1.multiLive = {
        cameras: [],
        ...state.v1.multiLive,
        subStream: action.payload,
      };
    },
    setEventSnapshotHeight: (state, action: PayloadAction<number>) => {
      state.v1.events.snapshotHeight = action.payload;
    },
  },
});

/**
 * ACTIONS
 **/

export const {
  removeCamerasView,
  saveCamerasView,
  saveSettings,
  setActiveCamerasView,
  setCameraPreviewHeight,
  setCameraStream,
  setEventSnapshotHeight,
  setLiveAlert,
  setMultiLiveCameras,
  setMultiLiveSubStream,
} = settingsStore.actions;

/**
 * SELECTORS
 **/

const settingsState = (state: RootState) => state.settings;

export const selectSettings = (state: RootState) => settingsState(state).v1;

/* server */

export const selectServers = (state: RootState) =>
  selectSettings(state).servers;

const temporaryEmptyServer = emptyServer();

/** Server with the connection settings of the current network. */
export const resolveServer = (server: Server, ssid: string | null): Server => {
  const {local, rtsp} = server;
  if (!local?.enabled) {
    return server;
  }
  if (ssid !== null && local.ssids.includes(ssid)) {
    return {...server, ...local.connection};
  }
  return rtsp?.localOnly
    ? {...server, rtsp: {...rtsp, enabled: false}}
    : server;
};

export const selectServer = createSelector(
  [selectServers, (state: RootState) => state.network.ssid],
  (servers, ssid) =>
    servers && servers.length > 0
      ? resolveServer(servers[0], ssid)
      : temporaryEmptyServer,
);

/* locale */

const noAlerts: LiveAlerts = {};

export const selectLiveAlerts = (camera: string) => (state: RootState) =>
  selectSettings(state).liveAlerts?.[camera] ?? noAlerts;

const noCameraAlerts: Record<string, LiveAlerts> = {};

export const selectAllLiveAlerts = (state: RootState) =>
  selectSettings(state).liveAlerts ?? noCameraAlerts;

const noCameras: string[] = [];

export const selectMultiLiveCameras = (state: RootState) =>
  selectSettings(state).multiLive?.cameras ?? noCameras;

export const selectMultiLiveSubStream = (state: RootState) =>
  !!selectSettings(state).multiLive?.subStream;

export const selectLocale = (state: RootState) => selectSettings(state).locale;

export const selectLocaleDatesDisplay = (state: RootState) =>
  selectLocale(state).datesDisplay;

/* app */

export const selectApp = (state: RootState) => selectSettings(state).app;

export const selectAppColorScheme = (state: RootState) =>
  selectApp(state)?.colorScheme || 'auto';

/* cameras */

export const selectCameras = (state: RootState) =>
  selectSettings(state).cameras;

export const selectCamerasRefreshFrequency = (state: RootState) =>
  selectCameras(state).refreshFrequency;

export const selectCamerasLiveView = (state: RootState) =>
  selectCameras(state).liveView;

export const selectCamerasShowBoundingBoxes = (state: RootState) =>
  selectCameras(state).showBoundingBoxes;

export const selectCamerasAutoPip = (state: RootState) =>
  !!selectCameras(state).autoPip;

export const selectCamerasShowRecentEvents = (state: RootState) =>
  selectCameras(state).showRecentEvents;

export const selectCamerasNumColumns = (state: RootState) =>
  selectCameras(state).numColumns;

export const selectCamerasPreviewHeight = (state: RootState) =>
  selectCameras(state).previewHeight;

export const selectCamerasactionWhenPressed = (state: RootState) =>
  selectCameras(state).actionWhenPressed;

export const selectCamerasViews = (state: RootState) =>
  selectCameras(state).views;

export const selectActiveCamerasView = (state: RootState) =>
  selectCameras(state).activeView;

/* events */

export const selectEvents = (state: RootState) => selectSettings(state).events;

export const selectEventsNumColumns = (state: RootState) =>
  selectEvents(state).numColumns;

export const selectEventsSnapshotHeight = (state: RootState) =>
  selectEvents(state).snapshotHeight;

export const selectEventsPhotoPreference = (state: RootState) =>
  selectEvents(state).photoPreference;

export const selectEventsLockLandscapePlaybackOrientation = (
  state: RootState,
) => selectEvents(state).lockLandscapePlaybackOrientation;
