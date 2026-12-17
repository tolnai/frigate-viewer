import React, {useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {Alert, Linking, Pressable, Text} from 'react-native';
import {ScrollView} from 'react-native-gesture-handler';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {Button, Switch, View} from 'react-native-ui-lib';
import {Dropdown} from '../../components/forms/Dropdown';
import {Input} from '../../components/forms/Input';
import {Label} from '../../components/forms/Label';
import {Section} from '../../components/forms/Section';
import {useStyles, useTheme} from '../../helpers/colors';
import {openMenuView, openModal, openScreen} from '../../helpers/navigation';
import {
  ISettings,
  saveSettings,
  selectServers,
  selectSettings,
  Server,
} from '../../store/settings';
import {useAppDispatch, useAppSelector} from '../../store/store';
import {menuButton, useMenu} from '../menu/menuHelpers';
import {MessageKey, messages} from './messages';
import {ServerItem} from './ServerItem';

const issuesUrl = 'https://github.com/tolnai/frigate-viewer/issues';

/** All changes are saved immediately. */
export const Settings: NavigationFunctionComponent = ({componentId}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollArea: {
      paddingVertical: 8,
      paddingHorizontal: 16,
    },
    tip: {
      fontSize: 10,
      color: theme.text,
    },
    link: {
      paddingVertical: 10,
      color: theme.link,
      fontSize: 16,
    },
    addServerButton: {
      marginVertical: 8,
      alignSelf: 'flex-start',
    },
  }));
  const theme = useTheme();
  const settings = useAppSelector(selectSettings);
  const servers = useAppSelector(selectServers);
  const dispatch = useAppDispatch();
  const intl = useIntl();
  // Text of the input, the setting has only the last valid number.
  const [refreshFrequency, setRefreshFrequency] = useState(
    `${settings.cameras.refreshFrequency}`,
  );

  useMenu(componentId, 'settings');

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

  const update = <K extends 'locale' | 'app' | 'cameras' | 'events'>(
    section: K,
    changes: Partial<ISettings[K]>,
  ) =>
    dispatch(
      saveSettings({
        ...settings,
        [section]: {...settings[section], ...changes},
      }),
    );

  const changeRefreshFrequency = (text: string) => {
    setRefreshFrequency(text);
    const value = parseFloat(text.replace(',', '.'));
    if (value >= 1) {
      update('cameras', {refreshFrequency: value});
    }
  };

  const addServer = () =>
    openModal('ServerForm', {
      onSubmit: (server: Server) => {
        dispatch(saveSettings({...settings, servers: [server]}));
        openMenuView('CamerasList');
      },
    });

  const editServer = (server: Server, index: number) =>
    openModal('ServerForm', {
      server,
      onSubmit: (modified: Server) =>
        dispatch(
          saveSettings({
            ...settings,
            servers: servers.map((item, i) => (i === index ? modified : item)),
          }),
        ),
    });

  const removeServer = (index: number) =>
    Alert.alert(
      intl.formatMessage(messages['server.remove.title']),
      undefined,
      [
        {text: intl.formatMessage(messages['action.cancel'])},
        {
          text: intl.formatMessage(messages['server.remove.confirm']),
          style: 'destructive',
          onPress: () =>
            dispatch(
              saveSettings({
                ...settings,
                servers: servers.filter((_, i) => i !== index),
              }),
            ),
        },
      ],
    );

  const {locale, app, cameras, events} = settings;

  return (
    <View style={styles.wrapper}>
      <ScrollView
        contentContainerStyle={styles.scrollArea}
        keyboardShouldPersistTaps="handled">
        <Section header={intl.formatMessage(messages['server.header'])}>
          {servers.map((server, i) => (
            <ServerItem
              key={i}
              server={server}
              onPress={() => editServer(server, i)}
              onRemovePress={() => removeServer(i)}
            />
          ))}
          {servers.length === 0 && (
            <Button
              label={intl.formatMessage(messages['action.add'])}
              size={Button.sizes.xSmall}
              color={theme.link}
              outlineColor={theme.link}
              outline
              style={styles.addServerButton}
              onPress={addServer}
            />
          )}
        </Section>
        <Section header={intl.formatMessage(messages['cameras.header'])}>
          <Label
            text={intl.formatMessage(
              messages['cameras.imageRefreshFrequency.label'],
            )}
            touched
            error={
              parseFloat(refreshFrequency) >= 1
                ? undefined
                : intl.formatMessage(messages['error.min'], {min: 1})
            }>
            <Input
              value={refreshFrequency}
              onChangeText={changeRefreshFrequency}
              keyboardType="numeric"
            />
          </Label>
          <Label text={intl.formatMessage(messages['cameras.liveView.label'])}>
            <Switch
              value={cameras.liveView}
              onValueChange={liveView => update('cameras', {liveView})}
            />
            <Text style={styles.tip}>
              {intl.formatMessage(messages['cameras.liveView.disclaimer'])}
            </Text>
          </Label>
          <Label
            text={intl.formatMessage(
              messages['cameras.showBoundingBoxes.label'],
            )}>
            <Switch
              value={cameras.showBoundingBoxes}
              onValueChange={showBoundingBoxes =>
                update('cameras', {showBoundingBoxes})
              }
            />
          </Label>
          <Label
            text={intl.formatMessage(
              messages['cameras.numberOfColumns.label'],
            )}>
            <Dropdown
              value={cameras.numColumns}
              options={[{value: 1}, {value: 2}, {value: 3}]}
              onValueChange={numColumns => update('cameras', {numColumns})}
            />
          </Label>
          <Label
            text={intl.formatMessage(
              messages['cameras.actionWhenPressed.label'],
            )}>
            <Dropdown
              value={cameras.actionWhenPressed}
              options={(['events', 'preview'] as const).map(value => ({
                value,
                label: intl.formatMessage(
                  messages[`cameras.actionWhenPressed.option.${value}`],
                ),
              }))}
              onValueChange={actionWhenPressed =>
                update('cameras', {actionWhenPressed})
              }
            />
          </Label>
        </Section>
        <Section header={intl.formatMessage(messages['events.header'])}>
          <Label
            text={intl.formatMessage(messages['events.numberOfColumns.label'])}>
            <Dropdown
              value={events.numColumns}
              options={[{value: 1}, {value: 2}, {value: 3}]}
              onValueChange={numColumns => update('events', {numColumns})}
            />
          </Label>
          <Label
            text={intl.formatMessage(messages['events.photoPreference.label'])}>
            <Dropdown
              value={events.photoPreference}
              options={(['snapshot', 'thumbnail'] as const).map(value => ({
                value,
                label: intl.formatMessage(
                  messages[`events.photoPreference.option.${value}`],
                ),
              }))}
              onValueChange={photoPreference =>
                update('events', {photoPreference})
              }
            />
          </Label>
          <Label
            text={intl.formatMessage(
              messages['events.lockLandscapePlaybackOrientation.label'],
            )}>
            <Switch
              value={events.lockLandscapePlaybackOrientation}
              onValueChange={lockLandscapePlaybackOrientation =>
                update('events', {lockLandscapePlaybackOrientation})
              }
            />
          </Label>
        </Section>
        <Section header={intl.formatMessage(messages['app.header'])}>
          <Label text={intl.formatMessage(messages['app.colorScheme.label'])}>
            <Dropdown
              value={app.colorScheme}
              options={(['auto', 'light', 'dark'] as const).map(value => ({
                value,
                label: intl.formatMessage(
                  messages[`app.colorScheme.option.${value}`],
                ),
              }))}
              onValueChange={colorScheme => update('app', {colorScheme})}
            />
          </Label>
          <Label text={intl.formatMessage(messages['locale.region.label'])}>
            <Dropdown
              value={locale.region}
              options={[
                'es_AR', // Argentina
                'en_AU', // Australia
                'de_AT', // Austria
                'es_BO', // Bolivia
                'pt_BR', // Brazil
                'en_CA', // Canada
                'fr_CA', // Canada
                'es_CL', // Chile
                'es_CO', // Columbia
                'es_CR', // Costa Rica
                'es_DO', // Dominican Republic
                'es_EC', // Ecuador
                'fr_FR', // France
                'de_DE', // Germany
                'en_GB', // Great Britain
                'es_GT', // Guatemala
                'es_HN', // Honduras
                'en_IE', // Ireland
                'it_IT', // Italy
                'de_LU', // Luxembourg
                'es_MX', // Mexico
                'en_NZ', // New Zealand
                'es_NI', // Nicaragua
                'es_PA', // Panama
                'es_PY', // Paraguay
                'es_PE', // Peru
                'pl_PL', // Poland
                'pt_PT', // Portugal
                'es_SV', // El Salvador
                'es_ES', // Spain
                'sv_SE', // Sweden
                'de_CH', // Switzerland
                'fr_CH', // Switzerland
                'it_CH', // Switzerland
                'en_US', // United States
                'uk_UA', // Ukraine
                'es_UY', // Uruguay
                'es_VE', // Venezuela
              ].map(code => ({
                value: code,
                label: intl.formatMessage(
                  messages[`locale.region.option.${code}` as MessageKey],
                ),
              }))}
              onValueChange={region => update('locale', {region})}
            />
          </Label>
          <Label
            text={intl.formatMessage(messages['locale.datesDisplay.label'])}>
            <Dropdown
              value={locale.datesDisplay}
              options={(['descriptive', 'numeric'] as const).map(value => ({
                value,
                label: intl.formatMessage(
                  messages[`locale.datesDisplay.option.${value}`],
                ),
              }))}
              onValueChange={datesDisplay => update('locale', {datesDisplay})}
            />
          </Label>
        </Section>
        <Section header={intl.formatMessage(messages['about.header'])}>
          <Pressable onPress={() => openScreen('Author')}>
            <Text style={styles.link}>
              {intl.formatMessage(messages['about.app'])}
            </Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(issuesUrl)}>
            <Text style={styles.link}>
              {intl.formatMessage(messages['about.report'])}
            </Text>
          </Pressable>
        </Section>
      </ScrollView>
    </View>
  );
};
