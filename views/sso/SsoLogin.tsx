import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {View} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {WebView} from 'react-native-webview';
import {ModalTopBar} from '../../components/ModalTopBar';
import {buildServerApiUrl} from '../../helpers/rest';
import {isSsoLoginNeeded} from '../../helpers/sso';
import {selectServer} from '../../store/settings';
import {useAppSelector} from '../../store/store';
import {messages} from './messages';

interface ISsoLoginProps {
  onDone: (success: boolean) => void;
}

/** Login page of the proxy. Closes itself when Frigate can be reached. */
export const SsoLogin: NavigationFunctionComponent<ISsoLoginProps> = ({
  componentId,
  onDone,
}) => {
  const server = useAppSelector(selectServer);
  const intl = useIntl();
  const url = buildServerApiUrl(server, 'version');
  // The user must see which site asks for the password.
  const [host, setHost] = useState(server.host);
  const done = useRef(false);

  const finish = useCallback(
    (success: boolean) => {
      if (!done.current) {
        done.current = true;
        onDone(success);
      }
    },
    [onDone],
  );

  // Closed with the back button.
  useEffect(() => () => finish(false), [finish]);

  const checkSession = async () => {
    try {
      const response = await fetch(url);
      if (response.ok && !isSsoLoginNeeded(server, response)) {
        finish(true);
        Navigation.dismissModal(componentId);
      }
    } catch {
      // The page shows the connection error.
    }
  };

  return (
    <View style={{flex: 1}}>
      <ModalTopBar
        title={intl.formatMessage(messages.title, {host})}
        onClose={() => Navigation.dismissModal(componentId)}
      />
      <WebView
        source={{uri: url}}
        originWhitelist={['https://*', 'http://*']}
        allowFileAccess={false}
        setSupportMultipleWindows={false}
        onNavigationStateChange={({url: current}) =>
          setHost(current.match(/^https?:\/\/([^/?#]+)/i)?.[1] ?? '')
        }
        onLoadEnd={checkSession}
      />
    </View>
  );
};
