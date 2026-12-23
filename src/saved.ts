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
};
