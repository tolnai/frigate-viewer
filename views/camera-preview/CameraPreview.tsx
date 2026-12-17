import {IconOutline, OutlineGlyphMapType} from '@ant-design/icons-react-native';
import React, {useMemo, useState} from 'react';
import {useIntl} from 'react-intl';
import {Text, TouchableOpacity, View} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {useStyles, useTheme} from '../../helpers/colors';
import {buildVodUrl, canVlcConnect} from '../../helpers/rest';
import {selectAvailableCameras} from '../../store/events';
import {selectServer} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {VideoPlayer} from '../camera-event-clip/CameraEventClip';
import {HistoryPanel} from './HistoryPanel';
import {LiveView} from './LiveView';
import {messages} from './messages';

interface CameraPreviewProps {
  cameraName: string;
}

export const CameraPreview: NavigationFunctionComponent<CameraPreviewProps> = ({
  componentId,
  cameraName: initialCameraName,
}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      flex: 1,
      backgroundColor: theme.background,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.background,
    },
    button: {
      width: 48,
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonActive: {
      backgroundColor: theme.highlighted,
    },
    title: {
      flex: 1,
      color: theme.text,
      fontSize: 16,
    },
    content: {
      flex: 1,
      overflow: 'hidden',
    },
  }));
  const theme = useTheme();
  const intl = useIntl();
  const server = useAppSelector(selectServer);
  const cameras = useAppSelector(selectAvailableCameras);
  const [cameraName, setCameraName] = useState(initialCameraName);
  const [historyOpen, setHistoryOpen] = useState(false);
  // Start of the played recording. Live view when undefined.
  const [start, setStart] = useState<number>();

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

  const showEvents = async () => {
    await Navigation.dismissModal(componentId);
    Navigation.push('MainMenu', {
      component: {
        name: 'CameraEvents',
        passProps: {cameraNames: [cameraName]},
      },
    });
  };

  const button = (
    icon: OutlineGlyphMapType,
    label: string,
    onPress: () => void,
    active = false,
  ) => (
    <TouchableOpacity
      style={[styles.button, active && styles.buttonActive]}
      accessibilityLabel={label}
      onPress={onPress}>
      <IconOutline name={icon} color={theme.text} size={24} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.wrapper}>
      <View style={styles.topBar}>
        {button('close', intl.formatMessage(messages.close), () =>
          Navigation.dismissModal(componentId),
        )}
        <Text style={styles.title} numberOfLines={1}>
          {cameraName} ·{' '}
          {intl.formatMessage(messages[recordingUrl ? 'history' : 'live'])}
        </Text>
        {canVlcConnect(server) &&
          button(
            'history',
            intl.formatMessage(messages.history),
            () => setHistoryOpen(!historyOpen),
            historyOpen,
          )}
        {button(
          'unordered-list',
          intl.formatMessage(messages.events),
          showEvents,
        )}
      </View>
      <View style={styles.content}>
        {recordingUrl ? (
          <VideoPlayer
            key={recordingUrl}
            streamUrl={recordingUrl}
            startTime={start!}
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
