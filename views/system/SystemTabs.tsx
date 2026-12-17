import React, {useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {View} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {Background} from '../../components/Background';
import {Segments} from '../../components/Segments';
import {Logs} from '../logs/Logs';
import {messages as logsMessages} from '../logs/messages';
import {menuButton, useMenu} from '../menu/menuHelpers';
import {Storage} from '../storage/Storage';
import {messages as storageMessages} from '../storage/messages';
import {messages} from './messages';
import {System} from './System';

const tabs = [
  {id: 'status', label: messages['tab.status'], Content: System},
  {id: 'storage', label: storageMessages['topBar.title'], Content: Storage},
  {id: 'logs', label: logsMessages['topBar.title'], Content: Logs},
];

/** Status, storage and logs of the Frigate server. */
export const SystemTabs: NavigationFunctionComponent = ({
  componentId,
  componentName,
}) => {
  const intl = useIntl();
  const [tabId, setTabId] = useState(tabs[0].id);
  const {Content} = tabs.find(({id}) => id === tabId)!;

  useMenu(componentId, 'system');

  useEffect(() => {
    Navigation.mergeOptions(componentId, {
      topBar: {
        title: {
          text: intl.formatMessage(messages['topBar.title']),
        },
        leftButtons: [menuButton],
      },
    });
  }, [componentId, intl]);

  return (
    <Background>
      <Segments
        minWidth={100}
        equalWidth
        segments={tabs.map(({id, label}) => ({
          key: id,
          label: intl.formatMessage(label),
          selected: id === tabId,
          color: '#3b78b5',
          onPress: () => setTabId(id),
        }))}
      />
      <View style={{flex: 1}}>
        <Content componentId={componentId} componentName={componentName} />
      </View>
    </Background>
  );
};
