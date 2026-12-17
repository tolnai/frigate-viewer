import {IconOutline, OutlineGlyphMapType} from '@ant-design/icons-react-native';
import React, {FC, PropsWithChildren} from 'react';
import {useIntl} from 'react-intl';
import {Text, TouchableOpacity, View} from 'react-native';
import {useStyles, useTheme} from '../helpers/colors';
import {makeMessages} from '../helpers/locale';

const messages = makeMessages('modal', {
  close: 'Close',
});

interface ITopBarIconProps {
  icon: OutlineGlyphMapType;
  label: string;
  active?: boolean;
  onPress: () => void;
}

export const ModalTopBarIcon: FC<ITopBarIconProps> = ({
  icon,
  label,
  active,
  onPress,
}) => {
  const styles = useStyles(({theme}) => ({
    button: {
      width: 48,
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    active: {
      backgroundColor: theme.highlighted,
    },
  }));
  const theme = useTheme();

  return (
    <TouchableOpacity
      style={[styles.button, active && styles.active]}
      accessibilityLabel={label}
      onPress={onPress}>
      <IconOutline name={icon} color={theme.text} size={24} />
    </TouchableOpacity>
  );
};

interface IModalTopBarProps {
  title: string;
  onClose: () => void;
}

/** Close button and title of a full screen modal. Children are the buttons on the right. */
export const ModalTopBar: FC<PropsWithChildren<IModalTopBarProps>> = ({
  title,
  onClose,
  children,
}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.background,
    },
    title: {
      flex: 1,
      color: theme.text,
      fontSize: 16,
    },
  }));
  const intl = useIntl();

  return (
    <View style={styles.wrapper}>
      <ModalTopBarIcon
        icon="close"
        label={intl.formatMessage(messages.close)}
        onPress={onClose}
      />
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {children}
    </View>
  );
};
