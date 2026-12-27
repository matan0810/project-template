import { useState } from 'react';
import type { AdminReport } from '../../../shared/reports';
import { useI18n } from '../../i18n/context';
import { Ask } from '../Ask';
import type { Run } from './useOverview';
import styles from './Admin.module.css';

interface Props {
  reports: AdminReport[];
  busy: boolean;
  run: Run;
}

/** The problems people told of, each until it is handled. Nobody knows whose they are. */
export function Reports({ reports, busy, run }: Props) {
  const { t, language } = useI18n();
  const [asking, setAsking] = useState<number>();
  const day = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' });
  const handled = async () => {
    await run('DELETE', `/admin/reports/${asking}`);
    setAsking(undefined);
  };
  return (
    <section aria-labelledby="reports">
      <h2 id="reports">{t.report.list}</h2>
      {!reports.length && <p>{t.report.none}</p>}
      {reports.length > 0 && (
        <ul className={styles.list} aria-labelledby="reports">
          {reports.map((report) => (
            <li key={report.id}>
              <span dir="auto">{report.words}</span>
              <small>
                {day.format(new Date(report.day))} ·{' '}
                <bdi dir="ltr">
                  {report.screen} · v{report.version}
                </bdi>
              </small>
              <button type="button" className="button" onClick={() => setAsking(report.id)}>
                {t.admin.settled}
              </button>
            </li>
          ))}
        </ul>
      )}
      {asking !== undefined && (
        <Ask
          title={t.admin.settled}
          text={t.report.handledText}
          yes={t.report.handledYes}
          busy={busy}
          onYes={() => void handled()}
          onClose={() => setAsking(undefined)}
        />
      )}
    </section>
  );
}
