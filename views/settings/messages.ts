import {MessageDescriptor} from 'react-intl';
import {makeMessages} from '../../helpers/locale';

export const messages = makeMessages('settings', {
  'topBar.title': 'Settings',
  'error.required': 'This field is required.',
  'error.min': 'Minimum value is {min}.',
  'action.save': 'Save',
  'action.cancel': 'Cancel',
  'action.add': 'Add',
  'server.header': 'Server',
  'server.address.header': 'Address',
  'server.protocol.label': 'Protocol',
  'server.host.label': 'Host',
  'server.port.label': 'Port',
  'server.path.label': 'Path',
  'server.auth.label': 'Type of authorization',
  'server.auth.option.none': 'None',
  'server.auth.option.sso': 'Login page (SSO)',
  'server.auth.sso.tip':
    'For a proxy in front of Frigate with its own login page. The page opens when a login is needed.',
  'server.insecure':
    'The login is not encrypted with http on a public address. Use https.',
  'server.logOut': 'Log out',
  'server.loggedOut': 'Logged out',
  'server.username.label': 'Username',
  'server.password.label': 'Password',
  'server.rtsp.header': 'Live stream',
  'server.rtsp.enabled.label': 'RTSP camera preview',
  'server.rtsp.enabled.tip':
    'Video with sound in the camera preview. The camera needs a go2rtc stream in Frigate, and the port must be reachable from your phone.',
  'server.rtsp.port.label': 'RTSP port',
  'server.rtsp.username.label': 'RTSP username (optional)',
  'server.rtsp.password.label': 'RTSP password (optional)',
  'server.allowSelfSigned.label': 'Allow self-signed certificate',
  'server.allowSelfSigned.tip':
    'Turns off certificate verification for this server. Use it only on a network you trust.',
  'server.clientCert.label': 'Client certificate (mTLS)',
  'server.clientCert.choose': 'Choose certificate',
  'server.clientCert.remove': 'Remove',
  'server.useCredentials.label': 'Use credentials',
  'server.remove.title': 'Remove the server?',
  'server.remove.confirm': 'Remove',
  'server.discard.title': 'Discard changes?',
  'server.discard.message': 'Your changes to the server are not saved.',
  'server.discard.keepEditing': 'Keep editing',
  'server.discard.discard': 'Discard',
  'server.local.header': 'Local network',
  'server.local.enabled.label': 'Use other settings at home',
  'server.local.enabled.tip':
    'On the Wi-Fi networks below the app connects with these settings. Everywhere else it uses the address above.',
  'server.local.ssids.label': 'Wi-Fi networks',
  'server.local.ssids.placeholder': 'Wi-Fi name',
  'server.local.addCurrent': 'Add current Wi-Fi',
  'server.local.ssidUnavailable':
    'The name of the Wi-Fi is not available. Allow location access and turn on location: Android requires both.',
  'server.rtsp.localOnly.label': 'Only on the local network',
  'server.useDemoServerButton': 'Use demo server',
  'locale.language.label': 'Language',
  'locale.dateFormat.label': 'Date format',
  'locale.timeFormat.label': 'Time format',
  'locale.auto': 'Automatic',
  'locale.datesDisplay.label': 'Dates display',
  'locale.datesDisplay.option.descriptive': 'Descriptive',
  'locale.datesDisplay.option.numeric': 'Numeric',
  'app.header': 'Application',
  'app.colorScheme.label': 'Color scheme',
  'app.colorScheme.option.auto': 'Auto',
  'app.colorScheme.option.light': 'Light',
  'app.colorScheme.option.dark': 'Dark',
  'cameras.header': 'Cameras',
  'cameras.imageRefreshFrequency.label': 'Image refresh frequency (seconds)',
  'cameras.liveView.label': 'Live view',
  'cameras.liveView.disclaimer':
    'Keep in mind that refresh frequency depends on your network latency',
  'cameras.showRecentEvents.label': 'Show recent events',
  'cameras.showBoundingBoxes.label': 'Show bounding boxes',
  'cameras.autoPip.label': 'Picture-in-picture when leaving the app',
  'cameras.autoPip.tip':
    'The live view or the recording goes on in a small window when you leave the app from the camera preview.',
  'cameras.numberOfColumns.label': 'Number of columns',
  'cameras.actionWhenPressed.label': 'Action on press',
  'cameras.actionWhenPressed.option.events': 'List of events',
  'cameras.actionWhenPressed.option.preview': 'Camera preview',
  'events.header': 'Events',
  'events.numberOfColumns.label': 'Number of columns',
  'events.photoPreference.label': 'Photo preference',
  'events.photoPreference.option.snapshot': 'Snapshot',
  'events.photoPreference.option.thumbnail': 'Thumbnail',
  'events.lockLandscapePlaybackOrientation.label':
    'Lock playback in landscape orientation',
  'toast.noServerData': 'You need to provide frigate nvr server data.',
});

export type MessageKey = typeof messages extends Record<
  infer R,
  MessageDescriptor
>
  ? R
  : never;
