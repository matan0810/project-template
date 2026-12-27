import { DataError, num, shape, str, type Read } from './check.ts';

/**
 * A problem a person tells of in their own words, with the screen and the version it was on. It
 * holds nothing of whose it is: no account, no nickname, and the day alone, so that no time of it
 * can be set beside a time of theirs. The same checks run on both ends.
 */
export interface Report {
  words: string;
  /** The screen it was sent from, as `errorScreen` (src/server/errorReport.ts) names it. */
  screen: string;
  version: string;
}

/** One waiting on the admin's page. */
export interface AdminReport extends Report {
  id: number;
  /** `2026-12-27`, by UTC. */
  day: string;
}

/** Enough to say what happened, and short enough not to tell a story. */
export const REPORT_MAX = 300;
export const REPORT_BODY_MAX = 2048;
/** From one account a day, and from everyone together. */
export const REPORTS_PER_DAY = 5;
export const REPORTS_PER_DAY_IN_ALL = 100;
/** Deleted once handled, and in any case within this many days. */
export const REPORT_KEEP_DAYS = 90;
/** The newest the admin's page lists. */
export const ADMIN_REPORTS_MAX = 200;

/** Words as they are kept: single spaces, and no marks that hide or turn text around. */
export const cleanWords = (text: string): string =>
  text
    .replace(/\s+/g, ' ')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .trim();

const words: Read<string> = (value, path) => {
  const text = str({ max: REPORT_MAX })(value, path);
  if (!text || cleanWords(text) !== text) throw new DataError(path, 'not clean words');
  return text;
};
const parts = {
  words,
  screen: str({ pattern: /^[a-z][a-z-]{0,31}$/ }),
  version: str({ max: 20, pattern: /^\d+\.\d+\.\d+$/ }),
};
const readReport = shape<Report>(parts, {});

/** What `POST /reports` takes, or undefined for anything else. */
export function parseReport(value: unknown): Report | undefined {
  try {
    return readReport(value, '');
  } catch {
    return undefined;
  }
}

export const readAdminReport: Read<AdminReport> = shape<AdminReport>(
  {
    ...parts,
    id: num({ min: 1, max: Number.MAX_SAFE_INTEGER, int: true }),
    day: str({ pattern: /^\d{4}-\d\d-\d\d$/ }),
  },
  {},
);
