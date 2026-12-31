# Security

What there is to protect, what the site stores and talks to, and how each threat is answered.
Update it whenever any of these change (CLAUDE.md, section 4).

## What the site stores on a device

Every name starts with the repository's name and a colon (`src/saved.ts`), because the owner's
sites share one origin and so one storage.

| Name         | What                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------- |
| `language`   | The language chosen in the settings                                                           |
| `theme`      | Light or dark, once chosen; else the device decides                                           |
| `account`    | Signed in: the session's token, the first name, the account's code and whether it is an admin |
| `signIn`     | A sign-in under way: a random secret that proves it began in this browser                     |
| `errorsSent` | The errors this device already told the server, of one version                                |
| `counted`    | What this device already counted today                                                        |

A text typed in a form and not sent yet is kept in that tab alone (`sessionStorage`, `draft:<form>`), so a
session that ended does not lose it. It goes once sent, on signing out, or with the tab. An
invitation that was opened waits there too, until its person joins.

Every value read back is parsed and checked (`src/hooks/storage.ts`), never cast.

## What the server stores

For a site with a server (`worker/migrations/`); everything goes on time (`worker/src/cleanup.ts`).

| What                    | Holds                                                                                                                | Until                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Account                 | A keyed hash (HMAC-SHA256) of Google's id; when it was made and last used                                            | Deleted on request, or 8 years unused (an admin's stays)                                     |
| Session                 | The keyed hash of its token                                                                                          | Signing out, or a year                                                                       |
| Sign-in under way       | Keyed hashes, the PKCE verifier, the place to come back to, the browser's hashed secret                              | 10 minutes; its one-time code, 2                                                             |
| Daily limits            | How many errors, uses and reports came from everyone together, and how many reports from an account, by a keyed hash | The end of the day                                                                           |
| Errors on devices       | The cleaned message, its place in the code, the screen, version and browser; a count                                 | 90 days                                                                                      |
| Problems people told of | Up to 300 characters of their words, the screen, the version and the day; nothing of whose they are                  | Handled, or 90 days                                                                          |
| Failures of the server  | The address as the code writes it, with no id or query, and the error's class; a count                               | 90 days from the last                                                                        |
| Refusals                | For each day, how many requests passed a limit                                                                       | 30 days                                                                                      |
| Use                     | For each day and thing counted, how many devices                                                                     | 400 days                                                                                     |
| Group                   | Its name, when it was opened, and its invitation as a keyed hash and encrypted for its group alone                   | Deleted by its owner, or with the last account in it                                         |
| Member of a group       | A nickname, a role, when they joined, and the account, once there is one                                             | With the account; out of the group, a year later; or at once by the site's admin, on request |
| A group's log           | What was done, when, by whom and to whom, by members' ids alone; a deleted member's lines name nobody                | A year, or 1,000 lines a group; with the group                                               |
| Message to everyone     | What an admin wrote for all to read                                                                                  | The time chosen: up to 30 days                                                               |
| Admins' log             | What was done to the site, and when; never by whom, to whom, or a message's words                                    | A year, or 1,000 lines                                                                       |

## Hosts

The site talks to no host but its own, and its own Worker when `api` in `package.json` names one.
Signing in leaves the site for Google's page; no script of Google's runs here. The shared privacy page is on the site's own origin when
GitHub Pages serves both; it is read into a document where nothing runs, and only its words and a few plain elements are drawn. The Content Security Policy (`vite.config.ts`)
enforces it, and the browser test fails if any request leaves the site. A new host needs a
reason, a change to the policy and a line here.

## Threats and what answers them

