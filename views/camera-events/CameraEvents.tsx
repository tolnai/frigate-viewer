import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {Dimensions, FlatList, Text, ToastAndroid} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {useRest} from '../../helpers/rest';
import {
  selectFiltersCameras,
  selectFiltersLabels,
  selectFiltersRetained,
  selectFiltersZones,
  setFiltersRetained,
} from '../../store/events';
import {
  selectEventsLockLandscapePlaybackOrientation,
  selectEventsNumColumns,
  selectEventsSnapshotHeight,
  selectServer,
  setEventSnapshotHeight,
} from '../../store/settings';
import {useAppDispatch, useAppSelector} from '../../store/store';
import {openModal} from '../../helpers/navigation';
import {
  filterButton,
  retainedButton,
  useEventsFilters,
} from '../events-filters/eventsFiltersHelpers';
import {menuButton, useMenu} from '../menu/menuHelpers';
import {CameraEvent, ICameraEvent} from './CameraEvent';
import {messages} from './messages';
import {useNoServer} from '../settings/useNoServer';
import {Background} from '../../components/Background';
import {useOrientation} from '../../helpers/screen';
import {Share} from './Share';
import {useStyles} from '../../helpers/colors';
import {Refresh} from '../../components/Refresh';
import {View} from 'react-native-ui-lib';

export interface ICameraEventsProps {
  cameraNames?: string[];
}

