import {FC, useCallback, useEffect, useMemo, useState} from 'react';
import {ZoomableImage} from '../../components/ZoomableImage';
import {ImageLoadEvent, StyleSheet} from 'react-native';
import {useAppSelector} from '../../store/store';
import {
  selectCamerasShowBoundingBoxes,
  selectEventsPhotoPreference,
  selectServer,
} from '../../store/settings';
import {authorizationHeader, buildServerApiUrl} from '../../helpers/rest';

const styles = StyleSheet.create({
  image: {
    flex: 1,
  },
});

interface IEventSnapshotProps {
  id: string;
  hasSnapshot: boolean;
  // Size of the loaded snapshot. Thumbnails are square, they have no useful size.
  onSnapshotLoad?: (width: number, height: number) => void;
}

export const EventSnapshot: FC<IEventSnapshotProps> = ({
  id,
  hasSnapshot,
  onSnapshotLoad,
}) => {
  const photoPreference = useAppSelector(selectEventsPhotoPreference);
  const showBoundingBoxes = useAppSelector(selectCamerasShowBoundingBoxes);
  const server = useAppSelector(selectServer);

  const isSnapshot = hasSnapshot && photoPreference === 'snapshot';
  const url = isSnapshot
    ? buildServerApiUrl(server, ['events', id, 'snapshot.jpg'], {
        bbox: showBoundingBoxes,
      })
    : buildServerApiUrl(server, ['events', id, 'thumbnail.jpg']);

  const onLoad = ({nativeEvent}: ImageLoadEvent) => {
    const {width, height} = nativeEvent.source;
    if (isSnapshot && width > 0 && height > 0) {
      onSnapshotLoad?.(width, height);
    }
  };

  return (
    <ZoomableImage
      source={{uri: url, headers: authorizationHeader(server)}}
      style={styles.image}
      fadeDuration={0}
      resizeMode="cover"
      resizeMethod="scale"
      onLoad={onLoad}
    />
  );
};
