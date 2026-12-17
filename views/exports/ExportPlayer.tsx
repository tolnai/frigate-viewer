import React from 'react';
import {View} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {ModalTopBar} from '../../components/ModalTopBar';
import {buildMediaUrl, canVlcConnect, withUserInfo} from '../../helpers/rest';
import {selectServer} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {VideoPlayer} from '../camera-event-clip/CameraEventClip';
import type {IExport} from './Exports';

interface IExportPlayerProps {
  item: IExport;
}

export const ExportPlayer: NavigationFunctionComponent<IExportPlayerProps> = ({
  componentId,
  item,
}) => {
  const server = useAppSelector(selectServer);
  const url = buildMediaUrl(server, item.video_path);

  return (
    <View style={{flex: 1}}>
      <ModalTopBar
        title={item.name}
        onClose={() => Navigation.dismissModal(componentId)}
      />
      <View style={{flex: 1}}>
        <VideoPlayer
          clipUrl={url}
          fileName={`${item.id}.mp4`}
          streamUrl={
            canVlcConnect(server) ? withUserInfo(server, url) : undefined
          }
        />
      </View>
    </View>
  );
};
