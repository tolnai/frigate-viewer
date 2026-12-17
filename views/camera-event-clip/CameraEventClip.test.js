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
}));
jest.mock('../../helpers/rest', () => ({
  authorizationHeader: () => ({}),
  buildServerApiUrl: () => 'http://server/api',
  buildVodUrl: () => 'http://server/vod',
  canVlcConnect: server => server.auth !== 'frigate',
}));
jest.mock('@ant-design/icons-react-native', () => ({
  IconOutline: 'IconOutline',
}));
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
jest.mock('rn-fetch-blob', () => ({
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
  it.each([
    ['streamed video', 'none', 300],
    ['downloaded clip', 'frigate', 0],
  ])(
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
});
