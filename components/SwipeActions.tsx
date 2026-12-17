import React, {FC, PropsWithChildren, useRef} from 'react';
import {StyleProp, StyleSheet, Text, View, ViewStyle} from 'react-native';
import {TouchableOpacity} from 'react-native-gesture-handler';
import ReanimatedSwipeable, {
  SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import {Icon} from './icons/Icon';

export interface ISwipeAction {
  label: string;
  icon: string;
  color: string;
  onPress: () => void;
}

interface ISwipeActionsProps {
  style?: StyleProp<ViewStyle>;
  left?: ISwipeAction[];
  right?: ISwipeAction[];
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
  },
  action: {
    width: 80,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  label: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});

/** Row with buttons that appear on a horizontal swipe. */
export const SwipeActions: FC<PropsWithChildren<ISwipeActionsProps>> = ({
  style,
  left = [],
  right = [],
  children,
}) => {
  const swipeable = useRef<SwipeableMethods>(null);

  const renderActions = (actions: ISwipeAction[]) => () =>
    (
      <View style={styles.actions}>
        {actions.map(({label, icon, color, onPress}) => (
          <TouchableOpacity
            key={label}
            style={[styles.action, {backgroundColor: color}]}
            onPress={() => {
              swipeable.current?.close();
              onPress();
            }}>
            <Icon name={icon} color="white" size={24} />
            <Text style={styles.label}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    );

  return (
    <ReanimatedSwipeable
      ref={swipeable}
      containerStyle={style}
      overshootLeft={false}
      overshootRight={false}
      renderLeftActions={left.length > 0 ? renderActions(left) : undefined}
      renderRightActions={right.length > 0 ? renderActions(right) : undefined}>
      {children}
    </ReanimatedSwipeable>
  );
};
