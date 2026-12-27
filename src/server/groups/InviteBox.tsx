import { useCallback, useState } from 'react';
import { can, type Role } from '../../../shared/groups/roles';
import type { GroupView } from '../../../shared/groups/view';
import { Ask } from '../Ask';
import ui from '../ui.module.css';
import { groupsApi } from './api';
import styles from './Groups.module.css';
import { Problem } from './Problem';
import { useAct } from './useAct';
import { useLoaded } from './useLoaded';
import { useGroupI18n } from './useGroupI18n';

/** The invitation, for any admin at any time, and for the owner a new one in its place. */
export function InviteBox({ group, role }: { group: GroupView; role: Role }) {
  const { g } = useGroupI18n();
  const { id } = group;
  const { value, error, show, retry } = useLoaded(useCallback(() => groupsApi.link(id), [id]));
  const renewing = useAct();
  const [asking, setAsking] = useState(false);
  const [copied, setCopied] = useState(false);
  const page = window.location.href.split('#')[0];
  const link = value && `${page}#/join/${id}/${value.invite}`;

  const share = (url: string) =>
    void navigator.share({ text: g.shareText(group.name), url }).catch(() => undefined);
  const copy = (url: string) =>
    void navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => undefined,
    );
  const renew = () =>
    renewing.act(
      () => groupsApi.renewLink(id),
      (next) => {
        show(next);
        setCopied(false);
      },
    );

  return (
    <section aria-labelledby="invite">
      <h2 id="invite">{g.invite}</h2>
      <p className={ui.muted}>{g.inviteHint}</p>
      <Problem error={error} onRetry={retry} />
      {link && (
        <>
          {/* In full, to be marked by hand where copying is refused. */}
          <p className={styles.link} dir="ltr">
            {link}
          </p>
          <div className={ui.row}>
            {'share' in navigator && (
              <button type="button" className="button" onClick={() => share(link)}>
                {g.share}
              </button>
            )}
            <button type="button" className="button" onClick={() => copy(link)}>
              {copied ? g.copied : g.copy}
            </button>
            {can(role, 'invite.rotate') && (
              <button type="button" className="button" onClick={() => setAsking(true)}>
                {g.renew}
              </button>
            )}
          </div>
        </>
      )}
      <Problem error={renewing.error} />
      {asking && (
        <Ask
          title={g.renew}
          text={g.renewText}
          yes={g.renew}
          busy={renewing.busy}
          onYes={() => void renew().then(() => setAsking(false))}
          onClose={() => setAsking(false)}
        />
      )}
    </section>
  );
}
