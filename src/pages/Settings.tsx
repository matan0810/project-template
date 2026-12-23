import { ThemeChoice } from '../components/ThemeChoice';
import { useI18n } from '../i18n/context';
// server:start
import { AccountSettings } from '../server/AccountSettings';
import { HAS_SERVER } from '../server/api';
// server:end
import styles from './Settings.module.css';

export function Settings() {
  const { t } = useI18n();
  return (
    <div className={styles.page}>
      <h1>{t.settings}</h1>
      <section className={styles.section}>
        <h2>{t.theme}</h2>
        <ThemeChoice />
      </section>
      {/* server:start */}
      {HAS_SERVER && (
        <section className={styles.section}>
          <h2>{t.account}</h2>
          <AccountSettings />
        </section>
      )}
      {/* server:end */}
    </div>
  );
}
