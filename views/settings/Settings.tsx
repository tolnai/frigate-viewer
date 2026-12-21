import {format} from 'date-fns';
import {pipSupported} from '../../helpers/pip';
import React, {useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {Alert, Pressable, Text, ToastAndroid} from 'react-native';
import {ScrollView} from 'react-native-gesture-handler';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {Button, View} from 'react-native-ui-lib';
import {Dropdown} from '../../components/forms/Dropdown';
import {Input} from '../../components/forms/Input';
import {Row, SwitchRow} from '../../components/forms/Row';
import {Section} from '../../components/forms/Section';
import {useStyles, useTheme} from '../../helpers/colors';
import {dateFormats, languageCodes} from '../../helpers/dateFormat';
import {languages} from '../../helpers/locale';
import {clearSession, resetSso} from '../../helpers/sso';
import {openMenuView, openModal} from '../../helpers/navigation';
import {
  ISettings,
  saveSettings,
  selectServers,
  selectSettings,
  Server,
} from '../../store/settings';
import {useAppDispatch, useAppSelector} from '../../store/store';
import {menuButton, useMenu} from '../menu/menuHelpers';
import {messages} from './messages';
import {ServerItem} from './ServerItem';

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
    number: {
      minWidth: 56,
      paddingVertical: 4,
      color: theme.link,
      fontSize: 15,
      textAlign: 'right',
      borderBottomWidth: 1,
      borderColor: theme.border,
    },
    link: {
      paddingVertical: 8,
      color: theme.link,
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
          onPress: () => {
            clearSession();
            dispatch(
              saveSettings({
                ...settings,
                servers: servers.filter((_, i) => i !== index),
              }),
            );
          },
        },
      ],
    );

  const usesSso = servers.some(
    ({auth, local}) =>
      auth === 'sso' || (local?.enabled && local.connection.auth === 'sso'),
  );

  const logOut = async () => {
    await clearSession();
    // The next request opens the login page.
    resetSso();
    ToastAndroid.show(
      intl.formatMessage(messages['server.loggedOut']),
      ToastAndroid.SHORT,
    );
  };

  const {locale, app, cameras, events} = settings;
  const automatic = intl.formatMessage(messages['locale.auto']);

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
          {usesSso && (
            <Pressable onPress={logOut}>
              <Text style={styles.link}>
                {intl.formatMessage(messages['server.logOut'])}
              </Text>
            </Pressable>
          )}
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
          <Row
            text={intl.formatMessage(
              messages['cameras.imageRefreshFrequency.label'],
            )}
            error={
              parseFloat(refreshFrequency) >= 1
                ? undefined
                : intl.formatMessage(messages['error.min'], {min: 1})
            }>
            <Input
              style={styles.number}
              value={refreshFrequency}
              onChangeText={changeRefreshFrequency}
              keyboardType="numeric"
              selectTextOnFocus
            />
          </Row>
          <SwitchRow
            text={intl.formatMessage(messages['cameras.liveView.label'])}
            tip={intl.formatMessage(messages['cameras.liveView.disclaimer'])}
            value={cameras.liveView}
            onValueChange={liveView => update('cameras', {liveView})}
          />
          <SwitchRow
            text={intl.formatMessage(
              messages['cameras.showRecentEvents.label'],
            )}
            value={cameras.showRecentEvents}
            onValueChange={showRecentEvents =>
              update('cameras', {showRecentEvents})
            }
          />
          <SwitchRow
            text={intl.formatMessage(
              messages['cameras.showBoundingBoxes.label'],
            )}
            value={cameras.showBoundingBoxes}
            onValueChange={showBoundingBoxes =>
              update('cameras', {showBoundingBoxes})
            }
          />
          {pipSupported && (
            <SwitchRow
              text={intl.formatMessage(messages['cameras.autoPip.label'])}
              tip={intl.formatMessage(messages['cameras.autoPip.tip'])}
              value={!!cameras.autoPip}
              onValueChange={autoPip => update('cameras', {autoPip})}
            />
          )}
          <Dropdown
            label={intl.formatMessage(
              messages['cameras.numberOfColumns.label'],
            )}
            value={cameras.numColumns}
            options={[{value: 1}, {value: 2}, {value: 3}]}
            onValueChange={numColumns => update('cameras', {numColumns})}
          />
          <Dropdown
            label={intl.formatMessage(
              messages['cameras.actionWhenPressed.label'],
            )}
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
        </Section>
        <Section header={intl.formatMessage(messages['events.header'])}>
          <Dropdown
            label={intl.formatMessage(messages['events.numberOfColumns.label'])}
            value={events.numColumns}
            options={[{value: 1}, {value: 2}, {value: 3}]}
            onValueChange={numColumns => update('events', {numColumns})}
          />
          <Dropdown
            label={intl.formatMessage(messages['events.photoPreference.label'])}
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
          <SwitchRow
            text={intl.formatMessage(
              messages['events.lockLandscapePlaybackOrientation.label'],
            )}
            value={events.lockLandscapePlaybackOrientation}
            onValueChange={lockLandscapePlaybackOrientation =>
              update('events', {lockLandscapePlaybackOrientation})
            }
          />
        </Section>
        <Section header={intl.formatMessage(messages['app.header'])}>
          <Dropdown
            label={intl.formatMessage(messages['app.colorScheme.label'])}
            value={app.colorScheme}
            options={(['auto', 'light', 'dark'] as const).map(value => ({
              value,
              label: intl.formatMessage(
                messages[`app.colorScheme.option.${value}`],
              ),
            }))}
            onValueChange={colorScheme => update('app', {colorScheme})}
          />
          <Dropdown
            label={intl.formatMessage(messages['locale.language.label'])}
            value={locale.language}
            options={[
              {value: 'auto', label: automatic},
              ...languageCodes.map(value => ({
                value,
                label: languages[value].name,
              })),
            ]}
            onValueChange={language => update('locale', {language})}
          />
          <Dropdown
            label={intl.formatMessage(messages['locale.dateFormat.label'])}
            value={locale.dateFormat}
            options={[
              {value: 'auto', label: automatic},
              ...dateFormats.map(value => ({
                value,
                label: format(new Date(), value),
              })),
            ]}
            onValueChange={dateFormat => update('locale', {dateFormat})}
          />
          <Dropdown
            label={intl.formatMessage(messages['locale.timeFormat.label'])}
            value={locale.timeFormat}
            options={[
              {value: 'auto', label: automatic},
              {value: '24h', label: '15:30'},
              {value: '12h', label: '3:30 PM'},
            ]}
            onValueChange={timeFormat => update('locale', {timeFormat})}
          />
          <Dropdown
            label={intl.formatMessage(messages['locale.datesDisplay.label'])}
            value={locale.datesDisplay}
            options={(['descriptive', 'numeric'] as const).map(value => ({
              value,
              label: intl.formatMessage(
                messages[`locale.datesDisplay.option.${value}`],
              ),
            }))}
            onValueChange={datesDisplay => update('locale', {datesDisplay})}
          />
        </Section>
      </ScrollView>
    </View>
  );
};
