import {MessageDescriptor} from 'react-intl';
import {makeMessages} from './locale';

export const messages = makeMessages('api', {
  'frigateAuth.wrongCredentials':
    'Authorization error, check your credentials.',
  'error.unauthorized': 'Wrong credentials when tried to reach {url}',
  'error.sso': 'Login is needed. Pull down the list of cameras to log in.',
  'error.invalidResponse':
    'The server returned an invalid response. Please try refreshing.',
  'error.connection':
    "Can't connect to {url}. Check the protocol, the host and the port.",
  'error.http': 'The server returned an error (HTTP {status}).',
});

export type MessageKey = typeof messages extends Record<
  infer R,
  MessageDescriptor
>
  ? R
  : never;
