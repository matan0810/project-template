import { useCallback, useEffect } from 'react';
import type { InviteView } from '../../../shared/groups/view';
import { useRoute } from '../../router/route';
import { useDraft } from '../draft';
import { useAccount } from '../session';
import { groupsApi, type Answer } from './api';
import { ChooseNickname } from './ChooseNickname';
import styles from './Groups.module.css';
import { Problem } from './Problem';
import { SignedOut } from './SignedOut';
import { useLoaded } from './useLoaded';
import { useGroupI18n } from './useGroupI18n';

const EMPTY = { secret: '', nickname: '' };

/** `#/join/<group>/<secret>`: an invitation that was opened. */
export default function JoinScreen() {
  const { parts } = useRoute();
  const [, id = '', secret = ''] = parts;
  return <Join key={id} id={id} secret={secret} />;
}

/**
 * The secret leaves the address at once, so it is not kept in the browser's history, and is never
 * part of the way back from the sign-in, which passes through the server. It waits in this tab.
 */
function Join({ id, secret }: { id: string; secret: string }) {
  const { t, g } = useGroupI18n();
  const account = useAccount();
  const [draft, set, clear] = useDraft(`join:${id}`, EMPTY);
  const invite = secret || draft.secret;
  useEffect(() => {
    if (!secret) return;
    set('secret', secret);
    window.history.replaceState(null, '', `#/join/${id}`);
  }, [id, secret, set]);
  const load = useCallback(
    async (): Promise<Answer<InviteView>> =>
      invite ? groupsApi.invited(id, invite) : { ok: false, error: 'invite-wrong' },
    [id, invite],
  );
  const { value: group, error, retry } = useLoaded(load);

  return (
    <div className={styles.page}>
      <h1 dir="auto">{group ? g.joinTitle(group.name) : t.joinGroup}</h1>
      <Problem error={error} {...(error === 'invite-wrong' ? {} : { onRetry: retry })} />
      {group && !account && <SignedOut back={`/join/${id}`} />}
      {group && account && (
        <ChooseNickname
          id={id}
          invite={invite}
          members={group.members}
          typed={draft.nickname}
          onType={(text) => set('nickname', text)}
          onJoined={clear}
        />
      )}
    </div>
  );
}
