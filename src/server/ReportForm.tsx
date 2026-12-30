import { useState, type SubmitEvent } from 'react';
import { cleanWords, REPORT_MAX, REPORTS_PER_DAY } from '../../shared/reports';
import { useI18n } from '../i18n/context';
import { callAsAccount, signInHref } from './account';
import { useDraft } from './draft';
import { errorScreen } from './errorReport';
import styles from './ReportForm.module.css';
import { useAccount } from './session';
import ui from './ui.module.css';

const EMPTY = { words: '' };

/**
 * A problem, in a person's own words. The note beside the field asks for nothing personal and says
 * that nobody can be answered: the server does not know whose a report is.
 */
export default function ReportForm() {
  const { t } = useI18n();
  const account = useAccount();
  const [{ words }, set, clear] = useDraft('report', EMPTY);
  const [state, setState] = useState<'writing' | 'sending' | 'sent' | 'failed' | 'many'>('writing');
  // The screen it was opened from, by its name alone.
  const [from] = useState(() =>
    errorScreen(`#/${new URLSearchParams(window.location.hash.split('?')[1]).get('from') ?? ''}`),
  );

  const send = async (event: SubmitEvent) => {
    event.preventDefault();
    const report = { words: cleanWords(words), screen: from, version: __APP_VERSION__ };
    if (!report.words || state === 'sending') return;
    setState('sending');
    const answer = await callAsAccount('POST', '/reports', report);
    if (answer?.ok) clear();
    setState(answer?.ok ? 'sent' : answer?.status === 429 ? 'many' : 'failed');
  };

  if (state === 'sent')
    return (
      <div className={styles.page}>
        <h1>{t.report.title}</h1>
        <p role="status">{t.report.sent}</p>
        <a className="button" href="#/">
          {t.errorHome}
        </a>
      </div>
    );
  return (
    <form className={styles.page} onSubmit={(event) => void send(event)}>
      <h1>{t.report.title}</h1>
      <label className={ui.field}>
        {t.report.what}
        <textarea
          rows={4}
          value={words}
          maxLength={REPORT_MAX}
          aria-describedby="report-note"
          onChange={(e) => set('words', e.target.value)}
        />
      </label>
      <p id="report-note" className={ui.muted}>
        {t.report.note}
      </p>
      {(state === 'failed' || state === 'many') && (
        <p role="alert">{state === 'many' ? t.report.many(REPORTS_PER_DAY) : t.report.failed}</p>
      )}
      {account ? (
        <button
          type="submit"
          className="button"
          disabled={state === 'sending' || !cleanWords(words)}
        >
          {t.report.send}
        </button>
      ) : (
        <>
          <p>{t.report.signIn}</p>
          <a className="button" href={signInHref(`/report?from=${from}`)}>
            {t.signIn}
          </a>
        </>
      )}
    </form>
  );
}
