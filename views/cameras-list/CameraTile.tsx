import React, {FC, useEffect, useMemo, useRef, useState} from 'react';
import type {PropsWithChildren} from 'react';
import {Dimensions, Image, StyleSheet, Text, View} from 'react-native';
import {Carousel} from 'react-native-ui-lib';
import crashlytics from '../../helpers/crashlytics';
import {useAppDispatch, useAppSelector} from '../../store/store';
import {
  selectCamerasactionWhenPressed,
  selectCamerasLiveView,
  selectCamerasPreviewHeight,
  selectCamerasRefreshFrequency,
  selectCamerasShowBoundingBoxes,
  selectEventsLockLandscapePlaybackOrientation,
  selectServer,
  setCameraPreviewHeight,
} from '../../store/settings';
import {openModal, openScreen} from '../../helpers/navigation';
import {CameraLabels} from './CameraLabels';
import {setFiltersLabels, setFiltersZones} from '../../store/events';
import {ImagePreview} from './ImagePreview';
import {
  authorizationHeader,
  buildServerApiUrl,
  buildServerUrl,
  useRest,
} from '../../helpers/rest';
import {ICameraEvent} from '../camera-events/CameraEvent';
import {LastEvent} from './LastEvent';

const stylesFn = (numColumns: number) =>
  StyleSheet.create({
    cameraTileTitle: {
      position: 'absolute',
      left: 2,
      top: 1,
      width: '100%',
      paddingVertical: 5 / numColumns,
      paddingHorizontal: 14 / numColumns,
      fontSize: 16 / numColumns,
      fontWeight: '300',
      color: 'white',
      backgroundColor: '#00000040',
    },
  });

type CameraTileProps = PropsWithChildren<{
  cameraName: string;
  numColumns: number;
}>;

// Latest image of each camera, shown until the new one is loaded.
const lastImages = new Map<string, string>();

export const CameraTile: FC<CameraTileProps> = ({cameraName, numColumns}) => {
  const [lastEvent, setLastEvent] = useState<ICameraEvent>();
  const dispatch = useAppDispatch();
  const server = useAppSelector(selectServer);
  const imageKey = `${buildServerUrl(server)}${cameraName}`;
  const [lastImageSrc, setLastImageSrc] = useState(lastImages.get(imageKey));
  const retry = useRef<NodeJS.Timeout>();
  const refreshFrequency = useAppSelector(selectCamerasRefreshFrequency);
  const showBoundingBoxes = useAppSelector(selectCamerasShowBoundingBoxes);
  const previewHeight = useAppSelector(selectCamerasPreviewHeight);
  const [cameraHeight, setCameraHeight] = useState<number>();
  const liveView = useAppSelector(selectCamerasLiveView);
  const actionWhenPressed = useAppSelector(selectCamerasactionWhenPressed);
  const lockLandscapePlaybackOrientation = useAppSelector(
    selectEventsLockLandscapePlaybackOrientation,
  );
  const interval = useRef<NodeJS.Timeout>();
  const {get} = useRest();

  const getLastImageUrl = () =>
    buildServerApiUrl(server, [cameraName, 'latest.jpg'], {
      bbox: showBoundingBoxes,
      ts: new Date().toISOString(),
    });

  const updateLastImageUrl = (retries = 2) => {
    clearTimeout(retry.current);
    const lastImageUrl = getLastImageUrl();
    Image.getSizeWithHeaders(
      lastImageUrl,
      authorizationHeader(server),
      () => {
        lastImages.set(imageKey, lastImageUrl);
        setLastImageSrc(lastImageUrl);
      },
      () => {
        if (retries > 0) {
          retry.current = setTimeout(
            () => updateLastImageUrl(retries - 1),
            500,
          );
        }
      },
    );
  };

  const getLastEvent = () => {
    get<ICameraEvent[]>(server, `events`, {
      queryParams: {
        cameras: cameraName,
        limit: '1',
        include_thumbnails: '0',
      },
    }).then(data => {
      if (data.length > 0) {
        const event = data[0];
        setLastEvent(event);
      }
    });
  };

  useEffect(() => {
    updateLastImageUrl();
    getLastEvent();
    const removeRefreshing = () => {
      clearTimeout(retry.current);
      if (interval.current) {
        clearInterval(interval.current);
      }
    };
    if (interval.current) {
      clearInterval(interval.current);
    }
    interval.current = setInterval(async () => {
      updateLastImageUrl();
      getLastEvent();
    }, refreshFrequency * 1000);
    return removeRefreshing;
  }, [
    cameraName,
    setLastImageSrc,
    server,
    refreshFrequency,
    showBoundingBoxes,
  ]);

  const showCameraEvents = () =>
    openScreen('CameraEvents', {cameraNames: [cameraName]});

  const showCameraPreview = () =>
    openModal(
      'CameraPreview',
      {cameraName},
      {
        layout: {
          orientation: [
            lockLandscapePlaybackOrientation ? 'sensorLandscape' : 'sensor',
          ],
        },
      },
    );

  const showCameraEventsWithLabel = (label: string) => {
    dispatch(setFiltersLabels([label]));
    dispatch(setFiltersZones([]));
    showCameraEvents();
  };

  const onPreviewLoad = async () => {
    if (liveView) {
      updateLastImageUrl();
    }
    if (lastImageSrc) {
      try {
        crashlytics().log(`Get camera preview size from ${lastImageSrc}`);
        Image.getSize(lastImageSrc, (width, height) => {
          const proportion = height / width;
          const windowWidth = Dimensions.get('window').width;
          const newHeight = (windowWidth * proportion) / numColumns;
          setCameraHeight(newHeight);
          if (newHeight !== previewHeight) {
            dispatch(setCameraPreviewHeight(newHeight));
          }
        });
      } catch (err) {
        crashlytics().recordError(err as Error);
      }
    }
  };

  const onImagePreviewPress = () => {
    switch (actionWhenPressed) {
      case 'events':
        return showCameraEvents();
      case 'preview':
        return showCameraPreview();
    }
  };

  const styles = useMemo(() => stylesFn(numColumns), [numColumns]);

  return (
    <View
      style={{
        width: `${100 / numColumns}%`,
      }}>
      <Carousel initialPage={1}>
        <LastEvent
          height={cameraHeight}
          event={lastEvent}
          numColumns={numColumns}
          onPress={showCameraEvents}
        />
        <ImagePreview
          height={cameraHeight}
          imageUrl={lastImageSrc}
          onPress={onImagePreviewPress}
          onPreviewLoad={onPreviewLoad}
        />
        <CameraLabels
          height={cameraHeight}
          numColumns={numColumns}
          onLabelPress={showCameraEventsWithLabel}
        />
      </Carousel>
      <Text style={[styles.cameraTileTitle]}>{cameraName}</Text>
    </View>
  );
};
