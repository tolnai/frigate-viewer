import {Navigation} from 'react-native-navigation';
import {isSsoLoginNeeded, isSsoStopped, requestSsoLogin, resetSso} from './sso';

jest.mock('react-native-navigation', () => ({
  Navigation: {showModal: jest.fn(() => Promise.resolve())},
}));

const server = {auth: 'sso', host: 'cam.example.com'};
const response = (status, url, type) => ({
  status,
  url,
  headers: {get: () => type},
});
const api = 'https://cam.example.com/api/events';

describe('isSsoLoginNeeded', () => {
  it.each([
    [false, response(200, api, 'application/json')],
    [true, response(401, api, 'application/json')],
    [true, response(200, api, 'text/html; charset=utf-8')],
    [true, response(200, 'https://login.example.com/', 'application/json')],
  ])('returns %s', (needed, answer) => {
    expect(isSsoLoginNeeded(server, answer)).toBe(needed);
  });

  it('ignores servers without SSO', () => {
    expect(
      isSsoLoginNeeded({...server, auth: 'none'}, response(401, api, '')),
    ).toBe(false);
  });
});

describe('requestSsoLogin', () => {
  it('opens one page for parallel requests and stops after cancel', async () => {
    resetSso();
    const logins = [requestSsoLogin(), requestSsoLogin()];
    expect(Navigation.showModal).toHaveBeenCalledTimes(1);
    Navigation.showModal.mock.calls[0][0].component.passProps.onDone(false);
    expect(await Promise.all(logins)).toEqual([false, false]);
    expect(isSsoStopped()).toBe(true);
    expect(await requestSsoLogin()).toBe(false);
    expect(Navigation.showModal).toHaveBeenCalledTimes(1);
  });
});
