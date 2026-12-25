import {noMultiAlarm, stalledSince, updateMultiAlarm} from './multiAlarm';

const start = 1000000;

describe('updateMultiAlarm', () => {
  it('shows the first camera that stopped', () => {
    const {alarm, action} = updateMultiAlarm(
      noMultiAlarm,
      'garden',
      true,
      start,
      start + 30000,
    );
    expect(action).toBe('show');
    expect(alarm.shown).toEqual(['garden']);
  });

  it('shows again when another camera stops', () => {
    const first = updateMultiAlarm(
      noMultiAlarm,
      'a',
      true,
      start,
      start + 30000,
    );
    const second = updateMultiAlarm(
      first.alarm,
      'b',
      true,
      start,
      start + 31000,
    );
    expect(second.action).toBe('show');
    expect(second.alarm.shown).toEqual(['a', 'b']);
  });

  it('does not repeat a shown camera before the repeat time', () => {
    const first = updateMultiAlarm(
      noMultiAlarm,
      'a',
      true,
      start,
      start + 30000,
    );
    expect(
      updateMultiAlarm(first.alarm, 'a', true, start, start + 60000).action,
    ).toBeUndefined();
    expect(
      updateMultiAlarm(first.alarm, 'a', true, start, start + 90000).action,
    ).toBe('show');
  });

  it('hides when the last stopped camera plays again', () => {
    let state = updateMultiAlarm(noMultiAlarm, 'a', true, start, start + 30000);
    state = updateMultiAlarm(state.alarm, 'b', true, start, start + 31000);
    state = updateMultiAlarm(state.alarm, 'a', false, 0, start + 32000);
    expect(state.action).toBeUndefined();
    state = updateMultiAlarm(state.alarm, 'b', false, 0, start + 33000);
    expect(state.action).toBe('hide');
    expect(state.alarm).toEqual(noMultiAlarm);
  });

  it('ignores a camera that did not stop', () => {
    expect(
      updateMultiAlarm(noMultiAlarm, 'a', false, 0, start).action,
    ).toBeUndefined();
  });

  it('tells the oldest last picture', () => {
    const {alarm} = updateMultiAlarm(
      updateMultiAlarm(noMultiAlarm, 'a', true, start + 5, start + 30000).alarm,
      'b',
      true,
      start,
      start + 30000,
    );
    expect(stalledSince(alarm)).toBe(start);
  });
});
