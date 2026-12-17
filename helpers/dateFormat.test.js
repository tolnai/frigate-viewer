import {format} from 'date-fns';
import {resolveDateLocale, resolveLanguage} from './dateFormat';

const date = new Date(2026, 11, 7, 15, 4, 5);
const show = (...args) =>
  format(date, 'P pp', {locale: resolveDateLocale(...args)});

describe('resolveLanguage', () => {
  it('uses the language of the device when it is translated', () => {
    expect(resolveLanguage('auto', 'hu_HU')).toBe('hu');
    expect(resolveLanguage('auto', 'ja_JP')).toBe('en');
    expect(resolveLanguage('auto', undefined)).toBe('en');
    expect(resolveLanguage('pl', 'hu_HU')).toBe('pl');
  });
});

describe('resolveDateLocale', () => {
  it('follows the region of the device by default', () => {
    expect(show('en', 'auto', 'auto', 'en_US')).toBe('12/07/2026 3:04:05 PM');
    expect(show('en', 'auto', 'auto', 'en_GB')).toBe('07/12/2026 15:04:05');
    // The region belongs to another language.
    expect(show('en', 'auto', 'auto', 'hu_HU')).toBe('07/12/2026 15:04:05');
  });

  it('uses the chosen formats', () => {
    expect(show('en', 'yyyy-MM-dd', '24h', 'en_US')).toBe(
      '2026-12-07 15:04:05',
    );
    expect(show('hu', 'dd.MM.yyyy', '12h', 'hu_HU')).toMatch(
      /^07\.12\.2026 3:04:05/,
    );
  });
});
