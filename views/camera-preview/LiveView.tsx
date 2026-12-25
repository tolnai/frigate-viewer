import React, {FC, useCallback, useEffect, useMemo} from 'react';
import {useIntl} from 'react-intl';
import {StyleSheet, ToastAndroid, View} from 'react-native';
import {useAppDispatch, useAppSelector} from '../../store/store';
import {selectServer, setCameraStream} from '../../store/settings';
import {selectAvailableStreams} from '../../store/events';
import {LivePreview} from './LivePreview';
import {RtspPreview} from './RtspPreview';
import {buildRtspUrl, findSubStream} from './liveStreams';
import {messages} from './messages';
import {StatusBadge} from './StatusBadge';
import {keepScreenOn} from '../../helpers/liveAlarm';
import {useActivityAlerts} from './useActivityAlerts';
import {useLoadConfig} from '../cameras-list/useLoadConfig';
import {isNetworkError} from '../../helpers/rest';

// Wait before reading the config again after it failed.
const CONFIG_RETRY_DELAY = 15000;

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    height: '100%',
  },
});

interface ILiveViewProps {
  cameraName: string;
  // One of several cameras on the screen. Their alerts are handled by the multi view.
  compact?: boolean;
  // Plays the smaller stream of the camera, if there is one.
  subStream?: boolean;
  // See RtspPreview.
  onAlarm?: (on: boolean, lastPictureAt: number) => void;
}

// RTSP stream if it is turned on and available, refreshed images otherwise.
export const LiveView: FC<ILiveViewProps> = ({
  cameraName,
  compact = false,
  subStream = false,
  onAlarm,
}) => {
  const server = useAppSelector(selectServer);
  const availableStreams = useAppSelector(selectAvailableStreams);
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const loadConfig = useLoadConfig();

  useActivityAlerts(
    useMemo(() => [cameraName], [cameraName]),
    !compact,
  );

  // The screen stays on while the live view is open, also when the picture stops.
  useEffect(() => {
    keepScreenOn(true);
    return () => keepScreenOn(false);
  }, []);

  // Unknown until the Frigate config is loaded, for example after start from a shortcut.
  const streams = availableStreams[cameraName];
  const selectedStream = server.rtsp?.streams?.[cameraName];
  const stream =
    (subStream && streams ? findSubStream(streams) : undefined) ??
    (selectedStream && streams?.includes(selectedStream)
      ? selectedStream
      : streams?.[0]);

  // The streams are read from the config. Without network it is read again until it works,
  // for example when the app started offline.
  const rtspEnabled = !!server.rtsp?.enabled;
  const configLoaded = streams !== undefined;
  useEffect(() => {
    if (!rtspEnabled || configLoaded) {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const load = () =>
      loadConfig().catch(error => {
        if (!stopped && isNetworkError(error)) {
          timer = setTimeout(load, CONFIG_RETRY_DELAY);
        }
      });
    load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [rtspEnabled, configLoaded, loadConfig]);

  const nextStream = () => {
    const next = streams[(streams.indexOf(stream) + 1) % streams.length];
    dispatch(setCameraStream({camera: cameraName, stream: next}));
  };

  const onFail = useCallback(() => {
    ToastAndroid.show(
      intl.formatMessage(messages['error.rtsp']),
      ToastAndroid.LONG,
    );
  }, [intl]);

  return rtspEnabled && stream ? (
    <RtspPreview
      cameraName={cameraName}
      url={buildRtspUrl(server, stream)}
      streamName={stream}
      onNextStream={streams.length > 1 ? nextStream : undefined}
      onFail={onFail}
      compact={compact}
      onAlarm={onAlarm}
    />
  ) : (
    <View style={styles.wrapper}>
      <LivePreview cameraName={cameraName} />
      <StatusBadge status="images" />
    </View>
  );
};
