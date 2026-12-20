import {activityAlert, websocketUrl} from './activityAlerts';

const both = {motion: true, audio: true};

describe('activityAlert', () => {
  it('alerts when motion starts on the camera', () => {
    expect(activityAlert('door', both, 'door/motion', 'ON')).toEqual({
      kind: 'motion',
    });
    expect(activityAlert('door', both, 'door/motion', 'OFF')).toBeUndefined();
    expect(activityAlert('door', both, 'yard/motion', 'ON')).toBeUndefined();
  });

  it('alerts for a detected sound with its label', () => {
    expect(activityAlert('baby', both, 'baby/audio/speech', 'ON')).toEqual({
      kind: 'audio',
      label: 'speech',
    });
  });

  it('ignores audio levels and states', () => {
    expect(activityAlert('baby', both, 'baby/audio/dBFS', -40)).toBeUndefined();
    expect(activityAlert('baby', both, 'baby/audio/all', 'ON')).toBeUndefined();
    expect(
      activityAlert('baby', both, 'baby/audio/state', 'ON'),
    ).toBeUndefined();
  });

  it('alerts only for the kinds that are turned on', () => {
    expect(
      activityAlert('door', {audio: true}, 'door/motion', 'ON'),
    ).toBeUndefined();
    expect(
      activityAlert('baby', {motion: true}, 'baby/audio/speech', 'ON'),
    ).toBeUndefined();
  });
});

describe('websocketUrl', () => {
  it('uses the websocket protocol of the server', () => {
    expect(websocketUrl('http://frigate:5000/')).toBe('ws://frigate:5000/ws');
    expect(websocketUrl('https://example.com/frigate/')).toBe(
      'wss://example.com/frigate/ws',
    );
  });
});
