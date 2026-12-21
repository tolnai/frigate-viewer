import {
  buildTimeline,
  timelineGaps,
  toPlayerTime,
  toWindowTime,
  withVideoLength,
} from './recordingTimeline';

// Window from 1000 to 1060: recordings 1000-1010, 1015-1025, 1040-1050.
const recordings = [
  {start_time: 1015, end_time: 1025},
  {start_time: 1000, end_time: 1010},
  {start_time: 1040, end_time: 1050},
];
const timeline = buildTimeline(recordings, 1000, 1060);

describe('recording timeline', () => {
  it('puts the recordings one after the other', () => {
    expect(timeline.pieces).toEqual([
      {start: 0, end: 10, playerStart: 0},
      {start: 15, end: 25, playerStart: 10},
      {start: 40, end: 50, playerStart: 20},
    ]);
    expect(timeline.duration).toBe(60);
  });

  it('converts player time to window time', () => {
    expect(toWindowTime(timeline, 5)).toBe(5);
    expect(toWindowTime(timeline, 12)).toBe(17);
    expect(toWindowTime(timeline, 25)).toBe(45);
    expect(toWindowTime(timeline, 40)).toBe(50);
  });

  it('converts window time to player time', () => {
    expect(toPlayerTime(timeline, 17)).toBe(12);
    expect(toPlayerTime(timeline, 45)).toBe(25);
  });

  it('plays the next recording from a part without recording', () => {
    expect(toPlayerTime(timeline, 12)).toBe(10);
    expect(toPlayerTime(timeline, 30)).toBe(20);
    expect(toPlayerTime(timeline, 55)).toBe(30);
  });

  it('cuts the recordings at the edges of the window', () => {
    const cut = buildTimeline(recordings, 1005, 1045);
    expect(cut.pieces).toEqual([
      {start: 0, end: 5, playerStart: 0},
      {start: 10, end: 20, playerStart: 5},
      {start: 35, end: 40, playerStart: 15},
    ]);
  });

  it('counts the lead before the start of the window', () => {
    const led = withVideoLength(buildTimeline(recordings, 1005, 1045), 22);
    expect(led.lead).toBe(2);
    expect(toWindowTime(led, 1)).toBe(0);
    expect(toWindowTime(led, 9)).toBe(12);
    expect(toPlayerTime(led, 12)).toBe(9);
  });

  it('ignores a length that is not a lead', () => {
    expect(withVideoLength(timeline, 30).lead).toBe(0);
    expect(withVideoLength(timeline, 100).lead).toBe(0);
  });

  it('lists the parts without recording', () => {
    expect(timelineGaps(timeline, 1)).toEqual([
      {start: 10, end: 15},
      {start: 25, end: 40},
      {start: 50, end: 60},
    ]);
    expect(timelineGaps(timeline, 8)).toEqual([
      {start: 25, end: 40},
      {start: 50, end: 60},
    ]);
  });
});
