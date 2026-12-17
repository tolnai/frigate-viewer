import React, {useMemo} from 'react';
import {defineMessages, IntlProvider, MessageDescriptor} from 'react-intl';
import {NativeModules} from 'react-native';
import {
  NavigationFunctionComponent,
  NavigationProps,
} from 'react-native-navigation';
import deLang from '../i18n/de';
import enLang from '../i18n/en';
import esLang from '../i18n/es';
import frLang from '../i18n/fr';
import huLang from '../i18n/hu';
import itLang from '../i18n/it';
import plLang from '../i18n/pl';
import ptLang from '../i18n/pt';
import svLang from '../i18n/sv';
import ukLang from '../i18n/uk';
import {selectLocale} from '../store/settings';
import {useAppSelector} from '../store/store';
import {LangCode, resolveDateLocale, resolveLanguage} from './dateFormat';

export const languages: Record<
  LangCode,
  {name: string; messages: Record<string, string>}
> = {
  de: {name: 'Deutsch', messages: deLang},
  en: {name: 'English', messages: enLang},
  es: {name: 'Español', messages: esLang},
  fr: {name: 'Français', messages: frLang},
  hu: {name: 'Magyar', messages: huLang},
  it: {name: 'Italiano', messages: itLang},
  pl: {name: 'Polski', messages: plLang},
  pt: {name: 'Português', messages: ptLang},
  sv: {name: 'Svenska', messages: svLang},
  uk: {name: 'Українська', messages: ukLang},
};

const deviceLocale: string | undefined =
  NativeModules.I18nManager?.localeIdentifier;

const useLanguage = () =>
  resolveLanguage(useAppSelector(selectLocale).language, deviceLocale);

export const useDateLocale = () => {
  const language = useLanguage();
  const {dateFormat, timeFormat} = useAppSelector(selectLocale);
  return useMemo(
    () => resolveDateLocale(language, dateFormat, timeFormat, deviceLocale),
    [language, dateFormat, timeFormat],
  );
};

export const formatVideoTime = (t: number) => {
  const sign = t < 0 ? '-' : '';
  const time = Math.abs(Math.round(t));
  const minutes = Math.floor(time / 60);
  const seconds = time % 60;
  return `${sign}${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
};

export const withTranslations =
  <P extends object>(
    Component: NavigationFunctionComponent<P>,
  ): NavigationFunctionComponent<P> =>
  (props: P & NavigationProps) => {
    const language = useLanguage();

    return (
      <IntlProvider locale={language} messages={languages[language].messages}>
        <Component {...props} />
      </IntlProvider>
    );
  };

export const makeMessages = <K extends string>(
  scope: string,
  dict: Record<K, string>,
) =>
  defineMessages(
    Object.entries(dict).reduce(
      (msgs, [id, defaultMessage]) => ({
        ...msgs,
        [id]: {id: `${scope}.${id}`, defaultMessage},
      }),
      {},
    ) as Record<K, MessageDescriptor>,
  );
