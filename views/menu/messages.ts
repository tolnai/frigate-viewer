import {MessageDescriptor} from 'react-intl';
import {makeMessages} from '../../helpers/locale';

export const messages = makeMessages('menu', {
  'item.camerasList.label': 'Cameras',
  'item.cameraEvents.label': 'Events',
  'item.exports.label': 'Exports',
  'item.system.label': 'System',
  'item.about.label': 'About',
  'item.settings.label': 'Settings',
});

export type MessageKey = typeof messages extends Record<
  infer R,
  MessageDescriptor
>
  ? R
  : never;
