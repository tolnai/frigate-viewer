import {Server} from '../../store/settings';

export interface ILiveStreamsConfig {
  cameras: Record<
    string,
    {
      live?: {
        // Frigate 0.16+: friendly name -> go2rtc stream name
        streams?: Record<string, string>;
        // Frigate < 0.16
        stream_name?: string;
      };
    }
  >;
  go2rtc?: {streams?: Record<string, unknown>};
}

/**
 * go2rtc streams of each camera: the ones configured for live view first, then those that
 * only follow the usual naming (for example `garden_sub` for the camera `garden`).
 */
export const getCameraStreams = ({
  cameras,
  go2rtc,
}: ILiveStreamsConfig): Record<string, string[]> =>
  Object.fromEntries(
    Object.entries(cameras).map(([camera, {live}]) => {
      const configured = Object.values(live?.streams ?? {});
      const related = Object.keys(go2rtc?.streams ?? {}).filter(
        stream => stream.startsWith(`${camera}_`) && !(stream in cameras),
      );
      return [
        camera,
        [
          ...new Set([
            ...(configured.length > 0
              ? configured
              : [live?.stream_name || camera]),
            ...related,
          ]),
        ],
      ];
    }),
  );

/** The smaller stream of the camera, for example `garden_sub`, if there is one. */
export const findSubStream = (streams: string[]) =>
  streams.slice(1).find(stream => /sub|low/i.test(stream));

export const defaultRtspPort = 8554;

export const buildRtspUrl = (server: Server, stream: string) => {
  const {username, password} = server.rtsp?.credentials ?? {};
  const userInfo = username
    ? `${encodeURIComponent(username)}:${encodeURIComponent(password ?? '')}@`
    : '';
  const port = server.rtsp?.port || defaultRtspPort;
  return `rtsp://${userInfo}${server.host}:${port}/${encodeURIComponent(
    stream,
  )}`;
};
