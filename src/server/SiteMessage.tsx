import { useI18n } from '../i18n/context';
import { useSiteMessage } from './messageStore';
import styles from './SiteMessage.module.css';

/** What an admin tells everyone, under the header until its time is over. */
export function SiteMessage() {
  const { t, language } = useI18n();
  const message = useSiteMessage();
  if (!message) return null;
  const english = language === 'en' ? message.en : null;
  return (
    <aside className={styles.message} aria-label={t.siteMessage}>
      <p lang={english ? 'en' : 'he'} dir="auto">
        {english ?? message.he}
      </p>
    </aside>
  );
}
