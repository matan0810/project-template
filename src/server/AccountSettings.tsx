import { useState } from 'react';
import { IDLE_YEARS } from '../../shared/account';
import { useI18n } from '../i18n/context';
import { signInHref, signOut } from './account';
import styles from './AccountSettings.module.css';
import { DeleteAccount } from './DeleteAccount';
import { useAccount, type Account } from './session';
import ui from './ui.module.css';

/** The settings' account section: signing in and out, the account's code, and last, deleting it. */
export function AccountSettings() {
  const account = useAccount();
  // Outside the account's own part, which is gone once the account is.
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      {account ? <Mine account={account} onDelete={() => setDeleting(true)} /> : <Guest />}
      {deleting && <DeleteAccount onClose={() => setDeleting(false)} />}
    </>
  );
}

function Guest() {
  const { t } = useI18n();
  return (
    <>
      <p className={ui.muted}>{t.signInNote}</p>
      <a className="button" href={signInHref('/settings')}>
        {t.signIn}
      </a>
    </>
  );
}

function Mine({ account, onDelete }: { account: Account; onDelete: () => void }) {
  const { t } = useI18n();
  return (
    <>
      <p>{t.signedInAs(account.name)}</p>
      {account.code && (
        <p className={ui.muted}>
          {t.accountCode} <code dir="ltr">{account.code}</code>
        </p>
      )}
      <div className={ui.row}>
        <button type="button" className="button" onClick={() => void signOut()}>
          {t.signOut}
        </button>
        {account.admin && (
          <a className="button" href="#/admin">
            {t.admin.title}
          </a>
        )}
      </div>
      <div className={styles.end}>
        <p className={ui.muted}>{t.accountIdle(IDLE_YEARS)}</p>
        <button type="button" className={ui.red} onClick={onDelete}>
          {t.deleteAccount}
        </button>
      </div>
    </>
  );
}
