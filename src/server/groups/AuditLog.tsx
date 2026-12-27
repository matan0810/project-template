import type { AuditLine, GroupView } from '../../../shared/groups/view';
import { groupsApi } from './api';
import styles from './Groups.module.css';
import { Problem } from './Problem';
import { useAct } from './useAct';
import { useState } from 'react';
import { useGroupI18n } from './useGroupI18n';

/** The group's log, for its owner and admins: who did what, and when, by the nicknames of today. */
export function AuditLog({ group }: { group: GroupView }) {
  const { t, g, language } = useGroupI18n();
  const [lines, setLines] = useState<AuditLine[]>();
  const { busy, error, act } = useAct();
  const when = new Intl.DateTimeFormat(language, { dateStyle: 'short', timeStyle: 'short' });
  const named = (id: string | null) =>
    group.members.find((member) => member.id === id)?.nickname ?? g.gone;
  /** Whom it was done to, for an act that is done to someone. */
  const subject = ({ action, subject }: AuditLine) =>
    ABOUT_SOMEONE.includes(action) ? `: ${named(subject)}` : '';
  return (
    <section aria-labelledby="audit">
      <h2 id="audit">{g.log}</h2>
      <Problem error={error} />
      {!lines && (
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={() => void act(() => groupsApi.audit(group.id), setLines)}
        >
          {t.admin.logShow}
        </button>
      )}
      {lines && (
        <ul className={styles.list} aria-labelledby="audit">
          {lines.map((line) => (
            <li key={line.id}>
              <span>
                {g.acts[line.action]}
                {subject(line)}
              </span>
              <small>
                {line.action !== 'owner.change' && `${named(line.actor)} · `}
                {when.format(line.at)}
              </small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const ABOUT_SOMEONE: readonly AuditLine['action'][] = [
  'member.add',
  'member.back',
  'member.remove',
  'member.release',
  'role.admin',
  'role.member',
  'owner.change',
];
