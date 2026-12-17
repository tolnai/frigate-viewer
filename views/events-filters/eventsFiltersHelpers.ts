import {useEffect} from 'react';
import {Navigation, OptionsTopBarButton} from 'react-native-navigation';

export const useEventsFilters = (
  componentId: string,
  cameraNames?: string[],
) => {
  useEffect(() => {
    Navigation.updateProps('EventsFilters', {
      viewedCameraNames: cameraNames,
    });
  }, [cameraNames]);

  useEffect(() => {
    Navigation.mergeOptions(componentId, {
      sideMenu: {
        right: {
          enabled: true,
        },
      },
    });
    return () => {
      Navigation.mergeOptions(componentId, {
        sideMenu: {
          right: {
            enabled: false,
          },
        },
      });
    };
  }, [componentId]);
};

export const filterButton: (count?: number) => OptionsTopBarButton = count => ({
  id: 'filter',
  component: {
    id: 'FilterButton',
    name: 'TopBarButton',
    passProps: {
      icon: 'filter',
      count,
      onPress: () => {
        Navigation.mergeOptions('Menu', {
          sideMenu: {
            right: {
              visible: true,
            },
          },
        });
      },
    },
  },
});

/** Star that limits the list to the retained events. */
export const retainedButton = (
  active: boolean,
  onPress: () => void,
): OptionsTopBarButton => ({
  id: 'retained',
  component: {
    name: 'TopBarButton',
    passProps: {
      icon: 'star',
      active,
      onPress,
    },
  },
});
