import {makeMessages} from '../../helpers/locale';

export const messages = makeMessages('cameraPreview', {
  close: 'Close',
  live: 'Live',
  history: 'History',
  events: 'List of events',
  days: 'Days',
  hours: 'Hours',
  cameras: 'Cameras',
  noRecordings: 'No recordings',
  'error.rtsp':
    'The RTSP stream is not available. Showing refreshed images instead.',
});
