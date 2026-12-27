import { useState } from 'react';
import { IDLE_YEARS } from '../../shared/account';
import { useI18n } from '../i18n/context';
import { deleteAccount, signInHref, signOut } from './account';
import { useAccount } from './session';
import styles from './AccountSettings.module.css';

/** The settings' account section: signing in and out, the account's code, deleting it. */
export function AccountSettings() {
  const { t } = useI18n();
  const account = useAccount();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!account)
    return (
      <>
        <p className={styles.note}>{t.signInNote}</p>
        <a className="button" href={signInHref('/settings')}>
          {t.signIn}
        </a>
      </>
    );

  const remove = async () => setFailed(!(await deleteAccount()));
  return (
    <>
      <p>{t.signedInAs(account.name)}</p>
      {account.code && (
        <p className={styles.note}>
          {t.accountCode} <code dir="ltr">{account.code}</code>
        </p>
      )}
      <p className={styles.note}>{t.accountIdle(IDLE_YEARS)}</p>
      <div className={styles.row}>
        <button type="button" className="button" onClick={() => void signOut()}>
          {t.signOut}
        </button>
        {account.admin && (
          <a className="button" href="#/admin">
            {t.admin.title}
          </a>
        )}
        {!asking && (
          <button type="button" className={styles.danger} onClick={() => setAsking(true)}>
            {t.deleteAccount}
          </button>
        )}
      </div>
      {asking && (
        <div className={styles.confirm} role="group" aria-label={t.deleteAccount}>
          <p>{t.deleteAccountAsk}</p>
          <div className={styles.row}>
            <button type="button" className={styles.danger} onClick={() => void remove()}>
              {t.deleteAccountYes}
            </button>
            <button type="button" className="button" onClick={() => setAsking(false)}>
              {t.cancel}
            </button>
          </div>
          {failed && <p role="alert">{t.serverDown}</p>}
        </div>
      )}
    </>
  );
}
