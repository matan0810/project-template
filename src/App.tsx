import { useEffect, useRef } from 'react';
import styles from './App.module.css';
import { useI18n } from './i18n/context';
import { About } from './pages/About';
import { Home } from './pages/Home';
import { Settings } from './pages/Settings';
import { useRoute } from './router/route';
// server:start
import { serverPages, useServer } from './server';
import { HAS_SERVER } from './server/api';
import { reportHref } from './server/account';
import { AccountMenu } from './server/AccountMenu';
import { PrivacyLink } from './server/privacy/PrivacyLink';
import { SiteMessage } from './server/SiteMessage';
// server:end

/** The brand's name, as the build wrote it in the page's title (vite.config.ts). */
const BRAND_TITLE = document.title;

/** The header, the screen the address names, and the footer. */
export function App() {
  const { t } = useI18n();
  const route = useRoute();
  const screen = route.parts[0] ?? '';
  const pages: Record<string, { title: string; page: React.ReactNode }> = {
    about: { title: t.about, page: <About /> },
    settings: { title: t.settings, page: <Settings /> },
    // server:start
    ...serverPages(t, route),
    // server:end
  };
  // server:start
  useServer();
  // server:end
  // An address the site does not know opens the first screen.
  const here = Object.hasOwn(pages, screen) ? pages[screen] : undefined;

  const title = here ? `${here.title} · ${BRAND_TITLE}` : BRAND_TITLE;
  useEffect(() => {
    document.title = title;
  }, [title]);

  // A new screen starts at its top, and a screen reader starts in it.
  const main = useRef<HTMLElement>(null);
  const shown = useRef(screen);
  useEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    window.scrollTo(0, 0);
    main.current?.focus();
  }, [screen]);

  return (
    <>
      <header className={styles.header}>
        <a href="#/" className={styles.brand}>
          {t.brand}
        </a>
        <nav className={styles.nav}>
          {/* server:start */}
          {/* groups:start */}
          {HAS_SERVER && (
            <a href="#/groups" className="button">
              {t.groups}
            </a>
          )}
          {/* groups:end */}
          {/* server:end */}
          {/* server:start */}
          <AccountMenu>
            {/* server:end */}
            <a href="#/settings" className="button">
              {t.settings}
            </a>
            {/* server:start */}
          </AccountMenu>
          {/* server:end */}
        </nav>
      </header>
      {/* server:start */}
      <SiteMessage />
      {/* server:end */}
      <main ref={main} tabIndex={-1} className={styles.main}>
        {here ? here.page : <Home />}
      </main>
      <footer className={styles.footer}>
        <span title={t.version(__APP_VERSION__)}>v{__APP_VERSION__}</span>
        <a href="#/about">{t.about}</a>
        {/* server:start */}
        {HAS_SERVER && screen !== 'about' && <PrivacyLink />}
        {HAS_SERVER && screen !== 'report' && <a href={reportHref(screen)}>{t.report.title}</a>}
        {/* server:end */}
      </footer>
    </>
  );
}
