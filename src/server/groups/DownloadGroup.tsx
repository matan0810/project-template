import type { AuditLine, GroupView } from '../../../shared/groups/view';
import { saveData, type Kind } from '../download/saveData';
import ui from '../ui.module.css';
import { groupsApi, type Answer } from './api';
import { groupData, groupSheets } from './groupData';
import { Problem } from './Problem';
import { useAct } from './useAct';
import { useGroupI18n } from './useGroupI18n';

const NO_LOG: Answer<undefined> = { ok: true, value: undefined };

/** Taking the group's data home, as a spreadsheet or as JSON; the log too, for who may read it. */
export function DownloadGroup({ group, withLog }: { group: GroupView; withLog: boolean }) {
  const { t, g } = useGroupI18n();
  const { busy, error, act } = useAct();
  const download = (kind: Kind) =>
    act<AuditLine[] | undefined>(
      async () => (withLog ? groupsApi.audit(group.id) : NO_LOG),
      (log) =>
        saveData(kind, {
          title: group.name,
          data: groupData(group, new Date(), log),
          sheets: groupSheets(group, g, log),
          rtl: t.dir === 'rtl',
        }),
    );
  return (
    <section aria-labelledby="download">
      <h2 id="download">{g.download.title}</h2>
      <p className={ui.muted}>{g.download.hint}</p>
      <Problem error={error} />
      <div className={ui.row}>
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={() => void download('xlsx')}
        >
          {g.download.xlsx}
        </button>
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={() => void download('json')}
        >
          {g.download.json}
        </button>
      </div>
    </section>
  );
}
