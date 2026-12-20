import React, {FC, useEffect} from 'react';
import {BackHandler, Pressable, StyleSheet, Text, View} from 'react-native';
import {useStyles, useTheme} from '../helpers/colors';
import {Icon} from './icons/Icon';

export interface IPopupMenuItem {
  icon: string;
  label: string;
  // A switch: shown with a check mark when on.
  checked?: boolean;
  onPress: () => void;
}

interface IPopupMenuProps {
  items: IPopupMenuItem[];
  // Distance of the menu from the top of the parent, below the button that opened it.
  top: number;
  onClose: () => void;
}

/** Menu in the top right corner. A tap outside or the back button closes it. */
export const PopupMenu: FC<IPopupMenuProps> = ({items, top, onClose}) => {
  const styles = useStyles(({theme}) => ({
    menu: {
      position: 'absolute',
      right: 8,
      minWidth: 260,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: theme.surface,
      elevation: 8,
    },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      minHeight: 48,
      paddingHorizontal: 16,
    },
    label: {
      flex: 1,
      color: theme.text,
      fontSize: 15,
    },
    check: {
      width: 24,
    },
  }));
  const theme = useTheme();

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        onClose();
        return true;
      },
    );
    return () => subscription.remove();
  }, [onClose]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={[styles.menu, {top}]}>
        {items.map(item => (
          <Pressable
            key={item.label}
            style={styles.item}
            accessibilityRole={
              item.checked === undefined ? 'menuitem' : 'switch'
            }
            accessibilityState={
              item.checked === undefined ? undefined : {checked: item.checked}
            }
            android_ripple={{color: theme.highlighted}}
            onPress={() => {
              onClose();
              item.onPress();
            }}>
            <Icon name={item.icon} color={theme.text} size={24} />
            <Text style={styles.label}>{item.label}</Text>
            <View style={styles.check}>
              {item.checked && (
                <Icon name="check" color={theme.text} size={24} />
              )}
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
};
