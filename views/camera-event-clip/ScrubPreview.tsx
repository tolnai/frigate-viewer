import React, {FC, useEffect, useRef, useState} from 'react';
import {Image, StyleSheet} from 'react-native';
import {authorizationHeader} from '../../helpers/rest';
import {selectServer} from '../../store/settings';
import {useAppSelector} from '../../store/store';

interface IScrubPreviewProps {
  url: string;
}

/**
 * Still image of the recording while the user drags the slider. Only one image is loaded at a
 * time. When it is ready, the latest position is loaded next, so the server is not flooded.
 */
export const ScrubPreview: FC<IScrubPreviewProps> = ({url}) => {
  const server = useAppSelector(selectServer);
  // The previous image stays below the new one to avoid flickering.
  const [images, setImages] = useState<string[]>([]);
  const latest = useRef(url);
  const loading = useRef(false);
  const mounted = useRef(true);

  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );

  useEffect(() => {
    const load = () => {
      const current = latest.current;
      loading.current = true;
      const onDone = (success: boolean) => {
        loading.current = false;
        if (!mounted.current) {
          return;
        }
        if (success) {
          setImages(shown => [...shown.slice(-1), current]);
        }
        if (latest.current !== current) {
          load();
        }
      };
      Image.getSizeWithHeaders(
        current,
        authorizationHeader(server),
        () => onDone(true),
        () => onDone(false),
      );
    };
    latest.current = url;
    if (!loading.current) {
      load();
    }
  }, [url, server]);

  return (
    <>
      {images.map(uri => (
        <Image
          key={uri}
          style={StyleSheet.absoluteFill}
          source={{uri, headers: authorizationHeader(server)}}
          resizeMode="contain"
          fadeDuration={0}
        />
      ))}
    </>
  );
};
