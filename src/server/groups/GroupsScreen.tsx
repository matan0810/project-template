import { useAccount } from '../session';
import ui from '../ui.module.css';
import { groupsApi } from './api';
import styles from './Groups.module.css';
import { OpenGroup } from './OpenGroup';
import { Problem } from './Problem';
import { SignedOut } from './SignedOut';
import { useLoaded } from './useLoaded';
import { useGroupI18n } from './useGroupI18n';

/** The groups the account is in, and opening a new one. */
export default function GroupsScreen() {
  const { t } = useGroupI18n();
  const account = useAccount();
  return (
    <div className={styles.page}>
      <h1>{t.groups}</h1>
      {account ? (
        <>
          <Mine key={account.token} />
          <OpenGroup />
        </>
      ) : (
        <SignedOut back="/groups" />
      )}
    </div>
  );
}

function Mine() {
  const { g } = useGroupI18n();
  const { value: groups, error, retry } = useLoaded(groupsApi.mine);
  return (
    <section aria-labelledby="mine">
      <h2 id="mine">{g.mine}</h2>
      <Problem error={error} onRetry={retry} />
      {groups?.length === 0 && <p className={ui.muted}>{g.none}</p>}
      {groups && groups.length > 0 && (
        <ul className={styles.list} aria-labelledby="mine">
          {groups.map((group) => (
            <li key={group.id}>
              <a href={`#/group/${group.id}`} className={styles.name} dir="auto">
                {group.name}
              </a>
              <small>
                {g.as(group.nickname)} · {g.count(group.members)}
              </small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
