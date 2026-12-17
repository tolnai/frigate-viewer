import React, {FC, useRef} from 'react';
import {ScrollView, Text, TouchableOpacity} from 'react-native';
import {useStyles} from '../helpers/colors';

export interface ISegment {
  key: string;
  label: string;
  selected?: boolean;
  color?: string;
  // Disabled when undefined.
  onPress?: () => void;
}

// Joined buttons that fill the width, and scroll when they don't fit.
export const Segments: FC<{
  segments: ISegment[];
  minWidth: number;
  equalWidth?: boolean;
}> = ({segments, minWidth, equalWidth}) => {
  const styles = useStyles(({theme}) => ({
    // A horizontal list would also fill the free height.
    scroll: {
      flexGrow: 0,
      flexShrink: 0,
    },
    segments: {
      flexGrow: 1,
    },
    segment: {
      flexGrow: 1,
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: 'transparent',
      backgroundColor: theme.highlighted,
    },
    selected: {
      borderColor: theme.text,
    },
    label: {
      color: 'white',
      fontWeight: '600',
    },
    labelDisabled: {
      color: theme.disabled,
      fontWeight: '400',
    },
  }));
  const scroll = useRef<ScrollView>(null);
  const scrolled = useRef(false);

  return (
    <ScrollView
      ref={scroll}
      style={styles.scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.segments}>
      {segments.map(({key, label, selected, color, onPress}) => (
        <TouchableOpacity
          key={key}
          style={[
            styles.segment,
            {minWidth, flexBasis: equalWidth ? 0 : undefined},
            color ? {backgroundColor: color} : undefined,
            selected && styles.selected,
          ]}
          disabled={!onPress}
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
          <Text
            style={[styles.label, !onPress && styles.labelDisabled]}
            numberOfLines={1}>
            {label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};
