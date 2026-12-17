import React, {useMemo, useState} from 'react';
import {useIntl} from 'react-intl';
import {ToastAndroid, View} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {ModalTopBar, ModalTopBarIcon} from '../../components/ModalTopBar';
import {useStyles} from '../../helpers/colors';
import {buildVodUrl, canVlcConnect} from '../../helpers/rest';
import {pinCameraShortcut} from '../../helpers/shortcuts';
import {selectAvailableCameras} from '../../store/events';
import {selectServer} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {VideoPlayer} from '../camera-event-clip/CameraEventClip';
import {HistoryPanel} from './HistoryPanel';
import {LiveView} from './LiveView';
import {messages} from './messages';

interface CameraPreviewProps {
  cameraName: string;
  // Start of the recording to play. Live view when undefined.
  initialStart?: number;
}

export const CameraPreview: NavigationFunctionComponent<CameraPreviewProps> = ({
  componentId,
  cameraName: initialCameraName,
  initialStart,
}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      flex: 1,
      backgroundColor: theme.background,
    },
    content: {
      flex: 1,
      overflow: 'hidden',
    },
  }));
  const intl = useIntl();
  const server = useAppSelector(selectServer);
  const cameras = useAppSelector(selectAvailableCameras);
  const [cameraName, setCameraName] = useState(initialCameraName);
  const [historyOpen, setHistoryOpen] = useState(initialStart !== undefined);
  // Start of the played recording. Live view when undefined.
  const [start, setStart] = useState(initialStart);

  const recordingUrl = useMemo(
    () =>
      start !== undefined
        ? buildVodUrl(
            server,
            cameraName,
            start,
            Math.min(start + 3600, Date.now() / 1000),
          )
        : undefined,
    [cameraName, server, start],
  );

  const addShortcut = async () => {
    if (!(await pinCameraShortcut(cameraName))) {
      ToastAndroid.show(
        intl.formatMessage(messages['error.shortcut']),
        ToastAndroid.LONG,
      );
    }
  };

  const showEvents = async () => {
    await Navigation.dismissModal(componentId);
    const eventsId = await Navigation.push('MainMenu', {
      component: {
        name: 'CameraEvents',
        passProps: {cameraNames: [cameraName]},
      },
    });
    // Back from the events returns to this preview.
    const subscription = Navigation.events().registerScreenPoppedListener(
      popped => {
        if (popped.componentId === eventsId) {
          subscription.remove();
          Navigation.showModal({
            component: {
              name: 'CameraPreview',
              passProps: {cameraName, initialStart: start},
            },
          });
        }
      },
    );
  };

  return (
    <View style={styles.wrapper}>
      <ModalTopBar
        title={`${cameraName} · ${intl.formatMessage(
          messages[recordingUrl ? 'history' : 'live'],
        )}`}
        onClose={() => Navigation.dismissModal(componentId)}>
        {canVlcConnect(server) && (
          <ModalTopBarIcon
            icon="history"
            label={intl.formatMessage(messages.history)}
            active={historyOpen}
            onPress={() => setHistoryOpen(!historyOpen)}
          />
        )}
        <ModalTopBarIcon
          icon="pushpin"
          label={intl.formatMessage(messages.addShortcut)}
          onPress={addShortcut}
        />
        <ModalTopBarIcon
          icon="unordered-list"
          label={intl.formatMessage(messages.events)}
          onPress={showEvents}
        />
      </ModalTopBar>
      <View style={styles.content}>
        {recordingUrl ? (
          <VideoPlayer
            key={recordingUrl}
            streamUrl={recordingUrl}
            startTime={start!}
            cameraName={cameraName}
          />
        ) : (
          <LiveView key={cameraName} cameraName={cameraName} />
        )}
      </View>
      {historyOpen && (
        <HistoryPanel
          cameraName={cameraName}
          cameras={cameras}
          selected={start}
          onSelect={setStart}
          onSelectCamera={setCameraName}
        />
      )}
    </View>
  );
};
