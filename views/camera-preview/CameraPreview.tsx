import React, {useEffect, useMemo, useState} from 'react';
import {useIntl} from 'react-intl';
import {StatusBar, ToastAndroid, View} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {ModalTopBar, ModalTopBarIcon} from '../../components/ModalTopBar';
import {IPopupMenuItem, PopupMenu} from '../../components/PopupMenu';
import {askNotificationPermission} from '../../helpers/liveAlarm';
import {setAutoPip, usePipMode} from '../../helpers/pip';
import {useStyles} from '../../helpers/colors';
import {buildVodUrl} from '../../helpers/rest';
import {openEventsFromPreview} from '../../helpers/navigation';
import {pinCameraShortcut} from '../../helpers/shortcuts';
import {
  selectAvailableAudioCameras,
  selectAvailableCameras,
} from '../../store/events';
import {
  LiveAlerts,
  selectCamerasAutoPip,
  selectLiveAlerts,
  setLiveAlert,
} from '../../store/settings';
import {useAppDispatch, useAppSelector} from '../../store/store';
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
    statusBar: {
      flex: 1,
      backgroundColor: 'black',
    },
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
  const dispatch = useAppDispatch();
  const cameras = useAppSelector(selectAvailableCameras);
  const audioCameras = useAppSelector(selectAvailableAudioCameras);
  const [cameraName, setCameraName] = useState(initialCameraName);
  const alerts = useAppSelector(selectLiveAlerts(cameraName));
  const [menuOpen, setMenuOpen] = useState(false);
  const pip = usePipMode();
  const autoPip = useAppSelector(selectCamerasAutoPip);

  // Leaving the app while the camera is shown continues it in picture-in-picture.
  useEffect(() => {
    setAutoPip(autoPip);
    return () => setAutoPip(false);
  }, [autoPip]);
  const [historyOpen, setHistoryOpen] = useState(initialStart !== undefined);
  // Start of the played recording. Live view when undefined.
  const [start, setStart] = useState(initialStart);

  const recording = useMemo(() => {
    if (start === undefined) {
      return undefined;
    }
    const end = Math.min(start + 3600, Math.floor(Date.now() / 1000));
    return {url: buildVodUrl(cameraName, start, end), end};
  }, [cameraName, start]);
  const recordingUrl = recording?.url;

  const addShortcut = async () => {
    if (!(await pinCameraShortcut(cameraName))) {
      ToastAndroid.show(
        intl.formatMessage(messages['error.shortcut']),
        ToastAndroid.LONG,
      );
    }
  };

  const showEvents = () =>
    openEventsFromPreview(componentId, {cameraName, initialStart: start});

  const switchAlert = (kind: keyof LiveAlerts) => {
    const on = !alerts[kind];
    if (on) {
      askNotificationPermission();
    }
    dispatch(setLiveAlert({camera: cameraName, kind, on}));
  };

  const menuItems: IPopupMenuItem[] = [
    {
      icon: 'house-plus',
      label: intl.formatMessage(messages.addShortcut),
      onPress: addShortcut,
    },
    {
      icon: 'move',
      label: intl.formatMessage(messages['alert.motionSwitch']),
      checked: !!alerts.motion,
      onPress: () => switchAlert('motion'),
    },
    ...(audioCameras.includes(cameraName)
      ? [
          {
            icon: 'ear',
            label: intl.formatMessage(messages['alert.audioSwitch']),
            checked: !!alerts.audio,
            onPress: () => switchAlert('audio'),
          },
        ]
      : []),
  ];

  return (
    // Room for the status bar, but not in the picture-in-picture window. It is known before the
    // first layout: a later change of the size would make the video start again.
    <View
      style={[
        styles.statusBar,
        {paddingTop: pip ? 0 : StatusBar.currentHeight ?? 0},
      ]}>
      <View style={styles.wrapper}>
        {!pip && (
          <ModalTopBar
            title={`${cameraName} · ${intl.formatMessage(
              messages[recordingUrl ? 'history' : 'live'],
            )}`}
            onClose={() => Navigation.dismissModal(componentId)}>
            <ModalTopBarIcon
              icon="history"
              label={intl.formatMessage(messages.history)}
              active={historyOpen}
              onPress={() => setHistoryOpen(!historyOpen)}
            />
            <ModalTopBarIcon
              icon="video-library"
              label={intl.formatMessage(messages.events)}
              onPress={showEvents}
            />
            <ModalTopBarIcon
              icon="ellipsis-vertical"
              label={intl.formatMessage(messages.more)}
              active={menuOpen}
              onPress={() => setMenuOpen(!menuOpen)}
            />
          </ModalTopBar>
        )}
        <View style={styles.content}>
          {recordingUrl ? (
            <VideoPlayer
              key={recordingUrl}
              streamUrl={recordingUrl}
              startTime={start!}
              endTime={recording!.end}
              cameraName={cameraName}
            />
          ) : (
            <LiveView key={cameraName} cameraName={cameraName} />
          )}
        </View>
        {historyOpen && !pip && (
          <HistoryPanel
            cameraName={cameraName}
            cameras={cameras}
            selected={start}
            onSelect={setStart}
            onSelectCamera={setCameraName}
          />
        )}
        {menuOpen && !pip && (
          <PopupMenu
            items={menuItems}
            top={48}
            onClose={() => setMenuOpen(false)}
          />
        )}
      </View>
    </View>
  );
};

// The room for the status bar is kept here, the navigation library can't remove it in
// picture-in-picture.
CameraPreview.options = {statusBar: {drawBehind: true}};
