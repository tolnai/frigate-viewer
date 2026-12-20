import {Platform, ToastAndroid} from 'react-native';
import {forgetShownErrors, useRest} from './rest';

jest.mock('react-intl', () => ({
  useIntl: () => ({
    formatMessage: (message, values) =>
      message.defaultMessage.replace(/{(\w+)}/g, (_, key) =>
        String(values?.[key]),
      ),
  }),
}));

jest.mock('./locale', () => ({
  makeMessages: (scope, messages) =>
    Object.fromEntries(
      Object.entries(messages).map(([key, defaultMessage]) => [
        key,
        {id: `${scope}.${key}`, defaultMessage},
      ]),
    ),
}));

const server = {
  protocol: 'http',
  host: 'frigate',
  port: 5000,
  path: '',
  auth: 'none',
  credentials: {username: 'user', password: 'password'},
};

const response = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => JSON.parse(body),
  text: async () => body,
});

describe('REST requests', () => {
  let fetchMock;
  let toast;
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', 'android');
    fetchMock = jest.fn();
    global.fetch = fetchMock;
    toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => {});
    forgetShownErrors();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    global.fetch = originalFetch;
  });

  it('retries malformed JSON on GET with the same request', async () => {
    fetchMock
      .mockResolvedValueOnce(response('{'))
      .mockResolvedValueOnce(response('{"cameras":{}}'));
    const result = useRest().get(server, 'config', {
      queryParams: {test: 'value'},
    });

    await jest.advanceTimersByTimeAsync(300);

    await expect(result).resolves.toEqual({cameras: {}});
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]).toEqual(fetchMock.mock.calls[1]);
    expect(toast).not.toHaveBeenCalled();
  });

  it('reports and rejects when the retry also returns malformed JSON', async () => {
    fetchMock.mockResolvedValue(response('{'));
    const result = useRest().get(server, 'config');
    const rejection = result.catch(error => error);

    await jest.advanceTimersByTimeAsync(300);
    expect(await rejection).toBeInstanceOf(SyntaxError);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(toast).toHaveBeenCalledWith(
      'The server returned an invalid response. Please try refreshing.',
      ToastAndroid.LONG,
    );
  });

  it('does not repeat a write when its response is malformed', async () => {
    fetchMock.mockResolvedValue(response('{'));

    await expect(useRest().post(server, 'action')).rejects.toBeInstanceOf(
      SyntaxError,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledTimes(1);
  });

  it('does not retry or parse text responses as JSON', async () => {
    fetchMock.mockResolvedValue(response('not json'));

    await expect(useRest().get(server, 'logs', {json: false})).resolves.toBe(
      'not json',
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('handles authentication before retrying a malformed GET response', async () => {
    fetchMock
      .mockResolvedValueOnce(response('', 401))
      .mockResolvedValueOnce(response('{}'))
      .mockResolvedValueOnce(response('{'))
      .mockResolvedValueOnce(response('{"ok":true}'));
    const result = useRest().get({...server, auth: 'frigate'}, 'config');

    await jest.advanceTimersByTimeAsync(300);

    await expect(result).resolves.toEqual({ok: true});
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls[1][0]).toBe('http://frigate:5000/api/login');
    expect(toast).not.toHaveBeenCalled();
  });

  it('retries a failed login before reporting the error', async () => {
    fetchMock
      .mockResolvedValueOnce(response('', 401))
      .mockResolvedValueOnce(response('{'))
      .mockResolvedValueOnce(response('', 401))
      .mockResolvedValueOnce(response('{'));

    const result = useRest().get({...server, auth: 'frigate'}, 'config');
    const rejection = result.catch(error => error);
    await jest.advanceTimersByTimeAsync(300);
    expect(await rejection).toBeInstanceOf(SyntaxError);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(toast).toHaveBeenCalledTimes(1);
  });

  it('reports an unauthorized response after login without logging in again', async () => {
    fetchMock
      .mockResolvedValueOnce(response('', 401))
      .mockResolvedValueOnce(response('{}'))
      .mockResolvedValueOnce(response('', 401))
      .mockResolvedValueOnce(response('', 401));

    const result = useRest().get({...server, auth: 'frigate'}, 'config');
    const rejection = result.catch(error => error);
    await jest.advanceTimersByTimeAsync(300);
    expect(await rejection).toHaveProperty(
      'message',
      expect.stringContaining('Wrong credentials'),
    );
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(toast).toHaveBeenCalledTimes(1);
  });

  it('retries an HTTP error before returning the successful response', async () => {
    fetchMock
      .mockResolvedValueOnce(response('<html>', 503))
      .mockResolvedValueOnce(response('{"ok":true}'));
    const result = useRest().get(server, 'config');
    await jest.advanceTimersByTimeAsync(300);
    await expect(result).resolves.toEqual({ok: true});
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(toast).not.toHaveBeenCalled();
  });

  it('retries a network failure without notifying if the retry succeeds', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('Network failed'))
      .mockResolvedValueOnce(response('{"ok":true}'));
    const result = useRest().get(server, 'config');
    await jest.advanceTimersByTimeAsync(300);
    await expect(result).resolves.toEqual({ok: true});
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(toast).not.toHaveBeenCalled();
  });

  it('does not retry a write after a network failure', async () => {
    fetchMock.mockRejectedValue(new Error('Network failed'));
    await expect(useRest().post(server, 'action')).rejects.toThrow(
      'Network failed',
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledTimes(1);
  });

  it('reports the second network failure only after retrying', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('First failure'))
      .mockRejectedValueOnce(new Error('Second failure'));
    const result = useRest().get(server, 'config');
    const rejection = result.catch(error => error);
    expect(toast).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(300);
    expect(await rejection).toHaveProperty('message', 'Second failure');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(toast).toHaveBeenCalledTimes(1);
  });

  it('does not retry again if a different error occurs on the second attempt', async () => {
    fetchMock
      .mockResolvedValueOnce(response('{'))
      .mockRejectedValueOnce(new Error('Network failed'));
    const result = useRest().get(server, 'config');
    const rejection = result.catch(error => error);

    await jest.advanceTimersByTimeAsync(300);
    expect(await rejection).toHaveProperty('message', 'Network failed');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(toast).toHaveBeenCalledWith('Network failed', ToastAndroid.LONG);
  });

  it('retries failed text reads', async () => {
    fetchMock
      .mockResolvedValueOnce({
        ...response(''),
        text: () => Promise.reject(new Error('read failed')),
      })
      .mockResolvedValueOnce(response('logs'));
    const result = useRest().get(server, 'logs', {json: false});
    await jest.advanceTimersByTimeAsync(300);
    await expect(result).resolves.toBe('logs');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(toast).not.toHaveBeenCalled();
  });

  it('shows the same read error once until a request succeeds', async () => {
    fetchMock.mockRejectedValue(new Error('Network failed'));
    for (let i = 0; i < 3; i++) {
      const rejection = useRest()
        .get(server, 'config')
        .catch(error => error);
      await jest.advanceTimersByTimeAsync(300);
      await rejection;
    }
    expect(toast).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValueOnce(response('{}'));
    await useRest().get(server, 'config');
    fetchMock.mockRejectedValue(new Error('Network failed'));
    const rejection = useRest()
      .get(server, 'config')
      .catch(error => error);
    await jest.advanceTimersByTimeAsync(300);
    await rejection;
    expect(toast).toHaveBeenCalledTimes(2);
  });

  it('shows every error of a write', async () => {
    fetchMock.mockRejectedValue(new Error('Network failed'));
    await useRest()
      .post(server, 'events/1/retain')
      .catch(() => undefined);
    await useRest()
      .post(server, 'events/1/retain')
      .catch(() => undefined);
    expect(toast).toHaveBeenCalledTimes(2);
  });
});
