import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {format} from 'date-fns';
import {
  StatusBar,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {ModalTopBar, ModalTopBarIcon} from '../../components/ModalTopBar';
import {IPopupMenuItem, PopupMenu} from '../../components/PopupMenu';
import {Icon} from '../../components/icons/Icon';
import {useStyles} from '../../helpers/colors';
import {
  askNotificationPermission,
  hideLiveAlarm,
  showLiveAlarm,
} from '../../helpers/liveAlarm';
import {useDateLocale} from '../../helpers/locale';
import {
  enterPip,
  pipSupported,
  useAutoPip,
  usePipMode,
} from '../../helpers/pip';
import {pinCamerasShortcut} from '../../helpers/shortcuts';
import {
  selectAvailableAudioCameras,
  selectAvailableCameras,
} from '../../store/events';
import {
  LiveAlerts,
  selectAllLiveAlerts,
  selectCamerasAutoPip,
  selectMultiLiveCameras,
  selectMultiLiveSubStream,
  setLiveAlert,
  setMultiLiveCameras,
  setMultiLiveSubStream,
} from '../../store/settings';
import {useAppDispatch, useAppSelector} from '../../store/store';
import {LiveView} from '../camera-preview/LiveView';
import {messages as previewMessages} from '../camera-preview/messages';
import {useActivityAlerts} from '../camera-preview/useActivityAlerts';
import {useCamerasViews} from '../cameras-list/useCamerasViews';
import {CameraPicker, MIN_CAMERAS} from './CameraPicker';
import {messages} from './messages';
import {noMultiAlarm, stalledSince, updateMultiAlarm} from './multiAlarm';
import {tileColumns} from './tileLayout';

// One notification for the stopped pictures of all cameras.
const ALARM_TAG = 'multi-live';

interface MultiLiveProps {
  // From a shortcut. The cameras chosen last otherwise.
  cameras?: string[];
}

/** Live view of several cameras on one screen, with their sound together. */
export const MultiLive: NavigationFunctionComponent<MultiLiveProps> = ({
  componentId,
  cameras: shortcutCameras,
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
    grid: {
      flex: 1,
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignContent: 'flex-start',
      backgroundColor: 'black',
    },
    tile: {
      padding: 1,
    },
    tileBar: {
      position: 'absolute',
      left: 9,
      bottom: 9,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    name: {
      height: 40,
      paddingHorizontal: 10,
      borderRadius: 4,
      textAlignVertical: 'center',
      color: 'white',
      backgroundColor: '#000000a0',
    },
    button: {
      width: 40,
      height: 40,
      borderRadius: 4,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#000000a0',
    },
  }));
  const intl = useIntl();
  const dateLocale = useDateLocale();
  const dispatch = useAppDispatch();
  const allCameras = useAppSelector(selectAvailableCameras);
  const audioCameras = useAppSelector(selectAvailableAudioCameras);
  const savedCameras = useAppSelector(selectMultiLiveCameras);
  const subStream = useAppSelector(selectMultiLiveSubStream);
  const allAlerts = useAppSelector(selectAllLiveAlerts);
  const autoPip = useAppSelector(selectCamerasAutoPip);
  const {views} = useCamerasViews();
  const pip = usePipMode();
  const [chosen, setChosen] = useState(shortcutCameras ?? savedCameras);
  // Cameras removed from Frigate are left out once the cameras are known. They are not known
  // yet right after a start from a shortcut.
  const cameras =
    allCameras.length > 0
      ? chosen.filter(camera => allCameras.includes(camera))
      : chosen;
  const [picking, setPicking] = useState(chosen.length < MIN_CAMERAS);
  // A camera opened from here is on the top: its tile would play the stream a second time.
  const [covered, setCovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [size, setSize] = useState<{width: number; height: number}>();
  const alarm = useRef(noMultiAlarm);

  useAutoPip(autoPip);
  useActivityAlerts(cameras, !covered && !picking);

  useEffect(() => {
    if (allCameras.length > 0 && cameras.length < MIN_CAMERAS) {
      setPicking(true);
    }
  }, [allCameras.length, cameras.length]);

  const close = useCallback(
    () => Navigation.dismissModal(componentId),
    [componentId],
  );

  const choose = (selected: string[]) => {
    setChosen(selected);
    dispatch(setMultiLiveCameras(selected));
    setPicking(false);
  };

  const cancelPicking = useCallback(() => {
    if (cameras.length >= MIN_CAMERAS) {
      setPicking(false);
    } else {
      close();
    }
  }, [cameras.length, close]);

  const maximize = async (cameraName: string) => {
    setCovered(true);
    const previewId = await Navigation.showModal({
      component: {name: 'CameraPreview', passProps: {cameraName}},
    });
    const listener = Navigation.events().registerModalDismissedListener(
      event => {
        if (event.componentId === previewId) {
          listener.remove();
          setCovered(false);
        }
      },
    );
  };

  const onAlarm = (cameraName: string, on: boolean, lastPictureAt: number) => {
    const update = updateMultiAlarm(
      alarm.current,
      cameraName,
      on,
      lastPictureAt,
      Date.now(),
    );
    alarm.current = update.alarm;
    if (update.action === 'show') {
      showLiveAlarm(
        ALARM_TAG,
        'live_stopped',
        intl.formatMessage(previewMessages['alarm.channel']),
        intl.formatMessage(previewMessages['alarm.title'], {
          camera: cameras
            .filter(camera => update.alarm.shown.includes(camera))
            .join(', '),
        }),
        intl.formatMessage(previewMessages['alarm.text'], {
          time: format(stalledSince(update.alarm), 'pp', {locale: dateLocale}),
        }),
      );
    } else if (update.action === 'hide') {
      hideLiveAlarm(ALARM_TAG);
    }
  };

  const addShortcut = async () => {
    if (!(await pinCamerasShortcut(cameras))) {
      ToastAndroid.show(
        intl.formatMessage(previewMessages['error.shortcut']),
        ToastAndroid.LONG,
      );
    }
  };

  // A switch is on when it is on for all cameras it applies to.
  const alertSwitch = (
    kind: keyof LiveAlerts,
    targets: string[],
    icon: string,
    label: string,
  ): IPopupMenuItem[] => {
    if (targets.length === 0) {
      return [];
    }
    const checked = targets.every(camera => allAlerts[camera]?.[kind]);
    return [
      {
        icon,
        label,
        checked,
        onPress: () => {
          if (!checked) {
            askNotificationPermission();
          }
          targets.forEach(camera =>
            dispatch(setLiveAlert({camera, kind, on: !checked})),
          );
        },
      },
    ];
  };

  const menuItems: IPopupMenuItem[] = [
    {
      icon: 'list-checks',
      label: intl.formatMessage(messages.choose),
      onPress: () => setPicking(true),
    },
    {
      icon: 'house-plus',
      label: intl.formatMessage(previewMessages.addShortcut),
      onPress: addShortcut,
    },
    {
      icon: 'signal-low',
      label: intl.formatMessage(messages.subStream),
      checked: subStream,
      onPress: () => dispatch(setMultiLiveSubStream(!subStream)),
    },
    ...alertSwitch(
      'motion',
      cameras,
      'move',
      intl.formatMessage(previewMessages['alert.motionSwitch']),
    ),
    ...alertSwitch(
      'audio',
      cameras.filter(camera => audioCameras.includes(camera)),
      'ear',
      intl.formatMessage(previewMessages['alert.audioSwitch']),
    ),
  ];

  const columns = size
    ? tileColumns(cameras.length, size.width, size.height)
    : 1;
  const rows = Math.ceil(cameras.length / columns);
  const tileSize = {
    width: `${100 / columns}%`,
    height: `${100 / rows}%`,
  } as const;

  return (
    // Room for the status bar, but not in the picture-in-picture window. See CameraPreview.
    <View
      style={[
        styles.statusBar,
        {paddingTop: pip ? 0 : StatusBar.currentHeight ?? 0},
      ]}>
      <View style={styles.wrapper}>
        {!pip && (
          <ModalTopBar
            title={
              picking
                ? intl.formatMessage(messages.choose)
                : `${cameras.join(' + ')} · ${intl.formatMessage(
                    previewMessages.live,
                  )}`
            }
            onClose={close}>
            {!picking && pipSupported && (
              <ModalTopBarIcon
                icon="picture-in-picture-2"
                label={intl.formatMessage(previewMessages.pip)}
                onPress={enterPip}
              />
            )}
            {!picking && (
              <ModalTopBarIcon
                icon="ellipsis-vertical"
                label={intl.formatMessage(previewMessages.more)}
                active={menuOpen}
                onPress={() => setMenuOpen(!menuOpen)}
              />
            )}
          </ModalTopBar>
        )}
        {picking ? (
          <CameraPicker
            cameras={views[0]?.cameras ?? allCameras}
            selected={cameras}
            onDone={choose}
            onCancel={cancelPicking}
          />
        ) : (
          <View
            style={styles.grid}
            onLayout={({nativeEvent}) => setSize(nativeEvent.layout)}>
            {/* The number of columns needs the size: the videos start after the first layout. */}
            {size &&
              !covered &&
              cameras.map(cameraName => (
                <View key={cameraName} style={[styles.tile, tileSize]}>
                  <LiveView
                    cameraName={cameraName}
                    compact
                    subStream={subStream}
                    onAlarm={(on, lastPictureAt) =>
                      onAlarm(cameraName, on, lastPictureAt)
                    }
                  />
                  {!pip && (
                    <View style={styles.tileBar}>
                      <Text style={styles.name} numberOfLines={1}>
                        {cameraName}
                      </Text>
                      <TouchableOpacity
                        style={styles.button}
                        accessibilityLabel={intl.formatMessage(
                          messages.maximize,
                          {camera: cameraName},
                        )}
                        onPress={() => maximize(cameraName)}>
                        <Icon name="maximize-2" color="white" size={20} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))}
          </View>
        )}
        {menuOpen && !pip && !picking && (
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

MultiLive.options = {statusBar: {drawBehind: true}};
