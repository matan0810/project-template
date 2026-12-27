/**
 * The names the site saves under on the device. Every one starts with the repository's name:
 * all of the owner's sites share one origin (matan0810.github.io) and so one storage, and a
 * bare name like `theme` would be another site's as well. A name that changes loses what
 * people saved, so it changes only with code that moves the old value.
 */
export const SAVED_PREFIX = `${__SITE_NAME__}:`;

const saved = (name: string) => `${SAVED_PREFIX}${name}`;

export const SAVED = {
  language: saved('language'),
  /** Also read by public/theme-init.js, through its tag (vite.config.ts). */
  theme: saved('theme'),
  // server:start
  /** The signed-in account on this device: its session and first name (src/server/). */
  account: saved('account'),
  /** A sign-in under way: the secret that proves it began in this browser. */
  signIn: saved('signIn'),
  /** The errors this device already told the server, so each is counted once. */
  errorsSent: saved('errorsSent'),
  /** What this device already counted today, so each is counted once. */
  counted: saved('counted'),
  /** What was typed and not sent yet, form by form: in this tab alone (src/server/draft.ts). */
  draft: saved('draft'),
  // server:end
};
