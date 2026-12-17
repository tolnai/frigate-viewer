import {FormikProps} from 'formik';
import React, {FC, useState} from 'react';
import {useIntl} from 'react-intl';
import {
  Pressable,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';
import {Switch} from 'react-native-ui-lib';
import {Input} from '../../components/forms/Input';
import {Label} from '../../components/forms/Label';
import {useStyles} from '../../helpers/colors';
import {requestSsidPermission, updateSsid} from '../../helpers/network';
import {Server, ServerConnection} from '../../store/settings';
import {ConnectionFields} from './ConnectionFields';
import {messages} from './messages';

interface ILocalNetworkFieldsProps {
  form: FormikProps<Server>;
}

/** Other connection settings to use on the listed Wi-Fi networks. */
export const LocalNetworkFields: FC<ILocalNetworkFieldsProps> = ({form}) => {
  const styles = useStyles(({theme}) => ({
    tip: {
      color: theme.text,
    },
    link: {
      color: theme.link,
      paddingVertical: 8,
    },
    ssids: {
      flexDirection: 'row',
      flexWrap: 'wrap',
    },
    ssid: {
      marginVertical: 4,
      marginRight: 8,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 16,
      backgroundColor: theme.highlighted,
    },
    ssidText: {
      color: theme.text,
    },
  }));
  const intl = useIntl();
  const [newSsid, setNewSsid] = useState('');
  const {values, setFieldValue} = form;
  const local = values.local;
  const ssids = local?.ssids ?? [];

  const toggle = (enabled: boolean) => {
    if (local) {
      setFieldValue('local.enabled', enabled);
      return;
    }
    const connection: ServerConnection = {
      protocol: 'http',
      host: '',
      port: 5000,
      path: '',
      auth: 'none',
      credentials: {username: '', password: ''},
    };
    setFieldValue('local', {enabled, ssids: [], connection});
  };

  const add = (ssid: string) => {
    if (ssid && !ssids.includes(ssid)) {
      setFieldValue('local.ssids', [...ssids, ssid]);
    }
  };

  const addTyped = () => {
    add(newSsid.trim());
    setNewSsid('');
  };

  const addCurrent = async () => {
    const ssid = (await requestSsidPermission()) ? await updateSsid() : null;
    if (ssid) {
      add(ssid);
    } else {
      ToastAndroid.show(
        intl.formatMessage(messages['server.local.ssidUnavailable']),
        ToastAndroid.LONG,
      );
    }
  };

  return (
    <>
      <Label text={intl.formatMessage(messages['server.local.enabled.label'])}>
        <Switch value={!!local?.enabled} onValueChange={toggle} />
        <Text style={styles.tip}>
          {intl.formatMessage(messages['server.local.enabled.tip'])}
        </Text>
      </Label>
      {local?.enabled && (
        <>
          <Label
            text={intl.formatMessage(messages['server.local.ssids.label'])}
            required
            touched={!!form.touched.local}
            error={(form.errors.local as {ssids?: string} | undefined)?.ssids}>
            <View style={styles.ssids}>
              {ssids.map(ssid => (
                <TouchableOpacity
                  key={ssid}
                  style={styles.ssid}
                  onPress={() =>
                    setFieldValue(
                      'local.ssids',
                      ssids.filter(item => item !== ssid),
                    )
                  }>
                  <Text style={styles.ssidText}>{ssid} ✕</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Input
              value={newSsid}
              placeholder={intl.formatMessage(
                messages['server.local.ssids.placeholder'],
              )}
              onChangeText={setNewSsid}
              onSubmitEditing={addTyped}
              onBlur={addTyped}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable onPress={addCurrent}>
              <Text style={styles.link}>
                {intl.formatMessage(messages['server.local.addCurrent'])}
              </Text>
            </Pressable>
          </Label>
          <ConnectionFields form={form} path="local.connection." />
        </>
      )}
    </>
  );
};
