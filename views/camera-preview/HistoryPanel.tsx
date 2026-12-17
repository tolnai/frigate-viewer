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

interface IChip {
  key: string;
  label: string;
  selected: boolean;
  color: string;
  onPress: () => void;
}

const ChipRow: FC<{title: string; chips: IChip[]; startAtEnd?: boolean}> = ({
  title,
  chips,
  startAtEnd,
}) => {
  const styles = useStyles(({theme}) => ({
    title: {
      marginTop: 8,
      marginLeft: 8,
      color: theme.text,
      fontSize: 12,
      fontWeight: '600',
    },
    chips: {
      paddingHorizontal: 6,
    },
    chip: {
      minWidth: 44,
      height: 36,
      margin: 2,
      paddingHorizontal: 10,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 4,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    selected: {
      borderColor: theme.text,
    },
    label: {
      color: 'white',
      fontWeight: '600',
    },
  }));
  const scroll = useRef<ScrollView>(null);

  return (
    <View>
      <Text style={styles.title}>{title}</Text>
      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        onContentSizeChange={() =>
          startAtEnd && scroll.current?.scrollToEnd({animated: false})
        }>
        {chips.map(({key, label, selected, color, onPress}) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.chip,
              {backgroundColor: color},
              selected && styles.selected,
            ]}
            onPress={onPress}>
            <Text style={styles.label}>{label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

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

  return (
    <View style={styles.wrapper}>
      {days?.length === 0 && (
        <Text style={styles.empty}>
          {intl.formatMessage(messages.noRecordings)}
        </Text>
      )}
      {shownDay && (
        <>
          <ChipRow
            title={intl.formatMessage(messages.days)}
            startAtEnd
            chips={[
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
          <ChipRow
            key={shownDay.day}
            title={intl.formatMessage(messages.hours)}
            startAtEnd={shownDay === days![days!.length - 1]}
            chips={[...shownDay.hours].reverse().map(item => {
              const start = hourStart(shownDay.day, item.hour);
              return {
                key: item.hour,
                label: item.hour,
                selected: start === selected,
                color:
                  item.events || item.objects
                    ? colors.objects
                    : item.motion
                    ? colors.motion
                    : colors.still,
                onPress: () => onSelect(start),
              };
            })}
          />
        </>
      )}
      <ChipRow
        title={intl.formatMessage(messages.cameras)}
        chips={cameras.map(name => ({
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
