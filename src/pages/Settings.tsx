import { Choice } from '../components/Choice';
import { useI18n } from '../i18n/context';
import { LANGUAGES } from '../i18n/strings';
import { useTheme } from '../theme/theme';
// server:start
import { AccountSettings } from '../server/AccountSettings';
import { HAS_SERVER } from '../server/api';
// server:end
import styles from './Settings.module.css';

export function Settings() {
  const { t, language, setLanguage } = useI18n();
  const { choice, choose } = useTheme();
  return (
    <div className={styles.page}>
      <h1>{t.settings}</h1>
      <section className={styles.section}>
        <h2>{t.language}</h2>
        <Choice
          label={t.language}
          value={language}
          options={LANGUAGES.map((value) => ({ value, label: t.languages[value], lang: value }))}
          onChange={setLanguage}
        />
      </section>
      <section className={styles.section}>
        <h2>{t.theme}</h2>
        <Choice
          label={t.theme}
          value={choice}
          options={[
            { value: null, label: t.themeDevice },
            { value: 'light', label: t.themeLight },
            { value: 'dark', label: t.themeDark },
          ]}
          onChange={choose}
        />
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
