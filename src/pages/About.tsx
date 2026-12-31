import { useI18n } from '../i18n/context';
// server:start
import { HAS_SERVER } from '../server/api';
import { PrivacyLink } from '../server/privacy/PrivacyLink';
// server:end
import styles from './About.module.css';

/**
 * What the site is, its version and privacy. In a project whose pictures, sounds or data
 * are someone else's, their credit goes here too.
 */
export function About() {
  const { t } = useI18n();
  return (
    <div className={styles.page}>
      <h1>{t.about}</h1>
      <p>{t.heroLine}</p>
      <ul className={styles.rows}>
        <li>{t.version(__APP_VERSION__)}</li>
        {/* server:start */}
        {HAS_SERVER && (
          <li>
            <PrivacyLink />
          </li>
        )}
        {/* server:end */}
      </ul>
    </div>
  );
}
