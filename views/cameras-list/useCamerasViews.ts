import {useMemo} from 'react';
import {
  selectAvailableCameras,
  selectAvailableGroups,
} from '../../store/events';
import {
  selectActiveCamerasView,
  selectCamerasNumColumns,
  selectCamerasViews,
} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {resolveViews} from './camerasViews';

export const useCamerasViews = () => {
  const cameras = useAppSelector(selectAvailableCameras);
  const groups = useAppSelector(selectAvailableGroups);
  const saved = useAppSelector(selectCamerasViews);
  const defaultNumColumns = useAppSelector(selectCamerasNumColumns);
  const activeId = useAppSelector(selectActiveCamerasView);

  const views = useMemo(
    () => resolveViews(cameras, groups, saved, defaultNumColumns),
    [cameras, groups, saved, defaultNumColumns],
  );

  return {
    views,
    activeView: views.find(({id}) => id === activeId) ?? views[0],
  };
};
