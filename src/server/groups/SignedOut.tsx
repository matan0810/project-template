import { signInHref } from '../account';
import ui from '../ui.module.css';
import { useGroupI18n } from './useGroupI18n';

/** In place of what only someone signed in has; the sign-in comes back to `back`. */
export function SignedOut({ back }: { back: string }) {
  const { t, g } = useGroupI18n();
  return (
    <div className={ui.stack}>
      <p>{g.signIn}</p>
      <a className="button" href={signInHref(back)}>
        {t.signIn}
      </a>
    </div>
  );
}
