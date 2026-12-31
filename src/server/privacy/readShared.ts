import type { Language } from '../../i18n/strings';
import { SHARED_PRIVACY } from '../../../shared/privacy';

/** The part of the page that is in English. */
const ENGLISH = '.language';

/** What the page holds, title and first links aside, or undefined when it is not built as it was. */
function contentOf(page: Document, language: Language): Element[] | undefined {
  const root = page.querySelector(language === 'en' ? `main > ${ENGLISH}` : 'main');
  if (!root) return undefined;
  const all = [...root.children];
  const title = all.findIndex((one) => one.matches('h1'));
  const content = all.slice(title + 1).filter((one) => !one.matches(ENGLISH));
  return title >= 0 && content.some((one) => one.matches('h2')) ? content : undefined;
}

/**
 * The page as it stands now, so that its words are kept in one place. It is on the site's very
 * origin; read by a request that parses it into a document of its own, where nothing runs.
 */
export function readShared(language: Language): Promise<Element[] | undefined> {
  return new Promise((done) => {
    const request = new XMLHttpRequest();
    request.open('GET', new URL(SHARED_PRIVACY).pathname);
    request.responseType = 'document';
    request.timeout = 10_000;
    request.onload = () => {
      const page: unknown = request.response;
      done(
        request.status === 200 && page instanceof Document ? contentOf(page, language) : undefined,
      );
    };
    request.onerror = request.ontimeout = () => done(undefined);
    request.send();
  });
}
