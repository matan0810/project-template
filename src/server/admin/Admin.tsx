import { useI18n } from '../../i18n/context';
import { AdminLog } from './AdminLog';
import { Health } from './Health';
import { MessageForm } from './MessageForm';
import { Numbers } from './Numbers';
import { StopSignIn } from './StopSignIn';
import { useOverview } from './useOverview';
import styles from './Admin.module.css';

/**
 * The admin's page, in the order of all the owner's sites (SERVER.md, "The admin's page"): the
 * site in numbers, a message to everyone, health, the log, and what is dangerous last. What the
 * project itself needs goes first.
 */
export default function Admin() {
  const { t } = useI18n();
  const { overview, failed, busy, run } = useOverview();
  return (
    <div className={styles.page}>
      <h1>{t.admin.title}</h1>
      {failed && <p role="alert">{overview ? t.admin.notDone : t.admin.failed}</p>}
      {overview && (
        <>
          <Numbers overview={overview} />
          <MessageForm now={overview.message} busy={busy} run={run} />
          <Health overview={overview} busy={busy} run={run} />
          <AdminLog lines={overview.log} />
          <StopSignIn paused={overview.paused} busy={busy} run={run} />
        </>
      )}
    </div>
  );
}
