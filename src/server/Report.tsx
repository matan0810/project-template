import { useEffect, useState } from 'react';
import { parseAdminOverview, type AdminOverview } from '../../shared/admin';
import { useI18n } from '../i18n/context';
import { callAsAccount } from './account';
import styles from './Report.module.css';

async function load(): Promise<AdminOverview | 'failed'> {
  const answer = await callAsAccount('GET', '/admin');
  const body: unknown = answer?.ok ? await answer.json().catch(() => null) : null;
  return parseAdminOverview(body) ?? 'failed';
}

/** The admin's page: how much the site is used, what failed on the server, and the errors of devices. */
export default function Report() {
  const { t, language } = useI18n();
  const [overview, setOverview] = useState<AdminOverview | 'failed'>();
  useEffect(() => {
    void load().then(setOverview);
  }, []);
  const remove = async (id: number) => {
    await callAsAccount('DELETE', `/admin/errors/${id}`);
    setOverview(await load());
  };

  if (!overview) return <h1>{t.report}</h1>;
  if (overview === 'failed')
    return (
      <>
        <h1>{t.report}</h1>
        <p role="alert">{t.reportFailed}</p>
      </>
    );
  const day = new Intl.DateTimeFormat(language, { dateStyle: 'medium' });
  return (
    <div className={styles.page}>
      <h1>{t.report}</h1>
      <section>
        <h2>{t.reportUses}</h2>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">{t.reportDevices}</th>
              <th scope="col">{t.reportWeek}</th>
              <th scope="col">{t.reportMonth}</th>
            </tr>
          </thead>
          <tbody>
            {overview.uses.map((use) => (
              <tr key={use.event}>
                <th scope="row">{t.uses[use.event]}</th>
                <td>{use.week}</td>
                <td>{use.month}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h2>{t.reportFailures}</h2>
        {!overview.failures.length && <p>{t.reportNoFailures}</p>}
        <ul className={styles.errors}>
          {overview.failures.map(({ path, kind, count, lastAt }) => (
            <li key={`${path} ${kind}`}>
              <code dir="ltr">
                {path} · {kind}
              </code>
              <p>{t.reportFailure(count, day.format(lastAt))}</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>{t.reportErrors}</h2>
        {!overview.errors.length && <p>{t.reportNoErrors}</p>}
        <ul className={styles.errors}>
          {overview.errors.map((error) => (
            <li key={error.id}>
              <code dir="ltr">{error.message}</code>
              <p>
                {t.reportError(error.devices, day.format(error.lastAt), error.screen)}{' '}
                <span dir="ltr">
                  v{error.version} · {error.file}:{error.at} · {error.browsers}
                </span>
              </p>
              <button type="button" className="button" onClick={() => void remove(error.id)}>
                {t.reportDone}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
