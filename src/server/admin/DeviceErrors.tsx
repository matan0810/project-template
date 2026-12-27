import type { AdminError } from '../../../shared/errorReport';
import { useI18n } from '../../i18n/context';
import { useMoment } from './useMoment';
import type { Run } from './useOverview';
import styles from './Admin.module.css';

interface Props {
  errors: AdminError[];
  busy: boolean;
  run: Run;
}

/** The errors the site met on visitors' devices, each until it is dealt with. */
export function DeviceErrors({ errors, busy, run }: Props) {
  const { t } = useI18n();
  const moment = useMoment();
  return (
    <>
      <h3 id="errors">{t.admin.errors}</h3>
      <ul className={styles.list} aria-labelledby="errors">
        {errors.map((e) => (
          <li key={e.id}>
            <code dir="ltr">{e.message}</code>
            <small>
              {t.admin.metOn(e.devices, moment(e.lastAt))}
              {e.crash && ` · ${t.admin.fell}`}
            </small>
            <small>
              <bdi dir="ltr">
                v{e.version} · {e.screen} · {e.file}:{e.at} · {e.browsers}
              </bdi>
            </small>
            <button
              type="button"
              className="button"
              disabled={busy}
              onClick={() => void run('DELETE', `/admin/errors/${e.id}`)}
            >
              {t.admin.settled}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
