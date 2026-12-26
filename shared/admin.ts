import { list, num, shape, str, type Read } from './check.ts';
import { ADMIN_ERRORS_MAX, readAdminError, type AdminError } from './errorReport.ts';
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
const readFailure: Read<AdminFailure> = shape<AdminFailure>(
  { path: str({ max: 200 }), kind: str({ max: 40 }), count: whole, lastAt: whole },
  {},
);

/** What the admin's page shows (`GET /admin`). */
export interface AdminOverview {
  errors: AdminError[];
  failures: AdminFailure[];
  uses: AdminUse[];
}

const read = shape<AdminOverview>(
  {
    errors: list(readAdminError, { max: ADMIN_ERRORS_MAX }),
    failures: list(readFailure, { max: ADMIN_FAILURES_MAX }),
    uses: list(readAdminUse, { max: USES.length }),
  },
  {},
);

/** The Worker's answer, or undefined for anything else. */
export function parseAdminOverview(value: unknown): AdminOverview | undefined {
  try {
    return read(value, '');
  } catch {
    return undefined;
  }
}
