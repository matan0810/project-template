/** Why the Worker refuses something about a group: a closed list, which the site turns into words. */
export const REFUSALS = {
  'bad-request': 400,
  'confirm-wrong': 400,
  forbidden: 403,
  'invite-wrong': 403,
  'not-found': 404,
  /** What was changed is no longer what the request was made on (SERVER.md, "Requests"). */
  changed: 409,
  'name-taken': 409,
  'group-full': 409,
  'too-many': 409,
  'owner-stays': 409,
  /** An admin of the site stopped new groups. */
  stopped: 409,
  'service-full': 503,
} as const;
export type Refusal = keyof typeof REFUSALS;
export const isRefusal = (value: unknown): value is Refusal =>
  typeof value === 'string' && Object.hasOwn(REFUSALS, value);
