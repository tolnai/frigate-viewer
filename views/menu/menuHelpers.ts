import {useEffect} from 'react';
import {Navigation, OptionsTopBarButton} from 'react-native-navigation';
import crashlytics from '../../helpers/crashlytics';

export type MenuId =
  | 'camerasList'
  | 'cameraEvents'
  | 'exports'
  | 'system'
  | 'settings'
  | 'about';

export const useSelectedMenuItem = (componentId: string, current?: MenuId) => {
  useEffect(() => {
    // Also when the user returns to the screen.
    const subscription = Navigation.events().registerComponentDidAppearListener(
      appeared => {
        if (appeared.componentId === componentId) {
          Navigation.updateProps('Menu', {current});
        }
      },
    );
    return () => subscription.remove();
  }, [componentId, current]);
};

export const useMenu = (componentId: string, current?: MenuId) => {
  crashlytics().log(`View change: ${current}`);
  useSelectedMenuItem(componentId, current);

  useEffect(() => {
    Navigation.mergeOptions(componentId, {
      sideMenu: {
        left: {
          enabled: true,
        },
      },
    });
    return () => {
      Navigation.mergeOptions(componentId, {
        sideMenu: {
          left: {
            enabled: false,
          },
        },
      });
    };
  }, [componentId, current]);
};

export const menuButton: OptionsTopBarButton = {
  id: 'menu',
  component: {
    name: 'TopBarButton',
    passProps: {
      icon: 'menu',
      onPress: () => {
        Navigation.mergeOptions('Menu', {
          sideMenu: {
            left: {
              visible: true,
            },
          },
        });
      },
    },
  },
};
