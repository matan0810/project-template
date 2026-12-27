import { useEffect, useRef } from 'react';
import { useI18n } from '../../i18n/context';
import styles from './Admin.module.css';

interface Props {
  title: string;
  text: string;
  /** What the button does, in its own words. */
  yes: string;
  busy: boolean;
  onYes: () => void;
  onClose: () => void;
}

/** The site's own window for a question before something serious. Cancel has the focus. */
export function Ask({ title, text, yes, busy, onYes, onClose }: Props) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    cancel.current?.focus();
  }, []);
  return (
    <dialog ref={dialog} className={styles.ask} aria-labelledby="ask" onClose={onClose}>
      <h2 id="ask">{title}</h2>
      <p>{text}</p>
      <div className={styles.row}>
        <button
          ref={cancel}
          type="button"
          className="button"
          onClick={() => dialog.current?.close()}
        >
          {t.cancel}
        </button>
        <button type="button" className={styles.red} disabled={busy} onClick={onYes}>
          {yes}
        </button>
      </div>
    </dialog>
  );
}
