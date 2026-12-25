import {buildRtspUrl, findSubStream, getCameraStreams} from './liveStreams';

describe('getCameraStreams', () => {
  it('lists configured streams first, then related go2rtc streams', () => {
    expect(
      getCameraStreams({
        cameras: {
          garden: {live: {streams: {Main: 'garden', Low: 'garden_low'}}},
          garden_back: {live: {streams: {garden_back: 'garden_back'}}},
        },
        go2rtc: {
          streams: {
            garden: [],
            garden_low: [],
            garden_sub: [],
            garden_back: [],
          },
        },
      }),
    ).toEqual({
      garden: ['garden', 'garden_low', 'garden_sub'],
      garden_back: ['garden_back'],
    });
  });

  it('supports Frigate older than 0.16 and cameras without live config', () => {
    expect(
      getCameraStreams({
        cameras: {front: {live: {stream_name: 'front_hd'}}, back: {}},
      }),
    ).toEqual({front: ['front_hd'], back: ['back']});
  });
});

describe('buildRtspUrl', () => {
  const server = {protocol: 'https', host: 'frigate', port: 8971};

  it('uses the default port without credentials', () => {
    expect(buildRtspUrl(server, 'front')).toBe('rtsp://frigate:8554/front');
  });

  it('escapes credentials', () => {
    expect(
      buildRtspUrl(
        {
          ...server,
          rtsp: {port: 554, credentials: {username: 'me', password: 'p@s/s'}},
        },
        'front',
      ),
    ).toBe('rtsp://me:p%40s%2Fs@frigate:554/front');
  });
});

describe('findSubStream', () => {
  it('finds the smaller stream after the main one', () => {
    expect(findSubStream(['garden', 'garden_sub'])).toBe('garden_sub');
    expect(findSubStream(['garden', 'garden_low'])).toBe('garden_low');
  });

  it('never picks the main stream', () => {
    expect(findSubStream(['sub_garden'])).toBeUndefined();
  });

  it('is undefined without a smaller stream', () => {
    expect(findSubStream(['garden', 'garden_hd'])).toBeUndefined();
  });
});
