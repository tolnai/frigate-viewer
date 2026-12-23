// Times in milliseconds since the last picture of the live video.
export const SLOW_AFTER = 5000;
export const STOPPED_AFTER = 10000;
export const RECONNECT_EVERY = 15000;
// A stream that showed no picture for this long is reported as not available. Refreshed images
// are shown, and the stream is still tried again.
export const GIVE_UP_AFTER = 30000;
export const ALARM_AFTER = 30000;
export const ALARM_REPEAT = 60000;
// The check runs every second. A longer pause means that the app was stopped, for example while
// the screen was off, and its timers did not run.
export const SUSPENDED_AFTER = 5000;

export type LiveStatus = 'connecting' | 'live' | 'slow' | 'stopped' | 'images';

export const shouldGiveUp = (age: number, hadPicture: boolean) =>
  !hadPicture && age >= GIVE_UP_AFTER;

// `age` is the time since the last picture, or since opening when there was none yet.
export const liveStatus = (age: number, hadPicture: boolean): LiveStatus =>
  shouldGiveUp(age, hadPicture)
    ? 'images'
    : age >= STOPPED_AFTER
    ? 'stopped'
    : age >= SLOW_AFTER
    ? 'slow'
    : hadPicture
    ? 'live'
    : 'connecting';

export const wasSuspended = (sinceLastCheck: number) =>
  sinceLastCheck > SUSPENDED_AFTER;

export const shouldReconnect = (age: number, sinceAttempt: number) =>
  age >= RECONNECT_EVERY && sinceAttempt >= RECONNECT_EVERY;

// `sinceAlarm` is undefined when there was no alarm in this stop.
export const shouldAlarm = (
  age: number,
  hadPicture: boolean,
  sinceAlarm: number | undefined,
) =>
  hadPicture &&
  age >= ALARM_AFTER &&
  (sinceAlarm === undefined || sinceAlarm >= ALARM_REPEAT);
