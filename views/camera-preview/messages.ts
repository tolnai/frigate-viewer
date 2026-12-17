import {makeMessages} from '../../helpers/locale';

export const messages = makeMessages('cameraPreview', {
  live: 'Live',
  history: 'History',
  events: 'List of events',
  days: 'Days',
  hours: 'Hours',
  cameras: 'Cameras',
  noRecordings: 'No recordings',
  addShortcut: 'Add to home screen',
  'error.shortcut': 'Your home screen does not support adding shortcuts.',
  'error.rtsp':
    'The RTSP stream is not available. Showing refreshed images instead.',
});
