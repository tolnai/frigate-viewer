import React, {FC} from 'react';
import {useIntl} from 'react-intl';
import {StyleProp, StyleSheet, Text, View, ViewStyle} from 'react-native';
import {LiveStatus} from './liveStatus';
import {messages} from './messages';

const colors: Record<LiveStatus, {background: string; text: string}> = {
  live: {background: '#2e7d32', text: 'white'},
  connecting: {background: '#000000a0', text: 'white'},
  slow: {background: '#f9a825', text: 'black'},
  stopped: {background: '#c62828', text: 'white'},
  images: {background: '#000000a0', text: 'white'},
};

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    right: 8,
    top: 14,
    height: 28,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 14,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  text: {
    fontSize: 13,
    fontWeight: 'bold',
  },
});

interface IStatusBadgeProps {
  status: LiveStatus;
  // Time since the last picture.
  age?: number;
  style?: StyleProp<ViewStyle>;
}

export const StatusBadge: FC<IStatusBadgeProps> = ({
  status,
  age = 0,
  style,
}) => {
  const intl = useIntl();
  const seconds = Math.floor(age / 1000);
  const label =
    status === 'live'
      ? intl.formatMessage(messages['status.live'])
      : status === 'connecting'
      ? intl.formatMessage(messages['status.connecting'])
      : status === 'images'
      ? intl.formatMessage(messages['status.images'])
      : seconds < 60
      ? intl.formatMessage(messages['status.noPictureSeconds'], {
          seconds,
        })
      : intl.formatMessage(messages['status.noPictureMinutes'], {
          minutes: Math.floor(seconds / 60),
        });
  const {background, text} = colors[status];

  return (
    <View style={[styles.badge, {backgroundColor: background}, style]}>
      <View style={[styles.dot, {backgroundColor: text}]} />
      <Text style={[styles.text, {color: text}]}>{label}</Text>
    </View>
  );
};