export const CameraEvents: NavigationFunctionComponent<ICameraEventsProps> = ({
  cameraNames,
  componentId,
}) => {
  const isSpecificCamera = useMemo(
    () => cameraNames && cameraNames.length === 1,
    [cameraNames],
  );
  useNoServer();
  useMenu(componentId, isSpecificCamera ? 'camerasList' : 'cameraEvents');
  useEventsFilters(componentId, cameraNames);

  const styles = useStyles(({theme}) => ({
    noEvents: {
      padding: 20,
      color: theme.text,
      textAlign: 'center',
    },
  }));

  const listRef = useRef<FlatList<ICameraEvent>>(null);
  const [refreshing, setRefreshing] = useState(true);
  const [events, setEvents] = useState<ICameraEvent[]>([]);
  const [endReached, setEndReached] = useState<boolean>(false);
  const [snapshotDimensions, setSnapshotDimensions] =
    useState<[number, number]>();
  const [sharedEvent, setSharedEvent] = useState<ICameraEvent>();
  const dispatch = useAppDispatch();
  const server = useAppSelector(selectServer);
  const numColumns = useAppSelector(selectEventsNumColumns);
  const snapshotHeight = useAppSelector(selectEventsSnapshotHeight);
  const filtersCameras = useAppSelector(selectFiltersCameras);
  const filtersLabels = useAppSelector(selectFiltersLabels);
  const filtersZones = useAppSelector(selectFiltersZones);
  const filtersRetained = useAppSelector(selectFiltersRetained);
  const lockLandscapePlaybackOrientation = useAppSelector(
    selectEventsLockLandscapePlaybackOrientation,
  );
  const intl = useIntl();
  const {orientation, setComponentId} = useOrientation();
  const {get} = useRest();

  const filterCount =
    filtersCameras.length + filtersLabels.length + filtersZones.length;

  useEffect(() => {
    Navigation.mergeOptions(componentId, {
      topBar: {
        title: {
          text: isSpecificCamera
            ? intl.formatMessage(messages['topBar.specificCamera.title'], {
                cameraName: cameraNames![0],
              })
            : intl.formatMessage(messages['topBar.general.title']),
        },
        ...(isSpecificCamera ? {} : {leftButtons: [menuButton]}),
        rightButtons: [
          filterButton(filterCount),
          retainedButton(filtersRetained, () =>
            dispatch(setFiltersRetained(!filtersRetained)),
          ),
        ],
      },
    });
  }, [
    componentId,
    intl,
    cameraNames,
    isSpecificCamera,
    filterCount,
    filtersRetained,
    dispatch,
  ]);

  useEffect(() => {
    Navigation.updateProps('FilterButton', {
      count: filterCount,
    });
  }, [filterCount]);

  const eventsQueryParams = useMemo(
    () => ({
      ...(cameraNames
        ? {cameras: cameraNames.join(',')}
        : filtersCameras.length > 0
        ? {cameras: filtersCameras.join(',')}
        : {}),
      ...(filtersLabels.length > 0 ? {labels: filtersLabels.join(',')} : {}),
      ...(filtersZones.length > 0 ? {zones: filtersZones.join(',')} : {}),
      ...(!refreshing && events.length > 0
        ? {before: `${events[events.length - 1].start_time}`}
        : {}),
      favorites: filtersRetained ? '1' : '0',
      limit: '100',
      include_thumbnails: '0',
    }),
    [
      cameraNames,
      events,
      filtersCameras,
      filtersLabels,
      filtersZones,
      filtersRetained,
      refreshing,
    ],
  );

  const watchEndReached = (data: ICameraEvent[]) => {
    if (data.length === 0) {
      setEndReached(true);
    }
  };

  const refresh = () => {
    setEndReached(false);
    setRefreshing(true);
  };

  useEffect(() => {
    if (server.host) {
      if (refreshing) {
        get<ICameraEvent[]>(server, `events`, {queryParams: eventsQueryParams})
          .then(data => {
            watchEndReached(data);
            setEvents(data);
            if (data.length > 0) {
              listRef.current?.scrollToIndex({index: 0});
            }
          })
          .catch(() => {})
          .finally(() => {
            setRefreshing(false);
          });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshing]);

  const loadMore = () => {
    if (!endReached) {
      get<ICameraEvent[]>(server, `events`, {
        queryParams: eventsQueryParams,
      }).then(data => {
        watchEndReached(data);
        setEvents([...events, ...data]);
      });
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersCameras, filtersLabels, filtersZones, filtersRetained]);

  const onDelete = (deletedIds: string[]) => {
    setEvents(events.filter(event => !deletedIds.includes(event.id)));
  };

  const onSnapshotDimensions = (width: number, height: number) => {
    if (!snapshotDimensions) {
      setSnapshotDimensions([width, height]);
    }
  };

  useEffect(() => {
    if (snapshotDimensions) {
      const [width, height] = snapshotDimensions;
      const proportion = height / width;
      const windowWidth = Dimensions.get('window').width;
      const newHeight = (windowWidth * proportion) / numColumns;
      if (newHeight !== snapshotHeight) {
        dispatch(setEventSnapshotHeight(newHeight));
      }
    }
  }, [snapshotDimensions, numColumns, orientation]);

  const showEventClip = (event: ICameraEvent) => {
    if (event.has_clip) {
      openModal(
        'CameraEventClip',
        {event},
        {
          layout: {
            orientation: [
              lockLandscapePlaybackOrientation ? 'sensorLandscape' : 'sensor',
            ],
          },
        },
      ).then(modalId => {
        if (modalId) {
          setComponentId(modalId);
        }
      });
    } else {
      ToastAndroid.showWithGravity(
        intl.formatMessage(messages['toast.noClip']),
        ToastAndroid.LONG,
        ToastAndroid.TOP,
      );
    }
  };

  return (
    <Background>
      {!refreshing && events.length === 0 && (
        <View>
          <Refresh refreshing={refreshing} onRefresh={refresh} />
          <Text style={styles.noEvents}>
            {intl.formatMessage(messages['noEvents'])}
          </Text>
        </View>
      )}
      <FlatList
        ref={listRef}
        data={events}
        renderItem={({item}) => (
          <CameraEvent
            {...item}
            componentId={componentId}
            onDelete={onDelete}
            onSnapshotDimensions={onSnapshotDimensions}
            onEventPress={showEventClip}
            onShare={setSharedEvent}
          />
        )}
        keyExtractor={data => data.id}
        initialNumToRender={30}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        numColumns={numColumns}
        refreshControl={<Refresh refreshing={refreshing} onRefresh={refresh} />}
      />
      <Share event={sharedEvent} onDismiss={() => setSharedEvent(undefined)} />
    </Background>
  );
};
