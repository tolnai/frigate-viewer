import {ALARM_REPEAT} from '../camera-preview/liveStatus';

/** Cameras of the multi view whose picture stopped, shown in one notification. */
export interface IMultiAlarm {
  // Time of the last picture, by camera.
  stalled: Record<string, number>;
  // Cameras in the notification, and the time it was shown.
  shown: string[];
  shownAt?: number;
}

export const noMultiAlarm: IMultiAlarm = {stalled: {}, shown: []};

/**
 * Takes the alarm of a camera (see RtspPreview). The notification is shown again for a new
 * camera, or when the last one is older than the repeat time. A lost network stops all cameras:
 * then their alarms come together, but sound once.
 */
export const updateMultiAlarm = (
  alarm: IMultiAlarm,
  camera: string,
  on: boolean,
  lastPictureAt: number,
  now: number,
): {alarm: IMultiAlarm; action?: 'show' | 'hide'} => {
  if (on) {
    const stalled = {...alarm.stalled, [camera]: lastPictureAt};
    const due =
      !alarm.shown.includes(camera) ||
      alarm.shownAt === undefined ||
      now - alarm.shownAt >= ALARM_REPEAT;
    return due
      ? {
          alarm: {stalled, shown: Object.keys(stalled), shownAt: now},
          action: 'show',
        }
      : {alarm: {...alarm, stalled}};
  }
  if (!(camera in alarm.stalled)) {
    return {alarm};
  }
  const stalled = {...alarm.stalled};
  delete stalled[camera];
  if (Object.keys(stalled).length > 0) {
    return {alarm: {...alarm, stalled}};
  }
  return {
    alarm: noMultiAlarm,
    action: alarm.shownAt === undefined ? undefined : 'hide',
  };
};

/** Time of the oldest last picture of the stopped cameras. */
export const stalledSince = ({stalled}: IMultiAlarm) =>
  Math.min(...Object.values(stalled));
