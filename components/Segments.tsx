import React, {FC, useRef} from 'react';
import {ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {useStyles, useTheme} from '../helpers/colors';
import {Icon} from './icons/Icon';

export interface ISegment {
  key: string;
  label: string;
  icon?: string;
  selected?: boolean;
  // Color of the mark at the bottom.
  mark?: string;
  // Disabled when undefined.
  onPress?: () => void;
}

interface ISegmentsProps {
  segments: ISegment[];
  minWidth: number;
  equalWidth?: boolean;
}

/** Joined buttons that fill the width, and scroll when they don't fit. */
export const Segments: FC<ISegmentsProps> = ({
  segments,
  minWidth,
  equalWidth,
}) => {
  const styles = useStyles(({theme}) => ({
    // A horizontal list would also fill the free height.
    scroll: {
      flexGrow: 0,
      flexShrink: 0,
      backgroundColor: theme.surface,
    },
    segments: {
      flexGrow: 1,
    },
    segment: {
      flexGrow: 1,
      height: 40,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    padded: {
      paddingHorizontal: 12,
    },
    selected: {
      backgroundColor: theme.accent,
    },
    label: {
      color: theme.text,
      fontWeight: '500',
    },
    labelSelected: {
      color: 'white',
      fontWeight: '600',
    },
    labelDisabled: {
      color: theme.disabled,
      opacity: 0.5,
    },
    mark: {
      position: 'absolute',
      left: 3,
      right: 3,
      bottom: 3,
      height: 4,
      borderRadius: 2,
    },
  }));
  const theme = useTheme();
  const scroll = useRef<ScrollView>(null);
  const scrolled = useRef(false);

  return (
    <ScrollView
      ref={scroll}
      style={styles.scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.segments}>
      {segments.map(({key, label, icon, selected, mark, onPress}) => (
        <TouchableOpacity
          key={key}
          style={[
            styles.segment,
            {minWidth, flexBasis: equalWidth ? 0 : undefined},
            !equalWidth && styles.padded,
            selected && styles.selected,
          ]}
          disabled={!onPress}
          accessibilityState={{selected, disabled: !onPress}}
          onLayout={({nativeEvent: {layout}}) => {
            // Show the selected item when the panel opens.
            if (selected && !scrolled.current) {
              scrolled.current = true;
              scroll.current?.scrollTo({
                x: layout.x - layout.width,
                animated: false,
              });
            }
          }}
          onPress={onPress}>
          {icon && (
            <Icon
              name={icon}
              size={18}
              color={selected ? 'white' : theme.text}
            />
          )}
          <Text
            style={[
              styles.label,
              selected && styles.labelSelected,
              !onPress && styles.labelDisabled,
            ]}
            numberOfLines={1}>
            {label}
          </Text>
          {mark && <View style={[styles.mark, {backgroundColor: mark}]} />}
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};
