import React, {FC, useCallback, useState} from 'react';
import {useIntl} from 'react-intl';
import {ToastAndroid} from 'react-native';
import {useAppDispatch, useAppSelector} from '../../store/store';
import {selectServer, setCameraStream} from '../../store/settings';
import {selectAvailableStreams} from '../../store/events';
import {LivePreview} from './LivePreview';
import {RtspPreview} from './RtspPreview';
import {buildRtspUrl} from './liveStreams';
import {messages} from './messages';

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
    <LivePreview cameraName={cameraName} />
  );
};
