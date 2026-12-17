import React, {useEffect} from 'react';
import {useIntl} from 'react-intl';
import {Image, ImageStyle, Text, View} from 'react-native';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {menuButton, useMenu} from '../menu/menuHelpers';
import {BuyMeACoffee} from './BuyMeACoffee';
import {messages} from './messages';
import {UsedLibs} from './UsedLibs';
import {useOpenLink} from './useOpenLink';
import {ScrollView} from 'react-native-gesture-handler';
import {palette, useStyles} from '../../helpers/colors';

// Authors of the forks whose code is included.
const contributors = ['joshjryan', 'm2teusz', 'thenatog'];

export const Author: NavigationFunctionComponent = ({componentId}) => {
  useMenu(componentId, 'about');
  const intl = useIntl();
  const openLink = useOpenLink();

  const styles = useStyles(({theme}) => ({
    wrapper: {
      width: '100%',
      height: '100%',
      backgroundColor: theme.background,
    },
    section: {
      marginTop: 20,
      alignItems: 'center',
    },
    originalSection: {
      marginHorizontal: 20,
      paddingTop: 20,
      borderColor: theme.border,
      borderTopWidth: 1,
    },
    header: {
      fontSize: 20,
      fontWeight: 'bold',
      color: theme.text,
    },
    logoWrapper: {
      backgroundColor: palette.white,
      borderRadius: 10,
    },
    logo: {
      width: 100,
      height: 100,
      marginHorizontal: 12,
      resizeMode: 'contain',
    },
    link: {
      color: theme.link,
    },
    item: {
      marginVertical: 8,
      marginHorizontal: 20,
      textAlign: 'center',
    },
    itemLabel: {
      fontWeight: '500',
      color: theme.text,
    },
    itemValue: {
      color: theme.text,
      textAlign: 'center',
    },
  }));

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

  const githubLink = (path: string, label: string) => (
    <Text
      key={path}
      style={[styles.itemValue, styles.link]}
      onPress={openLink(`https://github.com/${path}`)}>
      {label}
    </Text>
  );

  return (
    <ScrollView style={styles.wrapper}>
      <View style={styles.section}>
        <Text style={styles.header}>Frigate Viewer CE</Text>
        <Text style={styles.item}>
          <Text style={styles.itemLabel}>
            {intl.formatMessage(messages['info.maintainerLabel'])}:{' '}
          </Text>
          {githubLink('tolnai', 'tolnai')}
        </Text>
        <Text style={styles.item}>
          <Text style={styles.itemLabel}>
            {intl.formatMessage(messages['info.contributorsLabel'])}:{' '}
          </Text>
          {contributors.map((user, i) => (
            <Text key={user} style={styles.itemValue}>
              {i > 0 && ', '}
              {githubLink(`${user}/frigate-viewer`, user)}
            </Text>
          ))}
        </Text>
        <Text style={styles.item}>
          <Text style={styles.itemValue}>
            {intl.formatMessage(messages['info.opensourceLabel'])}{' '}
          </Text>
          {githubLink(
            'tolnai/frigate-viewer',
            intl.formatMessage(messages['info.githubLabel']),
          )}
        </Text>
        <Text style={styles.item}>
          {githubLink(
            'tolnai/frigate-viewer/issues',
            intl.formatMessage(messages['info.reportLabel']),
          )}
        </Text>
        <BuyMeACoffee onPress={openLink('https://www.buymeacoffee.com/tolnai')}>
          {intl.formatMessage(messages['buyMeCoffee.doYouLikeLabel'])}{' '}
          {intl.formatMessage(messages['buyMeCoffee.sayThankYouLabel'])}
        </BuyMeACoffee>
      </View>
      <View style={[styles.section, styles.originalSection]}>
        <View style={styles.logoWrapper}>
          <Image
            source={require('./sp-engineering-logo.png')}
            style={styles.logo as ImageStyle}
          />
        </View>
        <Text style={[styles.item, styles.itemValue]}>
          {intl.formatMessage(messages['info.originalLabel'])}
        </Text>
        <Text style={styles.item}>
          <Text style={styles.itemLabel}>
            {intl.formatMessage(messages['info.authorLabel'])}:{' '}
          </Text>
          {githubLink('sp-engineering/frigate-viewer', 'SP engineering')}
        </Text>
        <BuyMeACoffee
          onPress={openLink('https://www.buymeacoffee.com/sp.engineering')}>
          {intl.formatMessage(messages['info.supportOriginalLabel'])}
        </BuyMeACoffee>
      </View>
      <UsedLibs />
    </ScrollView>
  );
};
