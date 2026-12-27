import { FAILURE_KEEP_DAYS, type AdminOverview } from '../../../shared/admin';
import { ERROR_KEEP_DAYS } from '../../../shared/errorReport';
import { FREE } from '../../../shared/free';
import { useI18n } from '../../i18n/context';
import { DeviceErrors } from './DeviceErrors';
import { Facts } from './Facts';
import { useMoment } from './useMoment';
import type { Run } from './useOverview';
import styles from './Admin.module.css';

interface Props {
  overview: AdminOverview;
  busy: boolean;
  run: Run;
}

/** What runs and since when, how full the database is, and what failed, on the server and on devices. */
export function Health({ overview, busy, run }: Props) {
  const { t, language } = useI18n();
  const moment = useMoment();
  const { version, deployedAt, bytes, failures, errors } = overview;
  const number = (n: number, options: Intl.NumberFormatOptions = {}) =>
    new Intl.NumberFormat(language, { maximumFractionDigits: 1, ...options }).format(n);
  const used = (size: number) =>
    t.admin.used(number(size / 1e6), number(size / FREE.databaseBytes, { style: 'percent' }));
  return (
    <section aria-labelledby="health">
      <h2 id="health">{t.admin.health}</h2>
      <Facts
        rows={[
          [t.admin.siteVersion, `${__APP_VERSION__} · ${moment(__BUILT_AT__)}`],
          [
            t.admin.serverVersion,
            version && deployedAt ? `${version} · ${moment(deployedAt)}` : t.admin.unknown,
          ],
          [t.admin.database, bytes === null ? t.admin.unknown : used(bytes)],
          [
            t.admin.failures,
            failures.length ? String(failures.length) : t.admin.none(FAILURE_KEEP_DAYS),
          ],
          [t.admin.errors, errors.length ? String(errors.length) : t.admin.none(ERROR_KEEP_DAYS)],
        ]}
      />
      {failures.length > 0 && (
        <>
          <h3 id="failures">{t.admin.failures}</h3>
          <ul className={styles.list} aria-labelledby="failures">
            {failures.map(({ path, kind, count, lastAt }) => (
              <li key={`${path} ${kind}`}>
                <code dir="ltr">
                  {path} · {kind}
                </code>
                <small>{t.admin.met(count, moment(lastAt))}</small>
              </li>
            ))}
          </ul>
        </>
      )}
      {errors.length > 0 && <DeviceErrors errors={errors} busy={busy} run={run} />}
    </section>
  );
}
