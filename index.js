import {Linking} from 'react-native';
import {Navigation} from 'react-native-navigation';
import {gestureHandlerRootHOC} from 'react-native-gesture-handler';
import {TopBarButton} from './components/icons/TopBarButton';
import {Author} from './views/author/Author';
import {CameraEventClip} from './views/camera-event-clip/CameraEventClip';
import {CameraPreview} from './views/camera-preview/CameraPreview';
import {CameraEvents} from './views/camera-events/CameraEvents';
import {CamerasList} from './views/cameras-list/CamerasList';
import {CamerasViewEditor} from './views/cameras-list/CamerasViewEditor';
import {EventsFilters} from './views/events-filters/EventsFilters';
import {Menu} from './views/menu/Menu';
import {Settings} from './views/settings/Settings';
import {withRedux} from './helpers/redux';
import {withTranslations} from './helpers/locale';
import {Exports} from './views/exports/Exports';
import {ExportPlayer} from './views/exports/ExportPlayer';
import {SystemTabs} from './views/system/SystemTabs';
import {ServerForm} from './views/settings/ServerForm';
import {watchReturnToPreview} from './helpers/navigation';
import {watchNetwork} from './helpers/network';
import {watchServerConnection} from './helpers/serverConnection';
import {handleShortcuts} from './helpers/shortcuts';
import {startStreamProxy} from './helpers/streamProxy';
import {SsoLogin} from './views/sso/SsoLogin';
import {MultiLive} from './views/multi-live/MultiLive';

const registerComponent = (name, component, decorators = []) => {
  Navigation.registerComponent(
    name,
    () =>
      decorators.reduce(
        (decoratedComponent, decorator) => decorator(decoratedComponent),
        component,
      ),
    () => component,
  );
};

const viewDecorators = [gestureHandlerRootHOC, withTranslations, withRedux];

registerComponent('CamerasList', CamerasList, viewDecorators);
registerComponent('CamerasViewEditor', CamerasViewEditor, viewDecorators);
registerComponent('CameraEvents', CameraEvents, viewDecorators);
registerComponent('CameraEventClip', CameraEventClip, viewDecorators);
registerComponent('CameraPreview', CameraPreview, viewDecorators);
registerComponent('MultiLive', MultiLive, viewDecorators);
registerComponent('Exports', Exports, viewDecorators);
registerComponent('ExportPlayer', ExportPlayer, viewDecorators);
registerComponent('System', SystemTabs, viewDecorators);
registerComponent('Settings', Settings, viewDecorators);
registerComponent('SsoLogin', SsoLogin, viewDecorators);
registerComponent('ServerForm', ServerForm, viewDecorators);
registerComponent('About', Author, viewDecorators);

registerComponent('Menu', Menu, [
  gestureHandlerRootHOC,
  withTranslations,
  withRedux,
]);
registerComponent('EventsFilters', EventsFilters, [
  withTranslations,
  withRedux,
]);
registerComponent('TopBarButton', TopBarButton);

watchReturnToPreview();
watchServerConnection();
const starting = Promise.allSettled([watchNetwork(), startStreamProxy()]);

Navigation.events().registerAppLaunchedListener(async () => {
  // The server settings depend on the current Wi-Fi.
  await starting;
  await Navigation.setRoot({
    root: {
      sideMenu: {
        center: {
          stack: {
            id: 'MainMenu',
            children: [
              {
                component: {
                  name: 'CamerasList',
                },
              },
            ],
          },
        },
        left: {
          component: {
            id: 'Menu',
            name: 'Menu',
          },
        },
        right: {
          component: {
            id: 'EventsFilters',
            name: 'EventsFilters',
          },
        },
        options: {
          sideMenu: {
            left: {
              enabled: false,
            },
            right: {
              enabled: false,
            },
          },
        },
      },
    },
  });
  // The launch event repeats when Android recreates the activity.
  Linking.removeAllListeners('url');
  handleShortcuts();
});

Navigation.setDefaultOptions({
  statusBar: {
    backgroundColor: 'black',
  },
  navigationBar: {
    backgroundColor: 'black',
  },
  topBar: {
    title: {
      color: 'white',
    },
    backButton: {
      color: 'white',
    },
    background: {
      color: 'black',
    },
  },
});
