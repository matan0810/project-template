import { useEffect } from 'react';
import { useI18n } from '../i18n/context';
import { startSignIn } from './account';

/**
 * Off to Google's sign-in: this browser first makes the secret that only it will have when the
 * sign-in comes back. The step replaces itself, so "back" skips it.
 */
export function SignIn({ back }: { back: string }) {
  const { t } = useI18n();
  useEffect(() => {
    void startSignIn(back).then((address) => window.location.replace(address));
  }, [back]);
  return <h1>{t.signingIn}</h1>;
}
