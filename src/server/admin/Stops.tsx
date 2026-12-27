import { useState } from 'react';
import { STOPS, type Stop } from '../../../shared/admin';
import { useI18n } from '../../i18n/context';
import { Ask } from '../Ask';
import type { Run } from './useOverview';
import styles from './Admin.module.css';

interface Props {
  stopped: Stop[];
  busy: boolean;
  run: Run;
}

/** For when something goes wrong: each thing that can be stopped. Folded away, unless one is. */
export function Stops({ stopped, busy, run }: Props) {
  const { t } = useI18n();
  const [asking, setAsking] = useState<Stop>();
  const set = (what: Stop, paused: boolean) => run('POST', '/admin/pause', { what, paused });
  return (
    <details className={styles.danger} open={stopped.length > 0 || undefined}>
      <summary>{t.admin.danger}</summary>
      {STOPS.map((what) => {
        const words = t.admin.stops[what];
        return (
          <div key={what} className={styles.stop}>
            <p>{stopped.includes(what) ? words.stopped : words.text}</p>
            {stopped.includes(what) ? (
              <button
                type="button"
                className="button"
                disabled={busy}
                onClick={() => void set(what, false)}
              >
                {words.resume}
              </button>
            ) : (
              <button type="button" className={styles.red} onClick={() => setAsking(what)}>
                {words.stop}
              </button>
            )}
          </div>
        );
      })}
      {asking && (
        <Ask
          title={t.admin.stops[asking].stop}
          text={t.admin.stops[asking].text}
          yes={t.admin.stops[asking].stop}
          busy={busy}
          onYes={() => void set(asking, true).then(() => setAsking(undefined))}
          onClose={() => setAsking(undefined)}
        />
      )}
    </details>
  );
}
