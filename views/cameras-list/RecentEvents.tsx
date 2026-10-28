import React, {FC, useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {
  FlatList,
  Image,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';
import {Navigation} from 'react-native-navigation';
import {
  authorizationHeader,
  buildServerApiUrl,
  useRest,
} from '../../helpers/rest';
import {useStyles} from '../../helpers/colors';
import {selectServer} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {ICameraEvent} from '../camera-events/CameraEvent';
import {messages as eventMessages} from '../camera-events/messages';

const RECENT_LIMIT = 15;
const THUMB_WIDTH = 96;
const THUMB_HEIGHT = 64;

const timeAgo = (startTime: number) => {
  const seconds = Math.max(0, Math.round(Date.now() / 1000 - startTime));
  if (seconds < 60) {
    return `${seconds}s`;
  }
  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m`;
  }
  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)}h`;
  }
  return `${Math.floor(seconds / 86400)}d`;
};

interface IRecentEventsProps {
  // Changing this value triggers a reload.
  refreshKey: number;
}

export const RecentEvents: FC<IRecentEventsProps> = ({refreshKey}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      height: THUMB_HEIGHT + 8,
      backgroundColor: theme.background,
    },
    list: {
      paddingHorizontal: 4,
      alignItems: 'center',
    },
    item: {
      width: THUMB_WIDTH,
      height: THUMB_HEIGHT,
      marginHorizontal: 2,
      borderRadius: 4,
      overflow: 'hidden',
      backgroundColor: 'black',
    },
    caption: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: 3,
      backgroundColor: 'rgba(0,0,0,0.6)',
    },
    captionText: {
      color: 'white',
      fontSize: 10,
    },
    time: {
      position: 'absolute',
      top: 0,
      right: 0,
      paddingHorizontal: 4,
      borderBottomLeftRadius: 4,
      backgroundColor: 'rgba(0,0,0,0.6)',
    },
    inProgress: {
      color: 'gold',
    },
  }));

  const server = useAppSelector(selectServer);
  const intl = useIntl();
  const {get} = useRest();
  const [events, setEvents] = useState<ICameraEvent[]>([]);

  useEffect(() => {
    if (!server.host) {
      return;
    }
    get<ICameraEvent[]>(server, 'events', {
      queryParams: {
        limit: `${RECENT_LIMIT}`,
        include_thumbnails: '0',
      },
    })
      .then(setEvents)
      .catch(() => setEvents([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server, refreshKey]);

  if (events.length === 0) {
    return null;
  }

  const apiUrl = buildServerApiUrl(server);

  const open = (event: ICameraEvent) => {
    if (!event.has_clip) {
      ToastAndroid.showWithGravity(
        intl.formatMessage(eventMessages['toast.noClip']),
        ToastAndroid.LONG,
        ToastAndroid.TOP,
      );
      return;
    }
    Navigation.showModal({
      component: {name: 'CameraEventClip', passProps: {event}},
    });
  };

  return (
    <View style={styles.wrapper}>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={events}
        keyExtractor={event => event.id}
        contentContainerStyle={styles.list}
        renderItem={({item}) => (
          <TouchableOpacity style={styles.item} onPress={() => open(item)}>
            <Image
              style={{flex: 1}}
              resizeMode="cover"
              source={{
                uri: `${apiUrl}/events/${item.id}/thumbnail.jpg`,
                headers: authorizationHeader(server),
              }}
            />
            <View style={styles.time}>
              <Text
                style={[
                  styles.captionText,
                  !item.end_time && styles.inProgress,
                ]}
                numberOfLines={1}>
                {item.end_time ? timeAgo(item.start_time) : 'live'}
              </Text>
            </View>
            <View style={styles.caption}>
              <Text style={styles.captionText} numberOfLines={1}>
                {item.label} · {item.camera}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};
