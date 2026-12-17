import {parseAddress, portForProtocol} from './serverAddress';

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
