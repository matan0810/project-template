import { useState } from 'react';
import {
  cleanLine,
  MESSAGE_DAYS,
  MESSAGE_MAX,
  type AdminOverview,
  type MessageDays,
} from '../../../shared/admin';
import { Choice } from '../../components/Choice';
import { useI18n } from '../../i18n/context';
import { useMoment } from './useMoment';
import type { Run } from './useOverview';
import styles from './Admin.module.css';

interface Props {
  now: AdminOverview['message'];
  busy: boolean;
  run: Run;
}

/** One line to everyone, at the top of the site for as long as is chosen here. */
export function MessageForm({ now, busy, run }: Props) {
  const { t } = useI18n();
  const moment = useMoment();
  const [he, setHe] = useState('');
  const [en, setEn] = useState('');
  const [days, setDays] = useState<MessageDays>(1);
  const publish = async () => {
    const message = { he: cleanLine(he), en: cleanLine(en) || null, days };
    if (!(await run('POST', '/admin/message', message))) return;
    setHe('');
    setEn('');
  };
  const line = (label: string, lang: 'he' | 'en', value: string, set: (v: string) => void) => (
    <label className={styles.field}>
      {label}
      <input
        lang={lang}
        dir={lang === 'he' ? 'rtl' : 'ltr'}
        value={value}
        maxLength={MESSAGE_MAX}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
  return (
    <section aria-labelledby="message">
      <h2 id="message">{t.siteMessage}</h2>
      {now ? (
        <>
          <p className={styles.said} lang="he" dir="rtl">
            {now.he}
          </p>
          {now.en && (
            <p className={styles.said} lang="en" dir="ltr">
              {now.en}
            </p>
          )}
          <p>{t.admin.until(moment(now.until))}</p>
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => void run('DELETE', '/admin/message')}
          >
            {t.admin.takeDown}
          </button>
        </>
      ) : (
        <>
          <p>{t.admin.messageHint}</p>
          {line(t.admin.inHebrew, 'he', he, setHe)}
          {line(t.admin.inEnglish, 'en', en, setEn)}
          <div className={styles.field}>
            {t.admin.stays}
            <Choice
              label={t.admin.stays}
              value={days}
              options={MESSAGE_DAYS.map((n) => ({ value: n, label: t.admin.days(n) }))}
              onChange={setDays}
            />
          </div>
          <button
            type="button"
            className="button"
            disabled={busy || !cleanLine(he)}
            onClick={() => void publish()}
          >
            {t.admin.putUp}
          </button>
        </>
      )}
    </section>
  );
}
