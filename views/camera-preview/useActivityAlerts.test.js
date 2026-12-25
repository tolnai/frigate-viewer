import React from 'react';
import {act, create} from 'react-test-renderer';
import {useActivityAlerts} from './useActivityAlerts';
import {showLiveAlarm} from '../../helpers/liveAlarm';

let mockAlerts;

jest.mock('../../store/store', () => ({
  useAppSelector: selector => selector(),
}));
jest.mock('../../store/settings', () => ({
  selectServer: () => ({host: 'server'}),
  selectAllLiveAlerts: () => mockAlerts,
}));
jest.mock('../../helpers/rest', () => ({
  authorizationHeader: () => ({}),
  buildServerUrl: () => 'http://server/',
}));
jest.mock('../../helpers/liveAlarm', () => ({showLiveAlarm: jest.fn()}));
jest.mock('../../helpers/pip', () => ({useAppVisible: () => true}));
jest.mock('../../helpers/locale', () => ({
  useDateLocale: () => require('date-fns/locale').enGB,
  makeMessages: (scope, messages) => messages,
}));
jest.mock('react-intl', () => ({
  useIntl: () => ({
    formatMessage: (message, values) =>
      `${message}${values ? ` ${JSON.stringify(values)}` : ''}`,
  }),
}));

let sockets;

class MockWebSocket {
  constructor(url) {
    this.url = url;
    sockets.push(this);
  }
  close() {
    this.closed = true;
  }
}

const Probe = ({cameras, enabled}) => {
  useActivityAlerts(cameras, enabled);
  return null;
};

const send = (socket, topic, payload) =>
  socket.onmessage({data: JSON.stringify({topic, payload})});

describe('useActivityAlerts', () => {
  beforeEach(() => {
    sockets = [];
    global.WebSocket = MockWebSocket;
    showLiveAlarm.mockClear();
    mockAlerts = {garden: {motion: true}, kids: {audio: true}};
  });

  it('serves several cameras with one connection', async () => {
    await act(async () => {
      create(<Probe cameras={['garden', 'kids', 'door']} />);
    });
    expect(sockets).toHaveLength(1);
    send(sockets[0], 'garden/motion', 'ON');
    send(sockets[0], 'kids/audio/speech', 'ON');
    send(sockets[0], 'kids/motion', 'ON');
    send(sockets[0], 'door/motion', 'ON');
    expect(showLiveAlarm.mock.calls.map(([tag]) => tag)).toEqual([
      'garden/motion',
      'kids/audio',
    ]);
  });

  it('does not connect without an alert turned on, or when not enabled', async () => {
    await act(async () => {
      create(<Probe cameras={['door']} />);
      create(<Probe cameras={['garden']} enabled={false} />);
    });
    expect(sockets).toHaveLength(0);
  });

  it('closes the connection when the screen is closed', async () => {
    let renderer;
    await act(async () => {
      renderer = create(<Probe cameras={['garden']} />);
    });
    await act(async () => renderer.unmount());
    expect(sockets[0].closed).toBe(true);
  });
});
