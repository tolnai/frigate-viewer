import {lucideName} from '../../components/icons/lucideName';
import {ICamerasView} from '../../store/settings';

export interface ICameraGroup {
  name: string;
  // Name in the Frigate config, for example LuWarehouse.
  icon?: string;
  cameras: string[];
}

export const allCamerasViewId = 'all';
export const groupViewId = (name: string) => `group:${name}`;
const customViewPrefix = 'custom:';
export const newCustomViewId = () => `${customViewPrefix}${Date.now()}`;
export const isCustomView = (id: string) => id.startsWith(customViewPrefix);

export interface IResolvedView {
  id: string;
  // Undefined for the view of all cameras.
  name?: string;
  icon: string;
  // All cameras that can be shown in the view, in order.
  cameras: string[];
  visible: string[];
  numColumns: number;
}

/**
 * Views of the camera list: all cameras, the camera groups of Frigate, then the views created
 * in the app. Cameras and groups always come from Frigate, `saved` has only the customization.
 */
export const resolveViews = (
  allCameras: string[],
  groups: ICameraGroup[],
  saved: ICamerasView[],
  defaultNumColumns: number,
): IResolvedView[] => {
  const resolve = (
    id: string,
    name: string | undefined,
    icon: string,
    members: string[],
  ): IResolvedView => {
    const view = saved.find(item => item.id === id);
    const order = (view?.order ?? []).filter(camera =>
      members.includes(camera),
    );
    const added = members.filter(camera => !order.includes(camera));
    // Cameras added to Frigate later appear in every view, except the ones created in the app.
    const hidden = [
      ...(view?.hidden ?? []),
      ...(isCustomView(id) ? added : []),
    ];
    const cameras = [...order, ...added];
    return {
      id,
      name,
      icon,
      cameras,
      visible: cameras.filter(camera => !hidden.includes(camera)),
      numColumns: view?.numColumns ?? defaultNumColumns,
    };
  };

  return [
    resolve(allCamerasViewId, undefined, 'home', allCameras),
    ...groups.map(({name, icon, cameras}) =>
      resolve(
        groupViewId(name),
        name.replace(/_/g, ' '),
        icon ? lucideName(icon) : 'layout-grid',
        cameras.filter(camera => allCameras.includes(camera)),
      ),
    ),
    ...saved
      .filter(({id}) => isCustomView(id))
      .map(({id, name}) => resolve(id, name, 'layout-grid', allCameras)),
  ];
};
