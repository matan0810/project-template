import ui from '../ui.module.css';
import type { Failure } from './api';
import { useGroupI18n } from './useGroupI18n';

/** Why it did not work, in words, and trying again where that can help. */
export function Problem({ error, onRetry }: { error: Failure | undefined; onRetry?: () => void }) {
  const { t, g } = useGroupI18n();
  if (!error) return null;
  return (
    <div className={ui.stack}>
      <p role="alert">{g.failures[error]}</p>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          {t.signInAgain}
        </button>
      )}
    </div>
  );
}
