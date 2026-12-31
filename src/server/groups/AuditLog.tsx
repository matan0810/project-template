import type { AuditLine, GroupView } from '../../../shared/groups/view';
import { groupsApi } from './api';
import { actText, namedLine } from './groupData';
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
  const by = (line: AuditLine) => {
    const { byNobody, who } = namedLine(line, group);
    return byNobody ? '' : `${who ?? g.gone} · `;
  };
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
              <span>{actText(line, group, g)}</span>
              <small>
                {by(line)}
                {when.format(line.at)}
              </small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
