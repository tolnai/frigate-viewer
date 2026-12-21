import {useEffect, useRef} from 'react';
import {useIntl} from 'react-intl';
import {format} from 'date-fns';
import {showLiveAlarm} from '../../helpers/liveAlarm';
import {useAppVisible} from '../../helpers/pip';
import {useDateLocale} from '../../helpers/locale';
import {authorizationHeader, buildServerUrl} from '../../helpers/rest';
import {selectLiveAlerts, selectServer} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {ALERT_REPEAT, activityAlert, websocketUrl} from './activityAlerts';
import {messages} from './messages';

// Wait before connecting again after the connection was lost.
const RECONNECT_DELAY = 10000;

/**
 * Notifications for motion and detected sounds of the camera, from the websocket of Frigate,
 * while the live view is open and the app is on the screen or in picture-in-picture.
 */
export const useActivityAlerts = (cameraName: string) => {
  const intl = useIntl();
  const dateLocale = useDateLocale();
  const server = useAppSelector(selectServer);
  const alerts = useAppSelector(selectLiveAlerts(cameraName));
  const lastAlerts = useRef<Record<string, number>>({});
  const visible = useAppVisible();

  useEffect(() => {
    const serverUrl = buildServerUrl(server);
    // Closed in the background, like the video. Open in picture-in-picture.
    if (!visible || !serverUrl || (!alerts.motion && !alerts.audio)) {
      return;
    }
    let socket: WebSocket | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const notify = (tag: string, title: string) => {
      const time = Date.now();
      if (time - (lastAlerts.current[tag] ?? 0) < ALERT_REPEAT) {
        return;
      }
      lastAlerts.current[tag] = time;
      showLiveAlarm(
        `${cameraName}/${tag}`,
        'live_activity',
        intl.formatMessage(messages['alert.channel']),
        title,
        intl.formatMessage(messages['alert.text'], {
          time: format(time, 'pp', {locale: dateLocale}),
        }),
      );
    };

    const connect = () => {
      if (stopped) {
        return;
      }
      socket = new WebSocket(websocketUrl(serverUrl), undefined, {
        headers: authorizationHeader(server),
      });
      socket.onmessage = ({data}) => {
        let message: {topic?: string; payload?: unknown};
        try {
          message = JSON.parse(data);
        } catch {
          return;
        }
        if (typeof message.topic !== 'string') {
          return;
        }
        const alert = activityAlert(
          cameraName,
          alerts,
          message.topic,
          message.payload,
        );
        if (alert?.kind === 'motion') {
          notify(
            'motion',
            intl.formatMessage(messages['alert.motion'], {camera: cameraName}),
          );
        } else if (alert?.kind === 'audio') {
          notify(
            'audio',
            intl.formatMessage(messages['alert.audio'], {
              camera: cameraName,
              label: alert.label,
            }),
          );
        }
      };
      socket.onclose = () => {
        socket = undefined;
        if (!stopped) {
          retry = setTimeout(connect, RECONNECT_DELAY);
        }
      };
    };

    connect();

    return () => {
      stopped = true;
      clearTimeout(retry);
      socket?.close();
    };
  }, [visible, server, cameraName, alerts, intl, dateLocale]);
};
