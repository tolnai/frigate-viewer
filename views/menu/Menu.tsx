import React, {FC, useCallback, useMemo} from 'react';
import {useIntl} from 'react-intl';
import {
  Image,
  ImageStyle,
  Text,
  TouchableNativeFeedback,
  View,
} from 'react-native';
import {Icon} from '../../components/icons/Icon';
import {openMenuView} from '../../helpers/navigation';
import {MenuId} from './menuHelpers';
import {MessageKey, messages} from './messages';
import {ScrollView} from 'react-native-gesture-handler';
import {useAppColorScheme, useTheme, useStyles} from '../../helpers/colors';

interface IMenuProps {
  current: string;
}

interface IMenuItem {
  id: MenuId;
  icon: string;
  label?: string;
  view: string;
}

export const camerasListMenuItem: IMenuItem = {
  id: 'camerasList',
  icon: 'video',
  view: 'CamerasList',
};

export const cameraEventsMenuItem: IMenuItem = {
  id: 'cameraEvents',
  icon: 'video-library',
  view: 'CameraEvents',
};

export const exportsMenuItem: IMenuItem = {
  id: 'exports',
  icon: 'compact-disc',
  view: 'Exports',
};

export const systemMenuItem: IMenuItem = {
  id: 'system',
  icon: 'activity',
  view: 'System',
};

export const settingsMenuItem: IMenuItem = {
  id: 'settings',
  icon: 'settings',
  view: 'Settings',
};

export const aboutMenuItem: IMenuItem = {
  id: 'about',
  icon: 'info',
  view: 'About',
};

export const navigateToMenuItem =
  ({view}: IMenuItem) =>
  () =>
    openMenuView(view);

export const Menu: FC<IMenuProps> = ({current}) => {
  const intl = useIntl();

  const theme = useTheme();
  const appColorScheme = useAppColorScheme();

  const styles = useStyles(({theme}) => ({
    menuWrapper: {
      backgroundColor: theme.background,
      width: '100%',
      height: '100%',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    edition: {
      color: theme.accent,
      fontSize: 16,
      fontWeight: 'bold',
    },
    menuLogo: {
      width: 150,
      height: 80,
      resizeMode: 'contain',
      marginHorizontal: 10,
    },
    menuItem: {
      paddingVertical: 10,
      paddingHorizontal: 20,
      flexDirection: 'row',
      alignItems: 'center',
    },
    menuItemCurrent: {
      backgroundColor: theme.highlighted,
    },
    menuItemIcon: {
      width: 24,
      marginRight: 20,
      alignItems: 'center',
    },
    menuItemText: {
      fontSize: 20,
      color: theme.text,
    },
  }));

  const menuItems: IMenuItem[] = useMemo(
    () =>
      [
        camerasListMenuItem,
        cameraEventsMenuItem,
        exportsMenuItem,
        settingsMenuItem,
        systemMenuItem,
        aboutMenuItem,
      ].map(item => ({
        ...item,
        label: intl.formatMessage(
          messages[`item.${item.id}.label` as MessageKey],
        ),
      })),
    [intl],
  );

  const navigate = useCallback(navigateToMenuItem, []);

  const logo = useMemo(
    () =>
      appColorScheme === 'light'
        ? require('./logo.png')
        : require('./logo-dark.png'),
    [appColorScheme],
  );

  return (
    <ScrollView style={[styles.menuWrapper]}>
      <View style={styles.header}>
        <Image source={logo} style={styles.menuLogo as ImageStyle} />
        <Text style={styles.edition}>CE</Text>
      </View>
      {menuItems.map(item => (
        <TouchableNativeFeedback onPress={navigate(item)} key={item.id}>
          <View
            style={[
              styles.menuItem,
              item.id === current ? styles.menuItemCurrent : undefined,
            ]}>
            <View style={styles.menuItemIcon}>
              <Icon
                name={item.icon}
                size={22}
                color={item.id === current ? theme.accent : theme.text}
              />
            </View>
            <Text style={[styles.menuItemText]}>{item.label}</Text>
          </View>
        </TouchableNativeFeedback>
      ))}
    </ScrollView>
  );
};
