import React from 'react';
import {Text} from 'react-native';
import {act, create} from 'react-test-renderer';
import {CameraEventClip} from './CameraEventClip';

let mockServer;

jest.mock('../../store/store', () => ({
  useAppSelector: () => mockServer,
}));
jest.mock('../../store/settings', () => ({selectServer: jest.fn()}));
jest.mock('../../helpers/colors', () => ({
  useStyles: callback =>
    callback({theme: {background: 'black', text: 'white'}}),
  useTheme: () => ({text: 'white'}),
}));
jest.mock('../../helpers/locale', () => ({
  useDateLocale: () => require('date-fns/locale').enGB,
  makeMessages: (scope, messages) => messages,
}));
jest.mock('react-intl', () => ({
  useIntl: () => ({formatMessage: message => String(message)}),
}));
jest.mock('../../helpers/pip', () => ({
  enterPip: jest.fn(),
  pipSupported: false,
  usePipMode: () => false,
}));
let mockRecordings = (after, before) => [{start_time: after, end_time: before}];
jest.mock('../../helpers/rest', () => ({
  useRest: () => ({
    get: (server, endpoint, {queryParams}) =>
      Promise.resolve(
        mockRecordings(Number(queryParams.after), Number(queryParams.before)),
      ),
  }),
  authorizationHeader: () => ({}),
  buildServerApiUrl: () => 'http://server/api',
  buildVodUrl: () => 'http://server/vod',
}));
jest.mock('../../components/icons/Icon', () => ({Icon: 'Icon'}));
jest.mock('react-native-gesture-handler', () => ({
  TouchableHighlight: 'TouchableHighlight',
}));
jest.mock('react-native-navigation', () => ({Navigation: {}}));
jest.mock('../../components/ModalTopBar', () => ({ModalTopBar: 'ModalTopBar'}));
jest.mock('../../components/ZoomableView', () => ({
  ZoomableView: ({children}) => children,
}));
jest.mock('./VideoHUD', () => ({VideoHUD: ({children}) => children}));
jest.mock('./ScrubPreview', () => ({ScrubPreview: 'ScrubPreview'}));
jest.mock('./ProgressBar', () => ({ProgressBar: 'ProgressBar'}));
jest.mock('@lunarr/vlc-player', () => {
  const ReactMock = require('react');
  return ReactMock.forwardRef((props, ref) => {
    ReactMock.useImperativeHandle(ref, () => ({seek: jest.fn()}));
    return ReactMock.createElement('VLCPlayer', props);
  });
});
jest.mock('react-native-blob-util', () => ({
  fs: {dirs: {CacheDir: '/cache'}},
  session: () => ({dispose: jest.fn()}),
  config: () => ({
    fetch: () => ({progress: () => Promise.resolve()}),
  }),
}));
jest.mock('react-native-share', () => ({open: jest.fn()}));

const startTime = new Date(2024, 0, 1, 23, 59, 50).getTime() / 1000;
const event = {
  id: 'event',
  camera: 'front',
  start_time: startTime,
  end_time: startTime + 30,
};

const timestamp = tree =>
  tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .find(children => typeof children === 'string');

describe('recorded video timestamps', () => {
  it.each([['streamed video', 'none', 300]])(
    'updates %s from its playback position',
    async (_, auth, initialPosition) => {
      mockServer = {auth};
      let tree;
      await act(async () => {
        tree = create(<CameraEventClip event={event} />);
      });

      await act(async () => {
        tree.root
          .findByType('VLCPlayer')
          .props.onProgress({currentTime: initialPosition, duration: 600});
      });
      expect(timestamp(tree)).toBe('01/01/2024 23:59:50');

      await act(async () => {
        tree.root
          .findByType('VLCPlayer')
          .props.onProgress({currentTime: initialPosition + 15, duration: 600});
      });
      expect(timestamp(tree)).toBe('02/01/2024 00:00:05');
    },
  );

  it('shows the time of the recordings when some are missing', async () => {
    mockServer = {auth: 'none'};
    // A minute is missing 100 seconds before the event.
    mockRecordings = (after, before) => [
      {start_time: after, end_time: after + 200},
      {start_time: after + 260, end_time: before},
    ];
    let tree;
    await act(async () => {
      tree = create(<CameraEventClip event={event} />);
    });
    await act(async () => {
      tree.root
        .findByType('VLCPlayer')
        .props.onProgress({currentTime: 0, duration: 570});
    });
    // The player starts at the event: 300 seconds of the window, 240 of the video.
    expect(timestamp(tree)).toBe('01/01/2024 23:59:50');

    await act(async () => {
      tree.root
        .findByType('VLCPlayer')
        .props.onProgress({currentTime: 255, duration: 570});
    });
    expect(timestamp(tree)).toBe('02/01/2024 00:00:05');
  });
});
