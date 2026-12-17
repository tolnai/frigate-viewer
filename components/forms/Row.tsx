import React, {FC, PropsWithChildren} from 'react';
import {Pressable, Text, View} from 'react-native';
import {Switch} from 'react-native-ui-lib';
import {palette, useStyles} from '../../helpers/colors';

interface IRowProps {
  text: string;
  tip?: string;
  error?: string;
  required?: boolean;
  onPress?: () => void;
}

/** One-line form field: name on the left, control on the right. */
export const Row: FC<PropsWithChildren<IRowProps>> = ({
  text,
  tip,
  error,
  required,
  onPress,
  children,
}) => {
  const styles = useStyles(({theme}) => ({
    row: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 6,
    },
    description: {
      flex: 1,
      marginRight: 12,
    },
    text: {
      color: theme.text,
      fontSize: 15,
    },
    tip: {
      marginTop: 2,
      color: theme.text,
      fontSize: 11,
      opacity: 0.7,
    },
    error: {
      color: theme.error,
      fontSize: 12,
    },
    control: {
      maxWidth: '55%',
    },
  }));

  return (
    <Pressable style={styles.row} disabled={!onPress} onPress={onPress}>
      <View style={styles.description}>
        <Text style={styles.text}>
          {text}
          {required && <Text style={styles.error}>*</Text>}
        </Text>
        {tip && <Text style={styles.tip}>{tip}</Text>}
        {error && <Text style={styles.error}>{error}</Text>}
      </View>
      <View style={styles.control}>{children}</View>
    </Pressable>
  );
};

interface ISwitchRowProps {
  text: string;
  tip?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

export const SwitchRow: FC<ISwitchRowProps> = ({
  text,
  tip,
  value,
  onValueChange,
}) => (
  <Row text={text} tip={tip} onPress={() => onValueChange(!value)}>
    <Switch
      value={value}
      onColor={palette.frigateBlue}
      onValueChange={onValueChange}
    />
  </Row>
);
