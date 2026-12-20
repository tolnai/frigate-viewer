import {LiveAlerts} from '../../store/settings';

// The same kind of alert comes at most once in this time.
export const ALERT_REPEAT = 60000;

// Topics of the audio levels and states, not of detected sounds.
const audioInfo = ['dBFS', 'rms', 'all', 'state'];

export type ActivityAlert = {kind: 'motion'} | {kind: 'audio'; label: string};

/** Alert for a message of the Frigate websocket, if it is turned on for the camera. */
export const activityAlert = (
  camera: string,
  alerts: LiveAlerts,
  topic: string,
  payload: unknown,
): ActivityAlert | undefined => {
  if (payload !== 'ON') {
    return undefined;
  }
  if (alerts.motion && topic === `${camera}/motion`) {
    return {kind: 'motion'};
  }
  const prefix = `${camera}/audio/`;
  if (alerts.audio && topic.startsWith(prefix)) {
    const label = topic.slice(prefix.length);
    if (label && !label.includes('/') && !audioInfo.includes(label)) {
      return {kind: 'audio', label};
    }
  }
  return undefined;
};

/** Address of the websocket of Frigate on the server. */
export const websocketUrl = (serverUrl: string) =>
  `${serverUrl.replace(/^http/, 'ws')}ws`;
