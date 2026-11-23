import {enGB} from 'date-fns/locale';
import {formatPlaybackTimestamp} from './playbackTime';

describe('recording playback timestamps', () => {
  it('uses the playback position and crosses date boundaries', () => {
    const start = new Date(2024, 0, 1, 23, 59, 50).getTime() / 1000;

    expect(formatPlaybackTimestamp(start, 0, enGB)).toBe('01/01/2024 23:59:50');
    expect(formatPlaybackTimestamp(start, 15, enGB)).toBe(
      '02/01/2024 00:00:05',
    );
    expect(formatPlaybackTimestamp(start, 5, enGB)).toBe('01/01/2024 23:59:55');
  });

  it('does not display invalid player positions', () => {
    expect(formatPlaybackTimestamp(1700000000, NaN, enGB)).toBeUndefined();
  });
});
