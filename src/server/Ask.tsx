import { useI18n } from '../i18n/context';
import { Dialog } from './Dialog';
import ui from './ui.module.css';

interface Props {
  title: string;
  text: string;
  /** What the button does, in its own words. */
  yes: string;
  busy: boolean;
  onYes: () => void;
  onClose: () => void;
}

/** A question before something serious. Cancel has the focus. */
export function Ask({ title, text, yes, busy, onYes, onClose }: Props) {
  const { t } = useI18n();
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{text}</p>
      <div className={ui.row}>
        <button type="button" className="button" data-first onClick={onClose}>
          {t.cancel}
        </button>
        <button type="button" className={ui.red} disabled={busy} onClick={onYes}>
          {yes}
        </button>
      </div>
    </Dialog>
  );
}
