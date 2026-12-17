import {Formik, FormikProps} from 'formik';
import React, {useCallback, useEffect, useMemo, useRef} from 'react';
import {useIntl} from 'react-intl';
import {
  Alert,
  BackHandler,
  Keyboard,
  Pressable,
  Text,
  ToastAndroid,
} from 'react-native';
import {ScrollView} from 'react-native-gesture-handler';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {ActionBar, Switch, View} from 'react-native-ui-lib';
import * as yup from 'yup';
import {Input} from '../../components/forms/Input';
import {Label} from '../../components/forms/Label';
import {Section} from '../../components/forms/Section';
import {useStyles, useTheme} from '../../helpers/colors';
import {requestSsidPermission, updateSsid} from '../../helpers/network';
import {emptyServer, Server} from '../../store/settings';
import {defaultRtspPort} from '../camera-preview/liveStreams';
import {ConnectionFields, connectionSchema} from './ConnectionFields';
import {LocalNetworkFields} from './LocalNetworkFields';
import {messages} from './messages';
import {parseAddress} from './serverAddress';

interface ServerProps {
  server?: Server;
  onSubmit: (server: Server) => void;
}

export const ServerForm: NavigationFunctionComponent<ServerProps> = ({
  componentId,
  server,
  onSubmit,
}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      flex: 1,
      justifyContent: 'space-between',
    },
    scrollArea: {
      paddingVertical: 8,
      paddingHorizontal: 16,
      width: '100%',
      flexGrow: 1,
      backgroundColor: theme.background,
    },
    header: {
      color: theme.text,
      fontSize: 22,
      fontWeight: 'bold',
    },
    demoServerButton: {
      color: theme.link,
    },
    tip: {
      color: theme.text,
    },
  }));
  const theme = useTheme();

  const formRef = useRef<FormikProps<Server>>(null);
  const intl = useIntl();

  const validationSchema = useMemo(() => {
    const requiredError = intl.formatMessage(messages['error.required']);
    const schema = connectionSchema(requiredError);

    return yup.object().shape({
      ...schema,
      local: yup.lazy(local =>
        local?.enabled
          ? yup.object().shape({
              ssids: yup.array().min(1, requiredError),
              connection: yup.object().shape(schema),
            })
          : yup.mixed(),
      ),
    });
  }, [intl]);

  const close = useCallback(() => {
    Keyboard.dismiss();
    Navigation.dismissModal(componentId);
  }, [componentId]);

  // Asks for confirmation when there are changes.
  const cancel = useCallback(() => {
    if (!formRef.current?.dirty) {
      close();
      return;
    }
    Alert.alert(
      intl.formatMessage(messages['server.discard.title']),
      intl.formatMessage(messages['server.discard.message']),
      [
        {text: intl.formatMessage(messages['server.discard.keepEditing'])},
        {
          text: intl.formatMessage(messages['server.discard.discard']),
          style: 'destructive',
          onPress: close,
        },
      ],
    );
  }, [close, intl]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        cancel();
        return true;
      },
    );
    return () => subscription.remove();
  }, [cancel]);

  const save = async (values: Server) => {
    // The host field may still have a whole address, when it did not lose the focus.
    const modifiedServer = {...values, ...parseAddress(values.host)};
    // Without the permission the app can't recognize the local network.
    if (modifiedServer.local?.enabled) {
      if (await requestSsidPermission()) {
        await updateSsid();
      } else {
        ToastAndroid.show(
          intl.formatMessage(messages['server.local.ssidUnavailable']),
          ToastAndroid.LONG,
        );
      }
    }
    onSubmit(modifiedServer);
    close();
  };

  const fillDemoServer = () => {
    const form = formRef.current;
    form?.setValues({
      ...form.values,
      protocol: 'https',
      host: 'demo.frigate.video',
      port: null,
      auth: 'none',
      credentials: {username: '', password: ''},
    });
  };

  return (
    <Formik
      initialValues={server ?? emptyServer()}
      validationSchema={validationSchema}
      onSubmit={save}
      innerRef={formRef}>
      {form => (
        <View style={styles.wrapper}>
          <ScrollView
            contentContainerStyle={styles.scrollArea}
            keyboardShouldPersistTaps="handled">
            <Text style={styles.header}>
              {intl.formatMessage(messages['server.header'])}
            </Text>
            <Section
              header={intl.formatMessage(messages['server.address.header'])}>
              <ConnectionFields form={form} />
              <Pressable onPress={fillDemoServer}>
                <Text style={styles.demoServerButton}>
                  {intl.formatMessage(messages['server.useDemoServerButton'])}
                </Text>
              </Pressable>
            </Section>
            <Section
              header={intl.formatMessage(messages['server.local.header'])}>
              <LocalNetworkFields form={form} />
            </Section>
            <Section
              header={intl.formatMessage(messages['server.rtsp.header'])}>
              <Label
                text={intl.formatMessage(
                  messages['server.rtsp.enabled.label'],
                )}>
                <Switch
                  value={!!form.values.rtsp?.enabled}
                  onValueChange={value =>
                    form.setFieldValue('rtsp.enabled', value)
                  }
                />
                <Text style={styles.tip}>
                  {intl.formatMessage(messages['server.rtsp.enabled.tip'])}
                </Text>
              </Label>
              {form.values.rtsp?.enabled && (
                <>
                  {form.values.local?.enabled && (
                    <Label
                      text={intl.formatMessage(
                        messages['server.rtsp.localOnly.label'],
                      )}>
                      <Switch
                        value={!!form.values.rtsp.localOnly}
                        onValueChange={value =>
                          form.setFieldValue('rtsp.localOnly', value)
                        }
                      />
                    </Label>
                  )}
                  <Label
                    text={intl.formatMessage(
                      messages['server.rtsp.port.label'],
                    )}>
                    <Input
                      value={`${form.values.rtsp.port || ''}`}
                      onChangeText={value =>
                        form.setFieldValue(
                          'rtsp.port',
                          parseInt(value, 10) || null,
                        )
                      }
                      placeholder={`${defaultRtspPort}`}
                      keyboardType="numeric"
                    />
                  </Label>
                  <Label
                    text={intl.formatMessage(
                      messages['server.rtsp.username.label'],
                    )}>
                    <Input
                      value={form.values.rtsp.credentials?.username}
                      onChangeText={form.handleChange(
                        'rtsp.credentials.username',
                      )}
                      autoCapitalize="none"
                    />
                  </Label>
                  <Label
                    text={intl.formatMessage(
                      messages['server.rtsp.password.label'],
                    )}>
                    <Input
                      value={form.values.rtsp.credentials?.password}
                      onChangeText={form.handleChange(
                        'rtsp.credentials.password',
                      )}
                      secureTextEntry
                    />
                  </Label>
                </>
              )}
            </Section>
          </ScrollView>
          <ActionBar
            backgroundColor={theme.background}
            keepRelative
            actions={[
              {
                label: intl.formatMessage(messages['action.cancel']),
                color: theme.link,
                onPress: cancel,
              },
              {
                label: intl.formatMessage(messages['action.save']),
                color: theme.link,
                onPress: () => form.handleSubmit(),
              },
            ]}
          />
        </View>
      )}
    </Formik>
  );
};
