import { useState } from 'react';
import type { AdminLogLine } from '../../../shared/admin';
import { useI18n } from '../../i18n/context';
import { useMoment } from './useMoment';
import styles from './Admin.module.css';

/** What admins did here, the newest first, opened by a button. */
export function AdminLog({ lines }: { lines: AdminLogLine[] }) {
  const { t } = useI18n();
  const moment = useMoment();
  const [shown, setShown] = useState(false);
  return (
    <section aria-labelledby="log">
      <h2 id="log">{t.admin.log}</h2>
      {!shown && (
        <button type="button" className="button" onClick={() => setShown(true)}>
          {t.admin.logShow}
        </button>
      )}
      {shown && !lines.length && <p>{t.admin.logEmpty}</p>}
      {shown && lines.length > 0 && (
        <ol className={styles.list} aria-labelledby="log">
          {lines.map(({ id, at, act, by }) => (
            <li key={id}>
              {t.admin.acts[act]}
              <small>{moment(at)}</small>
              {by && (
                <small>
                  {t.accountCode} <bdi dir="ltr">{by}</bdi>
                </small>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
