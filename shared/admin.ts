import { bool, DataError, list, num, shape, str, type Read } from './check.ts';
import { ADMIN_ERRORS_MAX, readAdminError, type AdminError } from './errorReport.ts';
import { ADMIN_REPORTS_MAX, readAdminReport, type AdminReport } from './reports.ts';
import { readAdminUse, USES, type AdminUse } from './usage.ts';

/** A failure of the server's own: the address as the code writes it and the kind of error. */
export interface AdminFailure {
  path: string;
  kind: string;
  count: number;
  lastAt: number;
}
/** The newest failures the page lists. */
export const ADMIN_FAILURES_MAX = 50;
/** A failure's row is kept this long from the last time it was met. */
export const FAILURE_KEEP_DAYS = 90;
/** A day's count of refusals is kept this long; the daily check reads yesterday's. */
export const REFUSAL_KEEP_DAYS = 30;

const whole = num({ min: 0, max: Number.MAX_SAFE_INTEGER, int: true });
const orNull =
  <T>(read: Read<T>): Read<T | null> =>
  (value, path) =>
    value === null ? null : read(value, path);
const oneOf =
  <T extends string | number>(allowed: readonly T[]): Read<T> =>
  (value, path) => {
    const found = allowed.find((one) => one === value);
    if (found === undefined) throw new DataError(path, 'not one of the list');
    return found;
  };
/** The value, or undefined for anything that is not one. */
const parsed =
  <T>(read: Read<T>) =>
  (value: unknown): T | undefined => {
    try {
      return read(value, '');
    } catch {
      return undefined;
    }
  };

/** A line to everyone at the top of the site: read at a glance, one line or two on a phone. */
export const MESSAGE_MAX = 120;
/** How long it can stay, in days. */
export const MESSAGE_DAYS = [1, 3, 7, 30] as const;
export type MessageDays = (typeof MESSAGE_DAYS)[number];

export interface SiteMessage {
  he: string;
  /** Null when there is none in English: everyone then reads the Hebrew one. */
  en: string | null;
}

/** Text as it is kept: one line, single spaces, and no marks that hide or turn text around. */
export const cleanLine = (text: string): string =>
  text
    .replace(/\s+/g, ' ')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .trim();

const line: Read<string> = (value, path) => {
  const text = str({ max: MESSAGE_MAX })(value, path);
  if (!text || cleanLine(text) !== text) throw new DataError(path, 'not a clean line');
  return text;
};
const words = { he: line, en: orNull(line) };

/** What `POST /admin/message` takes. */
export const parseNewMessage = parsed(
  shape<SiteMessage & { days: MessageDays }>({ ...words, days: oneOf(MESSAGE_DAYS) }, {}),
);
/** What the database keeps. */
export const parseMessage = parsed(shape<SiteMessage>(words, {}));
/** What `GET /site` answers, to anyone. */
export const parseSite = parsed(
  shape<{ message: SiteMessage | null }>({ message: orNull(shape<SiteMessage>(words, {})) }, {}),
);
/** What an admin may stop, each by itself. Whoever is in goes on, and an admin is never stopped. */
export const STOPS = [
  'sign-in',
  // groups:start
  'groups',
  // groups:end
] as const;
export type Stop = (typeof STOPS)[number];
/** What `POST /admin/pause` takes. */
export const parsePause = parsed(
  shape<{ what: Stop; paused: boolean }>({ what: oneOf(STOPS), paused: bool }, {}),
);

/**
 * What an admin can do to the site, as the log names it: the act and its time alone, never a
 * nickname, a member's id or whose account did it. A project adds its own.
 */
export const ADMIN_ACTS = [
  'message',
  'message-down',
  'stop',
  'resume',
  'error-done',
  'report-done',
  // groups:start
  'stop-groups',
  'resume-groups',
  'person',
  // groups:end
] as const;
export type AdminAct = (typeof ADMIN_ACTS)[number];
export interface AdminLogLine {
  id: number;
  at: number;
  act: AdminAct;
}
/** The newest lines the page lists. */
export const ADMIN_LOG_MAX = 50;
/** A line is kept for a year, and no more than this many are. */
export const LOG_KEEP_DAYS = 365;
export const LOG_KEEP_LINES = 1000;

/** What the admin's page shows (`GET /admin`): totals only, never a name. */
export interface AdminOverview {
  message: (SiteMessage & { until: number }) | null;
  /** What is stopped now, for all but the admins. */
  stopped: Stop[];
  accounts: number;
  // groups:start
  groups: number;
  // groups:end
  uses: AdminUse[];
  /** The server's version, and when it was deployed; null for one that was not (a local run). */
  version: string | null;
  deployedAt: number | null;
  /** The size of the database; null where the server cannot tell. */
  bytes: number | null;
  errors: AdminError[];
  reports: AdminReport[];
  failures: AdminFailure[];
  log: AdminLogLine[];
}

/** The Worker's answer, or undefined for anything else. */
export const parseAdminOverview = parsed(
  shape<AdminOverview>(
    {
      message: orNull(shape<SiteMessage & { until: number }>({ ...words, until: whole }, {})),
      stopped: list(oneOf(STOPS), { max: STOPS.length }),
      accounts: whole,
      // groups:start
      groups: whole,
      // groups:end
      uses: list(readAdminUse, { max: USES.length }),
      version: orNull(str({ max: 20, pattern: /^\d+\.\d+\.\d+$/ })),
      deployedAt: orNull(whole),
      bytes: orNull(whole),
      errors: list(readAdminError, { max: ADMIN_ERRORS_MAX }),
      reports: list(readAdminReport, { max: ADMIN_REPORTS_MAX }),
      failures: list(
        shape<AdminFailure>(
          { path: str({ max: 200 }), kind: str({ max: 40 }), count: whole, lastAt: whole },
          {},
        ),
        { max: ADMIN_FAILURES_MAX },
      ),
      log: list(shape<AdminLogLine>({ id: whole, at: whole, act: oneOf(ADMIN_ACTS) }, {}), {
        max: ADMIN_LOG_MAX,
      }),
    },
    {},
  ),
);
