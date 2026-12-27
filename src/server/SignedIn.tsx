import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/context';
import { finishSignIn, safeBack, signInHref } from './account';

/**
 * Where Google's sign-in comes back to: the one-time code in the address is traded for the
 * session, and the address is replaced with the place the person came from. A cancelled
 * sign-in just goes back; one that failed says so.
 */
export function SignedIn({ code, params }: { code: string; params: URLSearchParams }) {
  const { t } = useI18n();
  const back = safeBack(params.get('back'));
  const cancelled = params.get('error') === 'cancelled';
  const [failed, setFailed] = useState(!code && !cancelled);

  useEffect(() => {
    const goTo = (path: string) => window.location.replace(`#${path}`);
    if (cancelled) goTo(back);
    else if (code)
      void finishSignIn(code).then((to) => (to === undefined ? setFailed(true) : goTo(to)));
  }, [code, cancelled, back]);

  if (!failed) return <h1>{t.signingIn}</h1>;
  return (
    <>
      <h1>{t.signInFailed}</h1>
      {params.get('error') === 'paused' && <p>{t.signInPaused}</p>}
      <p>
        <a href={signInHref(back)}>{t.signInAgain}</a>
      </p>
    </>
  );
}
