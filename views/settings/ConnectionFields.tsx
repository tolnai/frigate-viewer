import {FormikProps, getIn} from 'formik';
import React, {FC} from 'react';
import {useIntl} from 'react-intl';
import {NativeModules, Pressable, Text} from 'react-native';
import * as yup from 'yup';
import {Dropdown} from '../../components/forms/Dropdown';
import {Input} from '../../components/forms/Input';
import {Label} from '../../components/forms/Label';
import {SwitchRow} from '../../components/forms/Row';
import {useStyles} from '../../helpers/colors';
import {Server, ServerConnection} from '../../store/settings';
import {messages} from './messages';
import {isPrivateHost, parseAddress, portForProtocol} from './serverAddress';

const hasCredentials = (auth: ServerConnection['auth']) =>
  auth === 'basic' || auth === 'frigate';

export const connectionSchema = (requiredError: string) => ({
  protocol: yup.string().required(requiredError),
  host: yup.string().required(requiredError),
  port: yup.number().nullable(),
  auth: yup.string(),
  credentials: yup.object().when('auth', {
    is: hasCredentials,
    then: () =>
      yup.object().shape({
        username: yup.string().required(requiredError),
        password: yup.string().required(requiredError),
      }),
  }),
});

interface IConnectionFieldsProps {
  form: FormikProps<Server>;
  // Path of the connection in the form: '' or 'local.connection.'
  path?: string;
}

/** Address, authorization and TLS settings of a connection to the Frigate server. */
export const ConnectionFields: FC<IConnectionFieldsProps> = ({
  form,
  path = '',
}) => {
  const styles = useStyles(({theme}) => ({
    link: {
      color: theme.link,
      paddingVertical: 8,
    },
    tip: {
      color: theme.text,
      fontSize: 12,
    },
    warning: {
      color: theme.error,
      fontSize: 12,
    },
  }));
  const intl = useIntl();

  const value = (name: string) => getIn(form.values, `${path}${name}`);
  const set = (name: string) => (newValue: unknown) =>
    form.setFieldValue(`${path}${name}`, newValue);
  const status = (name: string) => ({
    touched: getIn(form.touched, `${path}${name}`),
    error: getIn(form.errors, `${path}${name}`),
  });

  // The whole address can be pasted in the host field.
  const splitAddress = () => {
    const address = parseAddress(value('host') ?? '');
    if (address) {
      Object.entries(address).forEach(([name, part]) => set(name)(part));
    }
  };

  const chooseClientCertificate = async () => {
    const alias: string | null =
      await NativeModules.Tls.chooseClientCertificate();
    if (alias) {
      set('clientCertAlias')(alias);
    }
  };

  return (
    <>
      <Dropdown
        label={intl.formatMessage(messages['server.protocol.label'])}
        required
        value={value('protocol')}
        options={[{value: 'http'}, {value: 'https'}]}
        onValueChange={protocol => {
          set('port')(portForProtocol(protocol, value('port')));
          set('protocol')(protocol);
        }}
      />
      <Label
        text={intl.formatMessage(messages['server.host.label'])}
        required
        {...status('host')}>
        <Input
          value={value('host')}
          onChangeText={text => set('host')(text.trim())}
          onBlur={splitAddress}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
      </Label>
      <Label
        text={intl.formatMessage(messages['server.port.label'])}
        {...status('port')}>
        <Input
          value={`${value('port') || ''}`}
          onChangeText={text => set('port')(parseInt(text, 10) || null)}
          keyboardType="numeric"
        />
      </Label>
      <Label
        text={intl.formatMessage(messages['server.path.label'])}
        {...status('path')}>
        <Input
          value={value('path')}
          onChangeText={set('path')}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </Label>
      <Dropdown
        label={intl.formatMessage(messages['server.auth.label'])}
        value={value('auth')}
        options={[
          {
            value: 'none',
            label: intl.formatMessage(messages['server.auth.option.none']),
          },
          {value: 'basic', label: 'BasicAuth'},
          {value: 'frigate', label: 'Frigate auth'},
          {
            value: 'sso',
            label: intl.formatMessage(messages['server.auth.option.sso']),
          },
        ]}
        onValueChange={set('auth')}
      />
      {value('auth') === 'sso' && (
        <Text style={styles.tip}>
          {intl.formatMessage(messages['server.auth.sso.tip'])}
        </Text>
      )}
      {value('protocol') === 'http' &&
        value('auth') !== 'none' &&
        !isPrivateHost(value('host') ?? '') && (
          <Text style={styles.warning}>
            {intl.formatMessage(messages['server.insecure'])}
          </Text>
        )}
      {hasCredentials(value('auth')) && (
        <>
          <Label
            text={intl.formatMessage(messages['server.username.label'])}
            required
            {...status('credentials.username')}>
            <Input
              value={value('credentials.username')}
              onChangeText={set('credentials.username')}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Label>
          <Label
            text={intl.formatMessage(messages['server.password.label'])}
            required
            {...status('credentials.password')}>
            <Input
              value={value('credentials.password')}
              onChangeText={set('credentials.password')}
              secureTextEntry
            />
          </Label>
        </>
      )}
      {value('protocol') === 'https' && (
        <>
          <SwitchRow
            text={intl.formatMessage(messages['server.allowSelfSigned.label'])}
            tip={intl.formatMessage(messages['server.allowSelfSigned.tip'])}
            value={!!value('allowSelfSigned')}
            onValueChange={set('allowSelfSigned')}
          />
          <Label text={intl.formatMessage(messages['server.clientCert.label'])}>
            {value('clientCertAlias') && (
              <Text style={styles.tip}>{value('clientCertAlias')}</Text>
            )}
            <Pressable onPress={chooseClientCertificate}>
              <Text style={styles.link}>
                {intl.formatMessage(messages['server.clientCert.choose'])}
              </Text>
            </Pressable>
            {value('clientCertAlias') && (
              <Pressable onPress={() => set('clientCertAlias')(undefined)}>
                <Text style={styles.link}>
                  {intl.formatMessage(messages['server.clientCert.remove'])}
                </Text>
              </Pressable>
            )}
          </Label>
        </>
      )}
    </>
  );
};
