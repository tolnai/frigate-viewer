import {resolveServer} from './settings';

const remote = {
  protocol: 'https',
  host: 'cam.example.com',
  port: null,
  auth: 'basic',
  credentials: {username: 'me', password: 'secret'},
  allowSelfSigned: true,
  rtsp: {enabled: true, localOnly: true, port: 8554},
};
const local = {
  enabled: true,
  ssids: ['Home'],
  connection: {
    protocol: 'http',
    host: '10.0.0.5',
    port: 5000,
    auth: 'none',
    credentials: {username: '', password: ''},
    allowSelfSigned: false,
  },
};

describe('resolveServer', () => {
  it('uses the local connection on a listed Wi-Fi', () => {
    const server = resolveServer({...remote, local}, 'Home');
    expect(server).toMatchObject(local.connection);
    expect(server.rtsp.enabled).toBe(true);
  });

  it.each([['Cafe'], [null]])('uses the main connection on %s', ssid => {
    const server = resolveServer({...remote, local}, ssid);
    expect(server.host).toBe('cam.example.com');
    expect(server.rtsp.enabled).toBe(false);
  });

  it('ignores local settings that are turned off', () => {
    const server = {...remote, local: {...local, enabled: false}};
    expect(resolveServer(server, 'Home')).toBe(server);
  });
});
