import { useState, type SubmitEvent } from 'react';
import { useI18n } from '../i18n/context';
import { deleteAccount, type Deleted } from './account';
import { Dialog } from './Dialog';
import { isTyped } from './typedWord';
import ui from './ui.module.css';

/**
 * Deleting the account, the same on every site (SERVER.md, "Deleting an account"): what goes and
 * what stays, Cancel focused, a word to type, and then that it is gone.
 */
export function DeleteAccount({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<Deleted | 'asking' | 'deleting'>('asking');
  const words = t.deleting;

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (state === 'deleting' || !isTyped(typed, t.deleteWord)) return;
    setState('deleting');
    void deleteAccount().then(setState);
  };

  if (state === 'done' || state === 'signed-out')
    return (
      <Dialog key={state} title={state === 'done' ? words.done : t.deleteAccount} onClose={onClose}>
        <p role="status">{state === 'done' ? words.doneText : words.signedOut}</p>
        <div className={ui.row}>
          <button type="button" className="button" data-first onClick={onClose}>
            {t.close}
          </button>
        </div>
      </Dialog>
    );

  return (
    <Dialog title={t.deleteAccount} onClose={onClose}>
      <form onSubmit={submit}>
        <p>{words.intro}</p>
        {(['goes', 'stays'] as const).map((part) => (
          <div key={part}>
            <strong>{words[part].title}</strong>
            <ul>
              {words[part].list.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        ))}
        <label className={ui.field}>
          {words.typeWord(t.deleteWord)}
          <input
            value={typed}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(e) => setTyped(e.target.value)}
          />
        </label>
        {state === 'failed' && <p role="alert">{words.failed}</p>}
        {state === 'owner-stays' && <p role="alert">{words.ownerStays}</p>}
        <div className={ui.row}>
          <button type="button" className="button" data-first onClick={onClose}>
            {t.cancel}
          </button>
          <button
            type="submit"
            className={ui.red}
            disabled={state === 'deleting' || !isTyped(typed, t.deleteWord)}
          >
            {t.deleteAccount}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
