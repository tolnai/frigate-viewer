import {dayOf, hourStart} from './history';

describe('recording hours', () => {
  it('converts a day and an hour to local time and back', () => {
    const start = hourStart('2026-03-05', '07');
    expect(new Date(start * 1000).getHours()).toBe(7);
    expect(dayOf(start)).toBe('2026-03-05');
    expect(dayOf(hourStart('2026-12-31', '23'))).toBe('2026-12-31');
  });
});
