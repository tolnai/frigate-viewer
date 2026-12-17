import {format} from 'date-fns';
import React, {useCallback, useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {FlatList, Image, Text, TouchableOpacity, View} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {Background} from '../../components/Background';
import {Refresh} from '../../components/Refresh';
import {useStyles} from '../../helpers/colors';
import {useDateLocale} from '../../helpers/locale';
import {authorizationHeader, buildMediaUrl, useRest} from '../../helpers/rest';
import {selectServer} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {menuButton, useMenu} from '../menu/menuHelpers';
import {messages} from './messages';

// Response of /api/exports (Frigate 0.14+).
export interface IExport {
  id: string;
  camera: string;
  name: string;
  date: number;
  video_path: string;
  thumb_path: string;
  in_progress: boolean;
}

export const Exports: NavigationFunctionComponent = ({componentId}) => {
  useMenu(componentId, 'exports');
  const styles = useStyles(({theme}) => ({
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 8,
      borderBottomWidth: 1,
      borderColor: theme.highlighted,
    },
    disabled: {
      opacity: 0.5,
    },
    thumbnail: {
      width: 112,
      height: 63,
      borderRadius: 4,
      backgroundColor: 'black',
    },
    description: {
      flex: 1,
      marginLeft: 12,
    },
    name: {
      color: theme.text,
      fontWeight: '600',
    },
    details: {
      marginTop: 4,
      color: theme.text,
      fontSize: 12,
    },
    empty: {
      padding: 20,
      color: theme.text,
      textAlign: 'center',
    },
  }));
  const intl = useIntl();
  const dateLocale = useDateLocale();
  const server = useAppSelector(selectServer);
  const {get} = useRest();
  const [exports, setExports] = useState<IExport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Navigation.mergeOptions(componentId, {
      topBar: {
        title: {
          text: intl.formatMessage(messages['topBar.title']),
        },
        leftButtons: [menuButton],
      },
    });
  }, [componentId, intl]);

  const refresh = useCallback(() => {
    setLoading(true);
    get<IExport[]>(server, 'exports')
      .then(items => setExports([...items].sort((a, b) => b.date - a.date)))
      .catch(() => setExports([]))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server]);

  useEffect(refresh, [refresh]);

  const play = (item: IExport) =>
    Navigation.showModal({
      component: {name: 'ExportPlayer', passProps: {item}},
    });

  return (
    <Background>
      <FlatList
        data={exports}
        keyExtractor={item => item.id}
        refreshControl={<Refresh refreshing={loading} onRefresh={refresh} />}
        ListEmptyComponent={
          loading ? null : (
            <Text style={styles.empty}>
              {intl.formatMessage(messages.noExports)}
            </Text>
          )
        }
        renderItem={({item}) => (
          <TouchableOpacity
            style={[styles.item, item.in_progress && styles.disabled]}
            disabled={item.in_progress}
            onPress={() => play(item)}>
            <Image
              style={styles.thumbnail as {}}
              source={{
                uri: buildMediaUrl(server, item.thumb_path),
                headers: authorizationHeader(server),
              }}
            />
            <View style={styles.description}>
              <Text style={styles.name} numberOfLines={2}>
                {item.name}
              </Text>
              <Text style={styles.details}>
                {item.camera} ·{' '}
                {item.in_progress
                  ? intl.formatMessage(messages.inProgress)
                  : format(new Date(item.date * 1000), 'PP p', {
                      locale: dateLocale,
                    })}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </Background>
  );
};
