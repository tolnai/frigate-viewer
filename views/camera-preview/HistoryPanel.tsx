import {format} from 'date-fns';
import React, {FC, useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {useStyles} from '../../helpers/colors';
import {useDateLocale} from '../../helpers/locale';
import {useRest} from '../../helpers/rest';
import {selectServer} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {dayOf, hourStart, IRecordingsDay} from './history';
import {messages} from './messages';

const colors = {
  live: '#2e9e5b',
  objects: '#b7791f',
  motion: '#3b78b5',
  still: '#6b7280',
};

interface ISegment {
  key: string;
  label: string;
  selected?: boolean;
  color?: string;
  // Disabled when undefined.
  onPress?: () => void;
}

// Joined buttons that fill the width, and scroll when they don't fit.
const Segments: FC<{
  segments: ISegment[];
  minWidth: number;
  equalWidth?: boolean;
}> = ({segments, minWidth, equalWidth}) => {
  const styles = useStyles(({theme}) => ({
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

const allHours = Array.from({length: 24}, (_, hour) =>
  `${hour}`.padStart(2, '0'),
);

interface IHistoryPanelProps {
  cameraName: string;
  cameras: string[];
  // Start of the played hour. Live view when undefined.
  selected?: number;
  onSelect: (start?: number) => void;
  onSelectCamera: (cameraName: string) => void;
}

export const HistoryPanel: FC<IHistoryPanelProps> = ({
  cameraName,
  cameras,
  selected,
  onSelect,
  onSelectCamera,
}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      paddingBottom: 8,
      backgroundColor: theme.background,
    },
    title: {
      marginTop: 8,
      marginBottom: 2,
      marginLeft: 8,
      color: theme.text,
      fontSize: 12,
      fontWeight: '600',
    },
    empty: {
      padding: 12,
      color: theme.text,
    },
  }));
  const server = useAppSelector(selectServer);
  const intl = useIntl();
  const dateLocale = useDateLocale();
  const {get} = useRest();
  const [days, setDays] = useState<IRecordingsDay[]>();
  const [day, setDay] = useState(
    selected !== undefined ? dayOf(selected) : undefined,
  );

  useEffect(() => {
    let current = true;
    get<IRecordingsDay[]>(server, `${cameraName}/recordings/summary`, {
      queryParams: {
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    })
      .catch(() => [])
      .then(summary => {
        if (!current) {
          return;
        }
        setDays([...summary].reverse());
        // The new camera may have no recording for the played hour.
        if (
          selected !== undefined &&
          !summary.some(item =>
            item.hours.some(({hour}) => hourStart(item.day, hour) === selected),
          )
        ) {
          onSelect(undefined);
        }
      });
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraName, server]);

  const shownDay =
    days?.find(item => item.day === day) ?? days?.[days.length - 1];

  const hourSegment = (day: IRecordingsDay, hour: string): ISegment => {
    const recorded = day.hours.find(item => item.hour === hour);
    if (!recorded) {
      return {key: hour, label: hour};
    }
    const start = hourStart(day.day, hour);
    return {
      key: hour,
      label: hour,
      selected: start === selected,
      color:
        recorded.events || recorded.objects
          ? colors.objects
          : recorded.motion
          ? colors.motion
          : colors.still,
      onPress: () => onSelect(start),
    };
  };

  return (
    <View style={styles.wrapper}>
      {days?.length === 0 && (
        <Text style={styles.empty}>
          {intl.formatMessage(messages.noRecordings)}
        </Text>
      )}
      {shownDay && (
        <>
          <Text style={styles.title}>{intl.formatMessage(messages.days)}</Text>
          <Segments
            minWidth={72}
            segments={[
              ...days!.map(item => ({
                key: item.day,
                label: format(
                  new Date(hourStart(item.day, '12') * 1000),
                  'EEE d',
                  {locale: dateLocale},
                ),
                selected: item === shownDay,
                color: colors.motion,
                onPress: () => setDay(item.day),
              })),
              {
                key: 'live',
                label: intl.formatMessage(messages.live),
                selected: selected === undefined,
                color: colors.live,
                onPress: () => onSelect(undefined),
              },
            ]}
          />
          <Text style={styles.title}>{intl.formatMessage(messages.hours)}</Text>
          {[allHours.slice(0, 12), allHours.slice(12)].map(hours => (
            <Segments
              key={hours[0]}
              minWidth={24}
              equalWidth
              segments={hours.map(hour => hourSegment(shownDay, hour))}
            />
          ))}
        </>
      )}
      <Text style={styles.title}>{intl.formatMessage(messages.cameras)}</Text>
      <Segments
        minWidth={80}
        segments={cameras.map(name => ({
          key: name,
          label: name,
          selected: name === cameraName,
          color: colors.motion,
          onPress: () => onSelectCamera(name),
        }))}
      />
    </View>
  );
};
