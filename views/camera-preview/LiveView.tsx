import React, {FC, useCallback, useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {StyleSheet, ToastAndroid, View} from 'react-native';
import {useAppDispatch, useAppSelector} from '../../store/store';
import {selectServer, setCameraStream} from '../../store/settings';
import {selectAvailableStreams} from '../../store/events';
import {LivePreview} from './LivePreview';
import {RtspPreview} from './RtspPreview';
import {buildRtspUrl} from './liveStreams';
import {messages} from './messages';
import {StatusBadge} from './StatusBadge';
import {keepScreenOn} from '../../helpers/liveAlarm';
import {useActivityAlerts} from './useActivityAlerts';

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    height: '100%',
  },
});

interface ILiveViewProps {
  cameraName: string;
}

// RTSP stream if it is turned on and available, refreshed images otherwise.
export const LiveView: FC<ILiveViewProps> = ({cameraName}) => {
  const server = useAppSelector(selectServer);
  const availableStreams = useAppSelector(selectAvailableStreams);
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const [failed, setFailed] = useState(false);

  useActivityAlerts(cameraName);

  // The screen stays on while the live view is open, also when the picture stops.
  useEffect(() => {
    keepScreenOn(true);
    return () => keepScreenOn(false);
  }, []);

  // Unknown until the Frigate config is loaded, for example after start from a shortcut.
  const streams = availableStreams[cameraName];
  const selectedStream = server.rtsp?.streams?.[cameraName];
  const stream =
    selectedStream && streams?.includes(selectedStream)
      ? selectedStream
      : streams?.[0];

  const nextStream = () => {
    const next = streams[(streams.indexOf(stream) + 1) % streams.length];
    dispatch(setCameraStream({camera: cameraName, stream: next}));
  };

  const onFail = useCallback(() => {
    setFailed(true);
    ToastAndroid.show(
      intl.formatMessage(messages['error.rtsp']),
      ToastAndroid.LONG,
    );
  }, [intl]);

  return server.rtsp?.enabled && stream && !failed ? (
    <RtspPreview
      cameraName={cameraName}
      url={buildRtspUrl(server, stream)}
      streamName={stream}
      onNextStream={streams.length > 1 ? nextStream : undefined}
      onFail={onFail}
    />
  ) : (
    <View style={styles.wrapper}>
      <LivePreview cameraName={cameraName} />
      <StatusBadge status="images" />
    </View>
  );
};
