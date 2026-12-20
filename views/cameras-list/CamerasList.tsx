import React, {useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {FlatList, Text} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {useRest} from '../../helpers/rest';
import {resetSso} from '../../helpers/sso';
import {
  selectAvailableCameras,
  setAvailableAudioCameras,
  setAvailableCameras,
  setAvailableGroups,
  setAvailableLabels,
  setAvailableStreams,
  setAvailableZones,
} from '../../store/events';
import {
  selectCamerasShowRecentEvents,
  selectServer,
  setActiveCamerasView,
} from '../../store/settings';
import {useAppDispatch, useAppSelector} from '../../store/store';
import {menuButton, useMenu} from '../menu/menuHelpers';
import {CameraTile} from './CameraTile';
import {messages} from './messages';
import {useNoServer} from '../settings/useNoServer';
import {Background} from '../../components/Background';
import {useStyles} from '../../helpers/colors';
import {View} from 'react-native-ui-lib';
import {Refresh} from '../../components/Refresh';
import {Segments} from '../../components/Segments';
import {editButton} from '../../helpers/buttonts';
import {openModal} from '../../helpers/navigation';
import {RecentEvents} from './RecentEvents';
import {useCamerasViews} from './useCamerasViews';
import {
  getCameraStreams,
  ILiveStreamsConfig,
} from '../camera-preview/liveStreams';

interface IConfigResponse extends ILiveStreamsConfig {
  cameras: Record<
    string,
    ILiveStreamsConfig['cameras'][string] & {
      zones: Record<string, unknown>;
      ui?: {order?: number};
      audio?: {enabled?: boolean};
    }
  >;
  camera_groups?: Record<
    string,
    {cameras: string[]; icon?: string; order: number}
  >;
  objects: {
    track: string[];
  };
}

export const CamerasList: NavigationFunctionComponent = ({componentId}) => {
  const styles = useStyles(({theme}) => ({
    noCameras: {
      padding: 20,
      color: theme.text,
      textAlign: 'center',
    },
  }));

  useMenu(componentId, 'camerasList');
  useNoServer();
  const [loading, setLoading] = useState(true);
  const [refreshCount, setRefreshCount] = useState(0);
  const server = useAppSelector(selectServer);
  const cameras = useAppSelector(selectAvailableCameras);
  const showRecentEvents = useAppSelector(selectCamerasShowRecentEvents);
  const {views, activeView} = useCamerasViews();
  const {numColumns} = activeView;
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const {get} = useRest();

  useEffect(() => {
    Navigation.mergeOptions(componentId, {
      topBar: {
        title: {
          text: intl.formatMessage(messages['topBar.title']),
        },
        leftButtons: [menuButton],
        rightButtons: [editButton(() => openModal('CamerasViewEditor'))],
      },
    });
  }, [componentId, intl]);

  const refresh = () => {
    setLoading(true);
    setRefreshCount(count => count + 1);
    get<IConfigResponse>(server, `config`)
      .then(config => {
        const order = (camera: string) => config.cameras[camera].ui?.order ?? 0;
        const availableCameras = Object.keys(config.cameras).sort(
          (a, b) => order(a) - order(b),
        );
        const availableGroups = Object.entries(config.camera_groups ?? {})
          .sort(([, a], [, b]) => a.order - b.order)
          .map(([name, group]) => ({
            name,
            icon: group.icon,
            cameras: group.cameras,
          }));
        const availableLabels = config.objects.track;
        const availableZones = availableCameras.reduce(
          (zones, cameraName) => [
            ...zones,
            ...Object.keys(config.cameras[cameraName].zones).filter(
              zoneName => !zones.includes(zoneName),
            ),
          ],
          [] as string[],
        );
        dispatch(setAvailableCameras(availableCameras));
        dispatch(setAvailableGroups(availableGroups));
        dispatch(setAvailableLabels(availableLabels));
        dispatch(setAvailableZones(availableZones));
        dispatch(setAvailableStreams(getCameraStreams(config)));
        dispatch(
          setAvailableAudioCameras(
            availableCameras.filter(
              camera => config.cameras[camera].audio?.enabled,
            ),
          ),
        );
      })
      .catch(() => {
        dispatch(setAvailableCameras([]));
        return [];
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const refreshByUser = () => {
    resetSso();
    refresh();
  };

  useEffect(() => {
    if (server.host) {
      resetSso();
      refresh();
    }
  }, [server]);

  return (
    <Background>
      {views.length > 1 && (
        <Segments
          minWidth={100}
          segments={views.map(({id, name, icon}) => ({
            key: id,
            icon,
            label: name ?? intl.formatMessage(messages['view.all']),
            selected: id === activeView.id,
            onPress: () => dispatch(setActiveCamerasView(id)),
          }))}
        />
      )}
      {showRecentEvents && <RecentEvents refreshKey={refreshCount} />}
      {!loading && cameras.length === 0 && (
        <View>
          <Refresh refreshing={loading} onRefresh={refreshByUser} />
          <Text style={styles.noCameras}>
            {intl.formatMessage(messages['noCameras'])}
          </Text>
        </View>
      )}
      <FlatList
        data={activeView.visible}
        renderItem={({item}) => (
          <CameraTile cameraName={item} numColumns={numColumns} />
        )}
        key={numColumns}
        keyExtractor={cameraName => cameraName}
        numColumns={numColumns}
        refreshControl={
          <Refresh refreshing={loading} onRefresh={refreshByUser} />
        }
      />
    </Background>
  );
};
