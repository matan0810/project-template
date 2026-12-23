import { useI18n } from '../i18n/context';
import styles from './Home.module.css';

/** The first screen. Replace it. */
export function Home() {
  const { t } = useI18n();
  return (
    <div className={styles.hero}>
      <h1>{t.heroTitle}</h1>
      <p>{t.heroLine}</p>
    </div>
  );
}
