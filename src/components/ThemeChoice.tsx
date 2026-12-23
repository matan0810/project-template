import { useI18n } from '../i18n/context';
import { useTheme } from '../theme/theme';
import styles from './ThemeChoice.module.css';

/** Following the device, light or dark, all in sight: which one is on is plain. */
export function ThemeChoice() {
  const { t } = useI18n();
  const { choice, choose } = useTheme();
  const options = [
    { value: null, label: t.themeDevice },
    { value: 'light', label: t.themeLight },
    { value: 'dark', label: t.themeDark },
  ] as const;
  return (
    <div className={styles.choice} role="group" aria-label={t.theme}>
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          aria-pressed={choice === option.value}
          onClick={() => choose(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
