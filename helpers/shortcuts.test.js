import {NativeModules} from 'react-native';
import {
  cameraFromUrl,
  camerasFromUrl,
  pinCameraShortcut,
  pinCamerasShortcut,
} from './shortcuts';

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

describe('shortcuts of several cameras', () => {
  it('opens the cameras that were pinned', () => {
    NativeModules.Shortcut = {pin: jest.fn()};
    pinCamerasShortcut(['front, door', 'kids/á']);
    const [url, label] = NativeModules.Shortcut.pin.mock.calls[0];
    expect(label).toBe('front, door + kids/á');
    expect(camerasFromUrl(url)).toEqual(['front, door', 'kids/á']);
    expect(cameraFromUrl(url)).toBeUndefined();
  });

  it('ignores the shortcut of one camera', () => {
    expect(camerasFromUrl('frigateviewerce://camera/a')).toBeUndefined();
  });
});
