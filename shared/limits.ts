/**
 * The limits of the server that a flood would meet first (SERVER.md, "Limits"). The Worker
 * enforces them, the site reads the ones it shows, and a test holds wrangler.jsonc to them.
 */

/**
 * How many requests Cloudflare's own rate limiters let through in a minute: from one address, or
 * for `WRITE_LIMITER` from one account. They count in memory and store nothing, so no trace of an
 * address is kept in the database, and a flood cannot use up the day's writes.
 */
export const LIMITER_SECONDS = 60;
export const PER_MINUTE = {
  /** What everyone is told, asked at every visit. */
  READ_LIMITER: 60,
  /** Sign-ins started, and codes traded for a session: each counted apart. */
  SIGN_IN_LIMITER: 10,
  ERROR_LIMITER: 10,
  /** A whole campus may share one address. */
  USE_LIMITER: 60,
  WRITE_LIMITER: 60,
  // groups:start
  /** Invitations shown, right or wrong. A family joins together, from one address. */
  INVITE_LIMITER: 30,
  // groups:end
} as const;
export type Limiter = keyof typeof PER_MINUTE;
