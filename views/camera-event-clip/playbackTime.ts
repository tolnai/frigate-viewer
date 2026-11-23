import {format} from 'date-fns';

export const formatPlaybackTimestamp = (
  startTime: number,
  currentTime: number,
  locale: Locale,
) => {
  const date = new Date((startTime + currentTime) * 1000);
  return Number.isFinite(date.getTime())
    ? format(date, 'P pp', {locale})
    : undefined;
};
