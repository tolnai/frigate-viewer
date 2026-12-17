import React, {FC, useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {TouchableWithoutFeedback, View} from 'react-native';
import {ISwipeAction, SwipeActions} from '../../components/SwipeActions';
import {useRest} from '../../helpers/rest';
import {
  selectEventsSnapshotHeight,
  selectEventsNumColumns,
  selectServer,
} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {EventLabels} from './EventLabels';
import {EventTitle} from './EventTitle';
import {messages} from './messages';
import {EventSnapshot} from './EventSnapshot';
import {useStyles} from '../../helpers/colors';

export interface ICameraEvent {
  id: string;
  camera: string;
  thumbnail: string;
  start_time: number;
  end_time: number; // timestamp
  zones: string[];
  area: string | null;
  box: string | null;
  has_clip: boolean;
  has_snapshot: boolean;
  label: string;
  sub_label: string | null;
  plus_id: string | null;
  data: {
    top_score: number; // float [0,1]
  };
  false_positive: null;
  ratio: null;
  region: null;
  retain_indefinitely: boolean;
}

interface ICameraEventProps extends ICameraEvent {
  componentId: string;
  onDelete: (id: string[]) => void;
  onSnapshotDimensions: (width: number, height: number) => void;
  onEventPress: (event: ICameraEvent) => void;
  onShare: (event: ICameraEvent) => void;
}

export const CameraEvent: FC<ICameraEventProps> = props => {
  const styles = useStyles(({theme}) => ({
    cameraEvent: {
      paddingVertical: 1,
      paddingHorizontal: 2,
      backgroundColor: theme.background,
    },
  }));

  const {onDelete, onSnapshotDimensions, onEventPress, onShare, ...event} =
    props;
  const {
    id,
    has_snapshot,
    start_time,
    end_time,
    label,
    zones,
    data,
    retain_indefinitely,
  } = event;
  const [retained, setRetained] = useState(false);
  const server = useAppSelector(selectServer);
  const snapshotHeight = useAppSelector(selectEventsSnapshotHeight);
  const numColumns = useAppSelector(selectEventsNumColumns);
  const intl = useIntl();
  const {del, post} = useRest();

  useEffect(() => {
    setRetained(retain_indefinitely);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const deleteAction: ISwipeAction = {
    label: intl.formatMessage(messages['action.delete']),
    icon: 'trash-2',
    color: '#c62828',
    onPress: () => {
      del(server, `events/${id}`, {json: false}).then(() => onDelete([id]));
    },
  };

  const retainAction: ISwipeAction = {
    label: intl.formatMessage(
      messages[retained ? 'action.unretain' : 'action.retain'],
    ),
    icon: retained ? 'star-off' : 'star',
    color: retained ? '#b7791f' : '#2e7d32',
    onPress: () => {
      (retained ? del : post)(server, `events/${id}/retain`, {
        json: false,
      }).then(() => setRetained(!retained));
    },
  };

  const shareAction: ISwipeAction = {
    label: intl.formatMessage(messages['action.share']),
    icon: 'share-2',
    color: '#3557e0',
    onPress: () => onShare(event),
  };

  return (
    <SwipeActions
      left={[deleteAction]}
      right={[shareAction, retainAction]}
      style={{
        width: `${100 / numColumns}%`,
        height: snapshotHeight,
      }}>
      <TouchableWithoutFeedback onPress={() => onEventPress(event)}>
        <View
          style={[
            styles.cameraEvent,
            {
              height: snapshotHeight,
            },
          ]}>
          <EventSnapshot
            id={id}
            hasSnapshot={has_snapshot}
            onSnapshotLoad={onSnapshotDimensions}
          />
          <EventTitle
            startTime={start_time}
            endTime={end_time}
            retained={retained}
            numColumns={numColumns}
          />
          <EventLabels
            endTime={end_time}
            label={label}
            zones={zones}
            topScore={data.top_score}
            numColumns={numColumns}
          />
        </View>
      </TouchableWithoutFeedback>
    </SwipeActions>
  );
};