| Threat                                      | Answer                                                                                                      | Checked by                                                                      |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Script injection (XSS)                      | Text is rendered as React text; CSP allows only the site's own files; Trusted Types on                      | e2e: CSP present, no violations                                                 |
| Tampered saved choices                      | Parsed and checked; a bad value means the default                                                           | unit (`storage.test.ts`)                                                        |
| Another site's saved values                 | Every saved name starts with the site's own                                                                 | unit (`saved.test.ts`), e2e                                                     |
| Someone else's account opened by a link     | A sign-in ends only in the browser that began it; the code works once, for two minutes                      | unit (`accounts.test.ts`)                                                       |
| A forged or replayed sign-in                | PKCE, a one-time state, a nonce, and every claim of Google's token checked                                  | unit (`accounts.test.ts`)                                                       |
| A leaked database                           | No name, email, address or token in it; hashes are keyed by a secret kept elsewhere                         | unit (`accounts.test.ts`, `uses.test.ts`)                                       |
| An admin address called by others           | The admin is checked before anything else                                                                   | unit (`app.test.ts`)                                                            |
| An attack through sign-in                   | An admin stops signing in for everyone else; whoever is in goes on                                          | unit (`accounts.test.ts`), e2e                                                  |
| A flood of errors, counts or sign-ins       | Limits by address and for everyone; bodies capped                                                           | unit (`errors.test.ts`, `uses.test.ts`, `accounts.test.ts`, `limits.test.ts`)   |
| Addresses gathered by the limits            | Cloudflare counts in memory, by a keyed hash, for a minute; the database holds none                         | unit (`rate.test.ts`)                                                           |
| A picture that is a page or a script        | Every stored one is held to its type by content; an SVG to nothing active                                   | unit (`images.test.ts`)                                                         |
| Personal details in an error                | Cleaned on the device and again on the server                                                               | unit (`errorReport.test.ts`, `errors.test.ts`)                                  |
| A report traced to who wrote it             | No account beside it, the day alone, its count under a hash of its own until the day ends                   | unit (`reports.test.ts`)                                                        |
| A stranger in a group                       | A group is not there for anyone outside it; joining needs a secret of 256 bits, which the owner can replace | unit (`groups/capabilities.test.ts`, `groups/members.test.ts`), e2e             |
| Someone doing more than their role may      | One table of action by role, checked before every act; an address not in it fails the test                  | unit (`groups/capabilities.test.ts`)                                            |
| An invitation read from a log or a database | It travels after `#` and in a header, leaves the address once opened, and is stored encrypted               | unit (`groups/members.test.ts`), e2e                                            |
| Two at the same moment                      | What was read is checked again in the write itself; the second is told                                      | unit (`groups/members.test.ts`, `groups/groups.test.ts`), `npm run worker:test` |
| A person who goes on in a record            | Logs hold ids and never nicknames, and the id goes with the member                                          | unit (`groups/forget.test.ts`)                                                  |
| Details in a public issue or log            | Alerts are made of fixed words and numbers alone                                                            | unit (`daily.test.ts`, `uptime.test.ts`)                                        |
| Personal details in a server failure        | Only the address in the code and the error's class are kept                                                 | unit (`failures.test.ts`)                                                       |
| A compromised dependency                    | Few runtime dependencies; `npm audit` blocks high advisories; no install scripts                            | CI                                                                              |
| A compromised workflow step                 | Read-only permissions by default; checkouts keep no token                                                   | review                                                                          |
| A forged release                            | Releases only from the deploy workflow; version, commit and date checked                                    | unit (`changelog.test.ts`)                                                      |

## Known limits, accepted

- GitHub Pages sends no headers, so the policy is a `<meta>` tag and cannot forbid framing. On Cloudflare the
  site sends it as a header, which does (`hosting.test.ts`).
- Every Pages project of an account shares one origin (`<account>.github.io`), and with it
  `localStorage`. Cloudflare, or a custom domain, gives the site an origin of its own.
- Limits by address are counted at each of Cloudflare's locations apart, and let a request through when the
  limiter itself fails: they slow a flood, and the daily limits stop it.
- Errors and counts are what devices say of themselves: someone could send made-up ones, within
  the limits.

## Repository settings

Set by the owner in the repository's settings on GitHub (README.md, "Starting a project"):
Dependabot alerts and security updates, secret scanning with push protection, CodeQL
default setup, a ruleset blocking force pushes and deletion on `{{PROD}}` and `dev`, and
read-only workflow permissions.

## Reporting

Open an issue on the repository, or tell the owner directly.
