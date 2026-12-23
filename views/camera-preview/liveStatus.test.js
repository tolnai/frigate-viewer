import {
  liveStatus,
  shouldAlarm,
  shouldGiveUp,
  shouldReconnect,
  wasSuspended,
} from './liveStatus';

describe('liveStatus', () => {
  it('is connecting until the first picture', () => {
    expect(liveStatus(2000, false)).toBe('connecting');
  });

  it('is live while pictures arrive', () => {
    expect(liveStatus(1000, true)).toBe('live');
    expect(liveStatus(4999, true)).toBe('live');
  });

  it('turns yellow after 5 and red after 10 seconds', () => {
    expect(liveStatus(5000, true)).toBe('slow');
    expect(liveStatus(9999, true)).toBe('slow');
    expect(liveStatus(10000, true)).toBe('stopped');
    expect(liveStatus(7000, false)).toBe('slow');
    expect(liveStatus(12000, false)).toBe('stopped');
  });
});

describe('liveStatus without a picture', () => {
  it('shows refreshed images after 30 seconds', () => {
    expect(liveStatus(29000, false)).toBe('stopped');
    expect(liveStatus(30000, false)).toBe('images');
    expect(liveStatus(60000, true)).toBe('stopped');
  });
});

describe('shouldReconnect', () => {
  it('reconnects every 15 seconds without a picture', () => {
    expect(shouldReconnect(14000, 14000)).toBe(false);
    expect(shouldReconnect(15000, 15000)).toBe(true);
    expect(shouldReconnect(20000, 5000)).toBe(false);
    expect(shouldReconnect(30000, 15000)).toBe(true);
  });
});

describe('shouldGiveUp', () => {
  it('gives up a stream that never showed a picture after 30 seconds', () => {
    expect(shouldGiveUp(29000, false)).toBe(false);
    expect(shouldGiveUp(30000, false)).toBe(true);
    expect(shouldGiveUp(60000, true)).toBe(false);
  });
});

describe('shouldAlarm', () => {
  it('alarms after 30 seconds, then every minute', () => {
    expect(shouldAlarm(29000, true, undefined)).toBe(false);
    expect(shouldAlarm(30000, true, undefined)).toBe(true);
    expect(shouldAlarm(50000, true, 20000)).toBe(false);
    expect(shouldAlarm(90000, true, 60000)).toBe(true);
  });

  it('does not alarm for a stream that never showed a picture', () => {
    expect(shouldAlarm(60000, false, undefined)).toBe(false);
  });
});

describe('wasSuspended', () => {
  it('notices when the checks stopped for a while', () => {
    expect(wasSuspended(1000)).toBe(false);
    expect(wasSuspended(4000)).toBe(false);
    expect(wasSuspended(60000)).toBe(true);
  });
});
