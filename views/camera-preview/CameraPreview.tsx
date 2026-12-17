import React, {useCallback, useMemo, useState} from 'react';
import {useIntl} from 'react-intl';
import {ToastAndroid} from 'react-native';
import {NavigationFunctionComponent} from 'react-native-navigation';
import {useStyles} from '../../helpers/colors';
import {LivePreview} from './LivePreview';
import {View} from 'react-native-ui-lib';
import {useAppDispatch, useAppSelector} from '../../store/store';
import {selectServer, setCameraStream} from '../../store/settings';
import {selectAvailableStreams} from '../../store/events';
import {RtspPreview} from './RtspPreview';
import {buildRtspUrl} from './liveStreams';
import {messages} from './messages';

interface CameraPreviewProps {
  cameraName: string;
}

export const CameraPreview: NavigationFunctionComponent<CameraPreviewProps> = ({
  cameraName,
}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      backgroundColor: theme.background,
    },
  }));

  const server = useAppSelector(selectServer);
  const availableStreams = useAppSelector(selectAvailableStreams);
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const [failed, setFailed] = useState(false);

  const streams = useMemo(
    () => availableStreams[cameraName] ?? [cameraName],
    [availableStreams, cameraName],
  );
  const selectedStream = server.rtsp?.streams?.[cameraName];
  const stream =
    selectedStream && streams.includes(selectedStream)
      ? selectedStream
      : streams[0];

  const nextStream = useCallback(() => {
    const next = streams[(streams.indexOf(stream) + 1) % streams.length];
    dispatch(setCameraStream({camera: cameraName, stream: next}));
  }, [cameraName, dispatch, stream, streams]);

  const onFail = useCallback(() => {
    setFailed(true);
    ToastAndroid.show(
      intl.formatMessage(messages['error.rtsp']),
      ToastAndroid.LONG,
    );
  }, [intl]);

  if (server.rtsp?.enabled && !failed) {
    return (
      <RtspPreview
        url={buildRtspUrl(server, stream)}
        streamName={stream}
        onNextStream={streams.length > 1 ? nextStream : undefined}
        onFail={onFail}
      />
    );
  }

  return (
    <View style={styles.wrapper}>
      <LivePreview cameraName={cameraName} />
    </View>
  );
};
