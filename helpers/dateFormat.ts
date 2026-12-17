import {
  de,
  deAT,
  enAU,
  enCA,
  enGB,
  enIE,
  enNZ,
  enUS,
  es,
  fr,
  frCA,
  frCH,
  hu,
  it,
  itCH,
  pl,
  pt,
  ptBR,
  sv,
  uk,
} from 'date-fns/locale';

export const languageCodes = [
  'de',
  'en',
  'es',
  'fr',
  'hu',
  'it',
  'pl',
  'pt',
  'sv',
  'uk',
] as const;
export type LangCode = (typeof languageCodes)[number];

// Patterns of date-fns.
export const dateFormats = [
  'dd/MM/yyyy',
  'MM/dd/yyyy',
  'dd.MM.yyyy',
  'yyyy-MM-dd',
  'yyyy. MM. dd.',
] as const;
export type DateFormat = 'auto' | (typeof dateFormats)[number];
export type TimeFormat = 'auto' | '24h' | '12h';

const locales: Record<LangCode, Locale> = {
  de,
  en: enGB,
  es,
  fr,
  hu,
  it,
  pl,
  pt,
  sv,
  uk,
};

// Regions with other date formats than the default of their language.
const regionalLocales: Record<string, Locale> = {
  de_AT: deAT,
  en_AU: enAU,
  en_CA: enCA,
  en_IE: enIE,
  en_NZ: enNZ,
  en_US: enUS,
  fr_CA: frCA,
  fr_CH: frCH,
  it_CH: itCH,
  pt_BR: ptBR,
};

const isLangCode = (code?: string): code is LangCode =>
  languageCodes.includes(code as LangCode);

/** Language of the app. `deviceLocale` is for example `en_US`. */
export const resolveLanguage = (
  language: 'auto' | LangCode,
  deviceLocale = '',
): LangCode => {
  if (language !== 'auto') {
    return language;
  }
  const [code] = deviceLocale.split(/[_-]/);
  return isLangCode(code) ? code : 'en';
};

/** Names of days and months in the given language, with the chosen date and time format. */
export const resolveDateLocale = (
  language: LangCode,
  dateFormat: DateFormat,
  timeFormat: TimeFormat,
  deviceLocale = '',
): Locale => {
  const region = deviceLocale.replace('-', '_').slice(0, 5);
  const locale =
    (region.startsWith(language) && regionalLocales[region]) ||
    locales[language];
  const {date, time, dateTime} = locale.formatLong!;

  return {
    ...locale,
    formatLong: {
      dateTime,
      date: (options: {width?: string} = {}) =>
        dateFormat !== 'auto' && options.width === 'short'
          ? dateFormat
          : date(options),
      time: (options: {width?: string} = {}) => {
        if (timeFormat === 'auto') {
          return time(options);
        }
        const seconds = options.width === 'short' ? '' : ':ss';
        return timeFormat === '24h' ? `HH:mm${seconds}` : `h:mm${seconds} a`;
      },
    },
  };
};
