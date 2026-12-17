import {IconOutline, OutlineGlyphMapType} from '@ant-design/icons-react-native';
import React, {FC, useCallback, useMemo} from 'react';
import {useIntl} from 'react-intl';
import {
  Image,
  ImageStyle,
  Text,
  TouchableNativeFeedback,
  View,
} from 'react-native';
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
  icon: OutlineGlyphMapType;
  label?: string;
  view: string;
}

export const camerasListMenuItem: IMenuItem = {
  id: 'camerasList',
  icon: 'video-camera',
  view: 'CamerasList',
};

export const cameraEventsMenuItem: IMenuItem = {
  id: 'cameraEvents',
  icon: 'unordered-list',
  view: 'CameraEvents',
};

export const exportsMenuItem: IMenuItem = {
  id: 'exports',
  icon: 'export',
  view: 'Exports',
};

export const systemMenuItem: IMenuItem = {
  id: 'system',
  icon: 'cloud-server',
  view: 'System',
};

export const settingsMenuItem: IMenuItem = {
  id: 'settings',
  icon: 'tool',
  view: 'Settings',
};

export const aboutMenuItem: IMenuItem = {
  id: 'about',
  icon: 'info-circle',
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
      fontSize: 20,
      marginRight: 20,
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
      <Image source={logo} style={styles.menuLogo as ImageStyle} />
      {menuItems.map(item => (
        <TouchableNativeFeedback onPress={navigate(item)} key={item.id}>
          <View
            style={[
              styles.menuItem,
              item.id === current ? styles.menuItemCurrent : undefined,
            ]}>
            <IconOutline
              name={item.icon}
              color={theme.text}
              style={[styles.menuItemIcon]}
            />
            <Text style={[styles.menuItemText]}>{item.label}</Text>
          </View>
        </TouchableNativeFeedback>
      ))}
    </ScrollView>
  );
};
