import { useI18n } from '../../i18n/context';

/** A time as a day and an hour, in the reader's language. */
export function useMoment(): (at: number) => string {
  const { language } = useI18n();
  const format = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' });
  return (at) => format.format(at);
}
