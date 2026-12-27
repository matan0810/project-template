import { useState } from 'react';
import { useI18n } from '../../i18n/context';
import { Ask } from '../Ask';
import type { Run } from './useOverview';
import styles from './Admin.module.css';

interface Props {
  paused: boolean;
  busy: boolean;
  run: Run;
}

/** For when something goes wrong: nobody signs in but an admin. Folded away, unless it is on. */
export function StopSignIn({ paused, busy, run }: Props) {
  const { t } = useI18n();
  const [asking, setAsking] = useState(false);
  const stop = async () => {
    await run('POST', '/admin/pause', { paused: true });
    setAsking(false);
  };
  return (
    <details className={styles.danger} open={paused || undefined}>
      <summary>{t.admin.danger}</summary>
      <p>{paused ? t.admin.stopped : t.admin.stopText}</p>
      {paused ? (
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={() => void run('POST', '/admin/pause', { paused: false })}
        >
          {t.admin.resume}
        </button>
      ) : (
        <button type="button" className={styles.red} onClick={() => setAsking(true)}>
          {t.admin.stop}
        </button>
      )}
      {asking && (
        <Ask
          title={t.admin.stop}
          text={t.admin.stopText}
          yes={t.admin.stop}
          busy={busy}
          onYes={() => void stop()}
          onClose={() => setAsking(false)}
        />
      )}
    </details>
  );
}
