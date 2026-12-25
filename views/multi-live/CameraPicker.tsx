import React, {FC, useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {
  BackHandler,
  FlatList,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {Icon} from '../../components/icons/Icon';
import {useStyles, useTheme} from '../../helpers/colors';
import {messages} from './messages';

export const MIN_CAMERAS = 2;
export const MAX_CAMERAS = 4;

interface ICameraPickerProps {
  // All cameras, in the order of the camera list.
  cameras: string[];
  selected: string[];
  onDone: (cameras: string[]) => void;
  // The back button.
  onCancel: () => void;
}

/** Choice of the cameras of the multi view. */
export const CameraPicker: FC<ICameraPickerProps> = ({
  cameras,
  selected: initialSelected,
  onDone,
  onCancel,
}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      flex: 1,
      backgroundColor: theme.background,
    },
    hint: {
      padding: 16,
      color: theme.text,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 16,
      minHeight: 56,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderColor: theme.highlighted,
    },
    name: {
      flex: 1,
      fontSize: 16,
      color: theme.text,
    },
    disabled: {
      color: theme.disabled,
    },
    button: {
      margin: 16,
      height: 48,
      borderRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.accent,
    },
    buttonDisabled: {
      backgroundColor: theme.disabled,
    },
    buttonText: {
      color: 'white',
      fontSize: 16,
      fontWeight: 'bold',
    },
  }));
  const theme = useTheme();
  const intl = useIntl();
  const [selected, setSelected] = useState(
    initialSelected.filter(camera => cameras.includes(camera)),
  );
  const full = selected.length >= MAX_CAMERAS;
  const ready = selected.length >= MIN_CAMERAS;

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        onCancel();
        return true;
      },
    );
    return () => subscription.remove();
  }, [onCancel]);

  const toggle = (camera: string) =>
    setSelected(
      selected.includes(camera)
        ? selected.filter(item => item !== camera)
        : full
        ? selected
        : [...selected, camera],
    );

  return (
    <View style={styles.wrapper}>
      <Text style={styles.hint}>{intl.formatMessage(messages.hint)}</Text>
      <FlatList
        data={cameras}
        keyExtractor={camera => camera}
        renderItem={({item: camera}) => {
          const checked = selected.includes(camera);
          const disabled = full && !checked;
          return (
            <Pressable
              style={styles.row}
              accessibilityRole="checkbox"
              accessibilityState={{checked, disabled}}
              android_ripple={{color: theme.highlighted}}
              onPress={() => toggle(camera)}>
              <Icon
                name={checked ? 'square-check' : 'square'}
                color={disabled ? theme.disabled : theme.text}
                size={24}
              />
              <Text style={[styles.name, disabled && styles.disabled]}>
                {camera}
              </Text>
            </Pressable>
          );
        }}
      />
      <TouchableOpacity
        style={[styles.button, !ready && styles.buttonDisabled]}
        disabled={!ready}
        onPress={() =>
          // In the order of the camera list.
          onDone(cameras.filter(camera => selected.includes(camera)))
        }>
        <Text style={styles.buttonText}>
          {intl.formatMessage(messages.show)}
        </Text>
      </TouchableOpacity>
    </View>
  );
};
