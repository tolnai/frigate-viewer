import {useCallback} from 'react';
import {useRest} from '../../helpers/rest';
import {
  setAvailableAudioCameras,
  setAvailableCameras,
  setAvailableGroups,
  setAvailableLabels,
  setAvailableStreams,
  setAvailableZones,
} from '../../store/events';
import {selectServer} from '../../store/settings';
import {useAppDispatch, useAppSelector} from '../../store/store';
import {
  getCameraStreams,
  ILiveStreamsConfig,
} from '../camera-preview/liveStreams';

interface IConfigResponse extends ILiveStreamsConfig {
  cameras: Record<
    string,
    ILiveStreamsConfig['cameras'][string] & {
      zones: Record<string, unknown>;
      ui?: {order?: number};
      audio?: {enabled?: boolean};
    }
  >;
  camera_groups?: Record<
    string,
    {cameras: string[]; icon?: string; order: number}
  >;
  objects: {
    track: string[];
  };
}

/** Reads the cameras, their streams and other lists from the Frigate config into the store. */
export const useLoadConfig = () => {
  const {get} = useRest();
  const dispatch = useAppDispatch();
  const server = useAppSelector(selectServer);

  return useCallback(
    () =>
      get<IConfigResponse>(server, 'config').then(config => {
        const order = (camera: string) => config.cameras[camera].ui?.order ?? 0;
        const availableCameras = Object.keys(config.cameras).sort(
          (a, b) => order(a) - order(b),
        );
        const availableGroups = Object.entries(config.camera_groups ?? {})
          .sort(([, a], [, b]) => a.order - b.order)
          .map(([name, group]) => ({
            name,
            icon: group.icon,
            cameras: group.cameras,
          }));
        const availableZones = availableCameras.reduce(
          (zones, cameraName) => [
            ...zones,
            ...Object.keys(config.cameras[cameraName].zones).filter(
              zoneName => !zones.includes(zoneName),
            ),
          ],
          [] as string[],
        );
        dispatch(setAvailableCameras(availableCameras));
        dispatch(setAvailableGroups(availableGroups));
        dispatch(setAvailableLabels(config.objects.track));
        dispatch(setAvailableZones(availableZones));
        dispatch(setAvailableStreams(getCameraStreams(config)));
        dispatch(
          setAvailableAudioCameras(
            availableCameras.filter(
              camera => config.cameras[camera].audio?.enabled,
            ),
          ),
        );
      }),
    // `get` is a new function on every render, the server decides what it does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [server, dispatch],
  );
};
