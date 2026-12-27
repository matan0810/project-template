import { useI18n } from '../../i18n/context';
import { GROUP_STRINGS } from '../../i18n/groups';

/** The site's words, and the groups' own beside them as `g`. */
export function useGroupI18n() {
  const { t, language } = useI18n();
  return { t, g: GROUP_STRINGS[language], language };
}
