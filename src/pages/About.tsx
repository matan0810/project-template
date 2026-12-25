import { SUPPORT } from '../contact';
import { useI18n } from '../i18n/context';
// server:start
import { HAS_SERVER } from '../server/api';
// server:end
import styles from './About.module.css';

/** The releases, each with what changed in it: the CHANGELOG, published by the deploy. */
const NEWS = `https://github.com/matan0810/${__SITE_NAME__}/releases`;

/**
 * What the site is, its version, and the ways out of it. In a project whose pictures, sounds or
 * data are someone else's, their credit goes here too.
 */
export function About() {
  const { t } = useI18n();
  return (
    <div className={styles.page}>
      <h1>{t.about}</h1>
      <p>{t.heroLine}</p>
      <ul className={styles.rows}>
        <li>{t.version(__APP_VERSION__)}</li>
        <li>
          <a href={NEWS} target="_blank" rel="noreferrer">
            {t.news}
          </a>
        </li>
        {/* server:start */}
        {HAS_SERVER && (
          <li>
            <a href="#/privacy">{t.privacy}</a>
          </li>
        )}
        {/* server:end */}
        <li>
          <a href={`mailto:${SUPPORT}`}>{t.contact}</a>
        </li>
      </ul>
    </div>
  );
}
