import {Server} from '../store/settings';
import {buildServerUrl} from './rest';

// URL of the latest loaded image of each camera. The image itself is in the image cache.
const lastImages = new Map<string, string>();

const key = (server: Server, cameraName: string) =>
  `${buildServerUrl(server)}${cameraName}`;

export const getLastImage = (server: Server, cameraName: string) =>
  lastImages.get(key(server, cameraName));

export const setLastImage = (
  server: Server,
  cameraName: string,
  url: string,
) => {
  lastImages.set(key(server, cameraName), url);
};
