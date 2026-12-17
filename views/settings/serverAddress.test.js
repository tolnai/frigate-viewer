import {isPrivateHost, parseAddress, portForProtocol} from './serverAddress';

describe('parseAddress', () => {
  it('splits a full address', () => {
    expect(parseAddress(' http://10.0.0.5:5000/ ')).toEqual({
      protocol: 'http',
      host: '10.0.0.5',
      port: 5000,
      path: '',
    });
    expect(parseAddress('https://example.com/frigate/?a=1')).toEqual({
      protocol: 'https',
      host: 'example.com',
      port: null,
      path: 'frigate/',
    });
  });

  it('leaves a host name', () => {
    expect(parseAddress('frigate.local')).toBeUndefined();
  });
});

describe('portForProtocol', () => {
  it('follows the protocol only from a default port', () => {
    expect(portForProtocol('https', 5000)).toBe(8971);
    expect(portForProtocol('http', 8971)).toBe(5000);
    expect(portForProtocol('https', 443)).toBe(443);
    expect(portForProtocol('https', null)).toBeNull();
  });
});

describe('isPrivateHost', () => {
  it.each([
    'frigate',
    '10.1.2.3',
    '192.168.1.5',
    '172.20.0.2',
    '100.100.1.1',
    'nvr.local',
    'fd00::1',
  ])('accepts %s', host => expect(isPrivateHost(host)).toBe(true));

  it.each(['cam.example.com', '8.8.8.8', '172.40.0.1', '100.200.1.1'])(
    'rejects %s',
    host => expect(isPrivateHost(host)).toBe(false),
  );
});
