import {format} from 'date-fns';
import React, {FC, useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {Text, View} from 'react-native';
import {ISegment, Segments} from '../../components/Segments';
import {useStyles, useTheme} from '../../helpers/colors';
import {useDateLocale} from '../../helpers/locale';
import {useRest} from '../../helpers/rest';
import {selectServer} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {dayOf, hourStart, IRecordingsDay} from './history';
import {messages} from './messages';

const marks = {
  objects: '#f97316',
  motion: '#7c8db5',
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
  const theme = useTheme();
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
      mark:
        recorded.events || recorded.objects
          ? marks.objects
          : recorded.motion
          ? marks.motion
          : undefined,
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
                selected:
                  selected !== undefined && dayOf(selected) === item.day,
                mark: item === shownDay ? theme.accent : undefined,
                onPress: () => setDay(item.day),
              })),
              {
                key: 'live',
                label: intl.formatMessage(messages.live),
                selected: selected === undefined,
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
          onPress: () => onSelectCamera(name),
        }))}
      />
    </View>
  );
};
