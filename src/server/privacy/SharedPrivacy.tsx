import { useEffect, useState } from 'react';
import { SHARED_PRIVACY } from '../../../shared/privacy';
import { useI18n } from '../../i18n/context';
import styles from './SharedPrivacy.module.css';
import { readShared } from './readShared';
import { Written } from './Written';

/** The shared privacy page's words, read as they stand now; where they cannot be, a link to it. */
export default function SharedPrivacy() {
  const { t, language } = useI18n();
  const [content, setContent] = useState<Element[] | 'failed'>();
  useEffect(() => {
    let here = true;
    void readShared(language).then((read) => here && setContent(read ?? 'failed'));
    return () => {
      here = false;
    };
  }, [language]);
  if (content === 'failed')
    return (
      <>
        <p role="alert">{t.errorTitle}</p>
        <a href={language === 'en' ? `${SHARED_PRIVACY}#en` : SHARED_PRIVACY}>{t.privacyPage}</a>
      </>
    );
  return (
    <div
      className={styles.words}
      role="region"
      aria-label={t.privacy}
      aria-busy={!content}
      tabIndex={0}
    >
      {content && <Written nodes={content} />}
    </div>
  );
}
