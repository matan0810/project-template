import { useId, useRef, type ReactNode } from 'react';
import { useI18n } from '../i18n/context';
import { signOut } from './account';
import styles from './AccountMenu.module.css';
import { useAccount } from './session';

/**
 * The person's circle in the bar, and behind it what is personal, in the one order of every site:
 * how to use (where there is such a page, first), the settings, about, the admin's page, and
 * signing out, last and apart. Signed out, the bar has `children` in its place.
 */
export function AccountMenu({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const account = useAccount();
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  if (!account) return children;
  const { name, admin } = account;
  const close = () => menu.current?.hidePopover();
  return (
    <>
      <button
        type="button"
        className={styles.circle}
        popoverTarget={id}
        aria-label={t.accountOf(name)}
      >
        <span aria-hidden="true">{Array.from(name)[0]?.toUpperCase() ?? '•'}</span>
      </button>
      {/* The browser's own popover: it closes by Escape or a tap outside, and gives the focus back. */}
      <div ref={menu} id={id} popover="auto" className={styles.menu}>
        <p className={styles.who}>{t.signedInAs(name)}</p>
        <ul>
          <li>
            <a href="#/settings" onClick={close}>
              {t.settings}
            </a>
          </li>
          <li>
            <a href="#/about" onClick={close}>
              {t.about}
            </a>
          </li>
          {admin && (
            <li>
              <a href="#/admin" onClick={close}>
                {t.admin.title}
              </a>
            </li>
          )}
        </ul>
        <ul>
          <li>
            <button type="button" onClick={() => void signOut()}>
              {t.signOut}
            </button>
          </li>
        </ul>
      </div>
    </>
  );
}
