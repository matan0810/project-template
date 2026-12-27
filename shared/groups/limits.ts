/** The limits of groups (SERVER.md, "Limits"). A project may lower them, and raises one with a reason. */
export const GROUP_LIMITS = {
  /** A nickname, and a group's name. */
  name: 40,
  members: 40,
  /** Those taken out are kept a while and count here, so a group cannot grow without end. */
  membersEver: 80,
  ownedByAccount: 10,
  /** Opened in a day, by everyone together. */
  openedInDay: 100,
  total: 2000,
  /** Someone out of the group can be brought back for this many days, and is then deleted for good. */
  removedDays: 365,
  /** The group's log. */
  logLines: 1000,
  logDays: 365,
  /** The newest lines the group's page lists. */
  logShown: 100,
  /** A request's body, in bytes. */
  body: 4096,
} as const;
