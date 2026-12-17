import {NativeModules} from 'react-native';
import {cameraFromUrl, pinCameraShortcut} from './shortcuts';

jest.mock('react-native-navigation', () => ({Navigation: {}}));

describe('camera shortcuts', () => {
  it('opens the camera that was pinned', () => {
    NativeModules.Shortcut = {pin: jest.fn()};
    pinCameraShortcut('front door/á');
    const [url, label] = NativeModules.Shortcut.pin.mock.calls[0];
    expect(label).toBe('front door/á');
    expect(cameraFromUrl(url)).toBe('front door/á');
  });

  it('ignores other links', () => {
    expect(cameraFromUrl(null)).toBeUndefined();
    expect(cameraFromUrl('https://example.com/camera/a')).toBeUndefined();
  });
});
