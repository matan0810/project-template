import { useState } from 'react';
import { useI18n } from '../i18n/context';
import { signInHref } from './account';
import styles from './AccountSettings.module.css';
import { DeleteAccount } from './DeleteAccount';
import { useAccount, type Account } from './session';
import ui from './ui.module.css';

/** The settings' account section: signing in, the account's code, and last, deleting it. Signing out is in the person's menu. */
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
      <div className={styles.end}>
        <button type="button" className={ui.red} onClick={onDelete}>
          {t.deleteAccount}
        </button>
      </div>
    </>
  );
}
