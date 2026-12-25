import {OptionsTopBarButton} from 'react-native-navigation';

export const refreshButton: (
  onPress?: () => void,
) => OptionsTopBarButton = onPress => ({
  id: 'refresh',
  component: {
    id: 'FilterButton',
    name: 'TopBarButton',
    passProps: {
      icon: 'refresh-cw',
      onPress,
    },
  },
});

export const moreButton: (
  onPress: () => void,
) => OptionsTopBarButton = onPress => ({
  id: 'more',
  component: {
    name: 'TopBarButton',
    passProps: {
      icon: 'ellipsis-vertical',
      onPress,
    },
  },
});
