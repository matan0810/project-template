import { useState } from 'react';
import { SHARED_PRIVACY } from '../../../shared/privacy';
import { useI18n } from '../../i18n/context';
import { Dialog } from '../Dialog';
import { SharedPrivacy } from '../later';

/**
 * The way to the privacy page. The shared one is a real link to its own address, to be copied,
 * opened in a tab or followed by whoever checks the site; a plain tap opens it over the screen,
 * on a site that shares its origin and so can read it.
 */
export function PrivacyLink() {
  const { t, language } = useI18n();
  const [open, setOpen] = useState(false);
  if (__OWN_PRIVACY__) return <a href="#/privacy">{t.privacy}</a>;
  return (
    <>
      <a
        href={language === 'en' ? `${SHARED_PRIVACY}#en` : SHARED_PRIVACY}
        onClick={(e) => {
          if (!__PRIVACY_IN_WINDOW__ || e.ctrlKey || e.metaKey || e.shiftKey) return;
          e.preventDefault();
          setOpen(true);
        }}
      >
        {t.privacy}
      </a>
      {open && (
        <Dialog wide title={t.privacy} onClose={() => setOpen(false)}>
          <SharedPrivacy />
          <form method="dialog">
            <button className="button">{t.close}</button>
          </form>
        </Dialog>
      )}
    </>
  );
}
