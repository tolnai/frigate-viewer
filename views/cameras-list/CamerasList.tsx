import React, {useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {FlatList, Text} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {isNetworkError} from '../../helpers/rest';
import {resetSso} from '../../helpers/sso';
import {selectAvailableCameras, setAvailableCameras} from '../../store/events';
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
import {moreButton} from '../../helpers/buttonts';
import {openModal} from '../../helpers/navigation';
import {RecentEvents} from './RecentEvents';
import {useCamerasViews} from './useCamerasViews';
import {useLoadConfig} from './useLoadConfig';
import {PopupMenu} from '../../components/PopupMenu';
import {messages as multiLiveMessages} from '../multi-live/messages';

// Wait before reading the config again after it failed.
const RETRY_DELAY = 15000;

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
  const loadConfig = useLoadConfig();
  const retry = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    Navigation.mergeOptions(componentId, {
      topBar: {
        title: {
          text: intl.formatMessage(messages['topBar.title']),
        },
        leftButtons: [menuButton],
        rightButtons: [moreButton(() => setMenuOpen(open => !open))],
      },
    });
  }, [componentId, intl]);

  // Without network the config is read again until it works, for example when the app
  // started offline. Other errors wait for the user.
  const retryLater = (error: unknown) => {
    clearTimeout(retry.current);
    if (isNetworkError(error)) {
      retry.current = setTimeout(
        () =>
          loadConfig()
            .then(() => setRefreshCount(count => count + 1))
            .catch(retryLaterRef.current),
        RETRY_DELAY,
      );
    }
  };
  const retryLaterRef = useRef(retryLater);
  retryLaterRef.current = retryLater;

  const refresh = () => {
    clearTimeout(retry.current);
    setLoading(true);
    setRefreshCount(count => count + 1);
    loadConfig()
      .catch(error => {
        dispatch(setAvailableCameras([]));
        retryLater(error);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => () => clearTimeout(retry.current), []);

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
      {menuOpen && (
        <PopupMenu
          top={0}
          items={[
            {
              icon: 'grid-2x2',
              label: intl.formatMessage(multiLiveMessages.open),
              onPress: () => openModal('MultiLive'),
            },
            {
              icon: 'pencil',
              label: intl.formatMessage(messages['view.edit']),
              onPress: () => openModal('CamerasViewEditor'),
            },
          ]}
          onClose={() => setMenuOpen(false)}
        />
      )}
    </Background>
  );
};
