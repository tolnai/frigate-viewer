import React, {FC, useEffect, useRef, useState} from 'react';
import type {PropsWithChildren} from 'react';
import {Image, ImageStyle, View} from 'react-native';
import {useAppSelector} from '../../store/store';
import {
  selectCamerasRefreshFrequency,
  selectCamerasShowBoundingBoxes,
  selectServer,
} from '../../store/settings';
import {getLastImage, setLastImage} from '../../helpers/cameraImages';
import {authorizationHeader, buildServerApiUrl} from '../../helpers/rest';
import {ZoomableImage} from '../../components/ZoomableImage';
import {useStyles} from '../../helpers/colors';

type LivePreviewProps = PropsWithChildren<{
  cameraName: string;
  // False when a parent view zooms the image.
  zoomable?: boolean;
}>;

export const LivePreview: FC<LivePreviewProps> = ({
  cameraName,
  zoomable = true,
}) => {
  const styles = useStyles(() => ({
    image: {
      width: '100%',
      height: '100%',
    },
  }));

  const server = useAppSelector(selectServer);
  const [lastImageSrc, setLastImageSrc] = useState(
    getLastImage(server, cameraName),
  );
  const refreshFrequency = useAppSelector(selectCamerasRefreshFrequency);
  const showBoundingBoxes = useAppSelector(selectCamerasShowBoundingBoxes);
  const interval = useRef<ReturnType<typeof setTimeout>>(undefined);

  const getLastImageUrl = () =>
    buildServerApiUrl(server, [cameraName, 'latest.jpg'], {
      bbox: showBoundingBoxes,
      ts: new Date().toISOString(),
    });

  const updateLastImageUrl = async () => {
    const lastImageUrl = getLastImageUrl();
    Image.getSizeWithHeaders(lastImageUrl, authorizationHeader(server), () => {
      setLastImage(server, cameraName, lastImageUrl);
      setLastImageSrc(lastImageUrl);
    });
  };

  useEffect(() => {
    updateLastImageUrl();
    const removeRefreshing = () => {
      if (interval.current) {
        clearInterval(interval.current);
      }
    };
    removeRefreshing();
    interval.current = setInterval(async () => {
      updateLastImageUrl();
    }, refreshFrequency * 1000);
    return removeRefreshing;
  }, [
    cameraName,
    setLastImageSrc,
    server,
    refreshFrequency,
    showBoundingBoxes,
  ]);

  const ImageComponent = zoomable ? ZoomableImage : Image;

  return (
    <View>
      {lastImageSrc && (
        <ImageComponent
          source={{
            uri: lastImageSrc,
            headers: authorizationHeader(server),
          }}
          style={styles.image as ImageStyle}
          fadeDuration={0}
          resizeMode="contain"
          resizeMethod="scale"
          onLoad={updateLastImageUrl}
        />
      )}
    </View>
  );
};
