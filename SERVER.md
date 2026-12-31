# Server standard

For every project that has a server: where it runs, how it is built, how people are known and
what they may do, how it is watched, and how it is tested. A project without a server ignores
this file. A project with one follows it, and records its own choices in `CLAUDE.md`
(section 13) and `SECURITY.md`.

Status: decided by the owner on 2026-11-27. Every server goes to **Cloudflare** (part 1).
Sign-in is one method on every site, Google through the site's own Worker (part 2, "Sign-in",
the owner, 2026-12-20); a site with no accounts has none.

**Generic and flexible.** The standard fixes the shape, not the numbers:

- The limits, the roles' capabilities, the phases and the usage warnings are configuration
  in each project's `shared/`, with the defaults below.
- Who someone is comes from one sign-in, the same on every site; what they may do is the
  site's own.
- Storage sits behind a thin interface of our own.

A project adds what it needs without forking the rest.

Built on these professional references:

- **OWASP ASVS 5.0** (Application Security Verification Standard): the chapters on
  authentication, session management, authorization, OAuth and OIDC, API and web service,
  validation and business logic, and security logging.
- **OWASP cheat sheets** on authorization, session management, logging and mass assignment.
- **NIST SP 800-63B** (digital identity: authenticators, sessions, recovery).
- **NIST RBAC** (role-based access control) and the principle of least privilege.
- **RFC 9700** (OAuth 2.0 Security Best Current Practice) with **RFC 7636** (PKCE), and
  **OpenID Connect Core**.
- **GDPR article 5** (data minimisation and storage limitation).
- The group model of products people already know: WhatsApp and Discord (an owner, admins,
  invite links that can be revoked, an admin log).

## Part 1. One platform for every server

### The candidates

| Need                                 | Cloudflare (Workers, D1, Durable Objects, KV) | Firebase (Firestore, Auth)              | Render (Node)              |
| ------------------------------------ | --------------------------------------------- | --------------------------------------- | -------------------------- |
| Code of our own on the server        | Yes, TypeScript, tested like the site         | Only on the paid plan (Cloud Functions) | Yes                        |
| Live rooms (a game, live mode)       | Durable Objects with WebSockets               | Live queries, but no referee of our own | WebSockets                 |
| Awake on the free plan               | Always                                        | Always                                  | Sleeps; about 30 s to wake |
| Sign-in with Google                  | Our own code (about a day's work)             | Built in                                | Our own code               |
| Works with no reception, syncs later | Our own code                                  | Built in                                | Our own code               |
| Used when this was decided           | OnAir (`live-video`)                          | family-bingo                            | kavoom                     |

### The drawbacks, side by side

Cloudflare's drawbacks, each compared with the other two, and how much each one costs us in
practice.

| #   | Point                      | Cloudflare                                                                                            | Firebase                                                               | Render                                                                    | What it costs us                                                                                                                                                                                                              |
| --- | -------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | The runtime                | Workers: web standards (`fetch`, Web Crypto, WebSocket), with only part of Node's API                 | No server code of our own on the free plan; the rules language instead | Full Node                                                                 | **Little.** Our code is TypeScript on web standards anyway. What changes: a package built on Node internals (kavoom's `ws`) gives way to the platform's WebSocket, and tests run in the Workers runtime (one dev dependency). |
| 2   | CPU per request            | 10 ms on the free plan (waiting on the network is free)                                               | The rules may read at most 10 documents per request                    | A tenth of a CPU, shared, and asleep when idle                            | **None for us**: checks, scores and database work take about a millisecond. Drawing images per request is ruled out; images are drawn ahead of time.                                                                          |
| 3   | Free daily caps            | 100,000 requests; D1 reads and writes by quota                                                        | 50,000 reads, 20,000 writes, 20,000 deletes, 1 GiB stored              | 750 hours a month for all services together; sleeps after 15 idle minutes | **None at our size**, and the usage warnings say early if that changes.                                                                                                                                                       |
| 4   | The database               | D1 (SQLite): relational, 5 GB free in all and 500 MB a database, batches instead of long transactions | Firestore: documents, no joins                                         | None free that lasts (its free Postgres expires after 30 days)            | **None**: our data is small and relational.                                                                                                                                                                                   |
| 5   | Lock-in                    | Medium: D1 and Durable Objects are its own                                                            | High: the SDK and the rules spread through the client                  | Low for the code, but a database still has to come from elsewhere         | **Little**, with storage behind our own thin interface.                                                                                                                                                                       |
| 6   | What is built in           | Nothing for accounts or offline                                                                       | Accounts (Google too), offline, live queries                           | Nothing                                                                   | **Some**: Google sign-in is about a day's work, written once in the template and reused. Offline is not needed (the owner, 2026-11-27).                                                                                       |
| 7   | One account for everything | A token per project, limited to its resources; two-factor sign-in                                     | The same                                                               | The same                                                                  | **None**: the same for any host.                                                                                                                                                                                              |
| 8   | Logs                       | Short on the free plan                                                                                | Short                                                                  | Short                                                                     | **None**: what matters (audit, usage) we keep in our own database.                                                                                                                                                            |

**The decision: Cloudflare** (the owner, 2026-11-27). It is the only one of the three that runs
our own code, holds live rooms and stays awake for free. Where it costs us, it costs little and
once.

### Offline play

Firebase keeps a copy of the game on the phone, so family-bingo opens with no reception and a
cell marked in a tunnel is sent later. The owner decided that this is not needed (2026-11-27),
so family-bingo moves to Cloudflare too. A project that ever needs offline play adds a local
copy and a queue of pending changes; that is not part of this standard.

### The servers today

All of them are on Cloudflare.

| Project                             | What runs there                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------------- |
| OnAir (`live-video`)                | A Worker with D1 and KV; the site on GitHub Pages                                           |
| Douze (`douze`)                     | A Worker with D1; the site on GitHub Pages                                                  |
| KAVOOM (`kavoom`)                   | One Worker that serves the site too; each room is a Durable Object, in memory only          |
| Family bingo (`family-bingo`)       | A Worker with D1, and a Durable Object for the live game; the site on GitHub Pages          |
| Hall of Fame (`fantazy-statistics`) | A Worker with D1; the site on Workers static assets, at an address and an origin of its own |

### What the template already has

A working server, tested, for a project to build on: the sign-in of part 2 on both sides, the
account's deletion, sessions, the rate limits, the deletions on time, errors from visitors'
devices, the server's own failures, daily counts of use, the daily warnings (below), the admin's page (part 2), the first migration, the tests and the
deploy. A project adds its own tables, endpoints and roles.

Not there, because only some projects need them: live rooms (Durable Objects), the phases of
a game (part 2), and the sync of
a person's data between devices. **A backup of the database** is not there either, and is an open
question on every site: Cloudflare's D1 can go back in time for a limited number of days, and
nothing is kept outside it.

A new table that holds something of a person's refers to `users`, and gets its line in
`forgetUsers` (`worker/src/me.ts`); a test fails without it. A new kind of thing stored gets its
time to go in `worker/src/cleanup.ts`, its line in `SECURITY.md` and its words on the privacy page.

### How a server project is laid out

- `worker/`: the Worker (`wrangler.jsonc`, `src/`), one module per group of endpoints, and a
  Durable Object class per kind of live room.
- `shared/`: what the site and the Worker both use. It holds the types, the parsing and checks
  of every value, the limits, the capability table (part 2) and the rules of the game. No DOM
  and no Worker APIs, so a value is checked by the same code on both ends.
- `worker/migrations/`: D1 schema migrations, numbered and append-only; each one tested on a
  copy of the previous schema.
- **Deploy:** `.github/workflows/deploy-worker.yml` runs the checks, applies the migrations,
  then `wrangler deploy`. It deploys from the production branch only, after the site's checks
  pass, and skips politely until the secrets exist. Rollback is the previous deploy in the
  Cloudflare dashboard (a phone is enough).
- **Secrets:** a Cloudflare account API token of the project's own (part 2, "What the owner sets
  up"), and the account id, are kept in the repository's secrets. Runtime secrets are set
  with `wrangler secret`. Nothing is in the repository.
- **The site** is on GitHub Pages, or on Cloudflare too, as Workers static assets, still free. Which of the two is
  asked of the owner, and is set in one place: `homepage` in `package.json`. An address of
  `https://<site>.mey-apps.workers.dev` builds for the top of the address, adds the headers a page cannot set for
  itself (`frame-ancestors` among them) and deploys with `hosting/wrangler.jsonc`, whose `name` is the address's first
  word. There the site has an origin of its own, so no other site reads what it saves. It needs the two Cloudflare
  secrets (part 2), and the first deploy a token with Workers → Admin. A site that moves there after it was released
  leaves a page at its old address that sends people on: the working example is `hosting/moved/` in
  `matan0810/fantazy-statistics`. The CSP's `connect-src` gains the Worker's host, and only
  that; `SECURITY.md` lists it with the reason.

### Watching usage: warnings before trouble

In the template, for every site with a server: `.github/workflows/daily.yml` runs `scripts/failures.ts` and
`scripts/usage.ts` once a day. They read the database and Cloudflare's own numbers with the account token the
deploy uses, and open a GitHub issue for what was not told before. The owner gets it as a GitHub notification
on the phone; no email service is needed.

**An alert holds fixed words and numbers alone** (the owner, 2026-12-26), the weekly check that the site is up
too: the repository is public, and so are its issues and its workflow logs. No address, no id, no name and no
text of an error; `scripts/watch.ts` refuses to make an alert with anything but numbers in it, and tests check it.
What failed is read on the admin's page.

| Measure                       | Warn at                                     | Hard limit (part 2)                |
| ----------------------------- | ------------------------------------------- | ---------------------------------- |
| Groups in all                 | 100, 250, 500, 1,000, 1,500, then every 100 | 2,000: new groups refused          |
| Members in all                | 1,000, 5,000, 10,000                        | none                               |
| Requests yesterday            | 50% and 80% of the daily cap                | Cloudflare's cap                   |
| D1 reads or writes yesterday  | 50% and 80% of the daily quota              | Cloudflare's quota                 |
| Database size                 | 50% and 80% of 500 MB                       | 500 MB a database on the free plan |
| Refusals for limits yesterday | 100 (someone may be abusing it)             | none                               |

A line of the database's size is told once. One of a day's numbers is told again only a month later, once its
issue is closed. The free plan's numbers are in `shared/free.ts`, and the lines in `scripts/usage.ts`. The lines
for groups and members go with the groups (`npm run no-groups`).

## Part 2. People and access

### Principles

1. **The server is the only judge** (ASVS: authorization). The site hides what a person may
   not do; only the server decides. Every rule is enforced on the server and has a test that
   it refuses.
2. **Deny by default; least privilege** (NIST RBAC). An action states which roles may do it;
   anything not stated is refused.
3. **One table of capabilities** (role × action), in `shared/`. The Worker checks it, the
   site reads it to hide buttons, and a test walks every cell, allowed and refused.
4. **Least knowledge** (GDPR article 5). Store a display name and what the game needs. Store
   an email only if a feature needs it and the owner agreed. Delete what is no longer needed.
5. **Secrets never stored or logged in clear** (ASVS: session management, cryptography). Only
   their hashes are kept. They never go in an address's path or query, or in an error message.
6. **Every limit written down,** in `shared/` and tested.
7. **Proportionate.** A game among friends does not carry a bank's machinery: a site takes
   what it needs of what follows, and sign-in only if it has accounts.
8. **Generic.** The capability table, the phases and the limits are each project's
   configuration. Who someone is comes from one place, the sign-in below, the same on every
   site.

### Roles

| Role       | Who                                    | May                                                                                                                               |
| ---------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Owner**  | Whoever created the group; exactly one | Everything an admin may; name and remove admins; rotate the invite; delete the group                                              |
| **Admin**  | Named by the owner                     | The group's name, settings and results; share the invite; drive live moments; free a name; take a player out; add one by nickname |
| **Member** | Joined with the invite                 | Their own entries; read what the phase allows                                                                                     |

Rules:

- The owner can never be removed or demoted by anyone else.
- There is no handing over between members (the owner, 2026-12-26): whoever opened a group others are in
  deletes it before deleting their account.
- A group whose owner's account is deleted for being idle passes by itself to an admin, the first who
  joined; with none, to another member with an account, at random; with nobody else signed in it is deleted.
- An admin frees a name or takes a player out; only the owner does either to an admin. What happens to
  the entries is the project's rule, and the question before the act says it.
- A name is claimed in one statement that holds only while nobody has it (`… AND account_id IS NULL`), and
  the answer looks at what was written. Of two people at the same moment the second gets `409`. The same
  goes for two people taking one new name.
- An admin can add someone who has not signed in, by a nickname and nothing else: no email, no phone, no
  detail about them. The place waits for its person, who chooses it when they come in with the invitation.
- The interface asks for a _nickname_ (כינוי), never a "name", so that nobody is led to write their full
  name.
- Someone who goes is in one of two states (the owner, 2026-12-26), and a project says in its `DESIGN.md`
  which act leads to which:
  - **Left by their own choice, and in sight still:** the nickname and entries stay in the group's history for as
    long as the group does, also when they delete their account later.
  - **Taken out and hidden** (a soft delete): always with `removed_at` in the row, and deleted for good by
    `cleanup.ts` once the project's time is up. Bringing them back clears it.
- The site's admin can delete either of them for good at once, for a request that comes by email, and also
  someone who never signed in: found by the group's name and the nickname, both in full, with no list of groups and
  none of what anyone wrote. A place in past games and a line in the log stay, without the name. The working
  example is `worker/src/groups/people.ts`.
- The page of privacy says what stays, for how long, and how to ask for removal.

The template has all of it: `shared/groups/`, `worker/src/groups/`, `src/server/groups/`, and the tests in
`worker/test/groups/`. In it, whoever leaves and whoever is taken out are both hidden, and deleted after a year; a
project with entries that must stay in sight says so in its `DESIGN.md`. A site without groups runs
`npm run no-groups`, once.

### Sign-in: one method for every site (the owner, 2026-12-20)

Every site of the owner that knows who someone is signs them in the same way, and only this
way: **Google, through the site's own Worker.** A site that needs no accounts (one small
trusted group, nothing to lose) has none: an invite link and a name, nothing more. There is no
middle level and no per-device token. Pastpaper (`question-index`) and Douze (`euro-rank`)
follow it; a new site copies it. Each site has its own Worker, database and sign-in; none
depends on another's.

**The flow** (OpenID Connect's authorization-code flow with PKCE, RFC 7636 and RFC 9700; no
script of Google's ever runs on a site, so the Content Security Policy stays closed):

1. The site keeps a random 256-bit secret on the device and sends the browser to
   `GET <worker>/auth/google?back=<a hash path of the site>&device=<the secret's SHA-256>`.
   A start without a well-formed `device` is refused.
   `back` must be a path of the site's own hash addresses (no host, no `//`); the Worker sends
   people only to its `SITE_URL`.
2. The Worker keeps a one-time `state` (as its keyed hash), the PKCE verifier, `device` and `back` for
   ten minutes, and sends the browser to Google with `state`, `nonce`, the S256 challenge,
   `prompt=select_account` and the scopes `openid profile`. A site asks for `email` only when
   a feature needs to recognise a named person (the owner of a seeded group), and then never
   stores it on the account.
3. Google returns to `GET <worker>/auth/google/callback`. The Worker takes the state once,
   exchanges the code (with the client secret and the verifier) at Google's token endpoint,
   and checks the ID token: issuer, audience, expiry, `nonce`, and `email_verified` when it
   asked for the email. Received straight from Google over TLS, its signature need not be
   checked (OpenID Connect Core 3.1.3.7). Google has eight seconds to answer: when it does not, the person goes back
   to the site, which says so, and is not left on the Worker's address.
4. The Worker makes or finds the account and sends the browser to
   `<SITE_URL>#/signed-in/<code>`: a one-time code, valid two minutes and kept with
   `device`. **The session token never travels in an address.**
5. The site posts the code and the secret to `POST /auth/session`. The Worker answers only when
   the secret's hash is the code's `device`, so a link holding someone else's code signs nobody
   in to that person's account; the site then drops the secret. It gets the session: a 256-bit token, the
   first name Google gave (for the device's greeting only) and `back`. It keeps them in
   `localStorage` under `<site>:account`, and sends the token as `Authorization: Bearer` (never
   a cookie, so no CSRF).
6. `DELETE /auth/session` signs out (the session goes, the account stays). `GET /me` says who
   the account is (its code, below). `DELETE /me` deletes the account and everything it has,
   in one batch.

**What is kept about a person, and how** (GDPR article 5: least knowledge):

- **The account** is `HMAC-SHA256(ACCOUNT_PEPPER, "google:" + sub)`, with when it was made and
  when it was last used. No name, no email, no picture. A name people see in a site (a member
  of a group) is one they typed there, the site's own data.
- **Every hash of something about a person** goes through the same keyed HMAC: session tokens,
  states, one-time codes, the internet address handed to a rate limiter. A bare SHA-256 of an
  address or of Google's id could be reversed by trying them all.
- **The pepper** is the Worker secret `ACCOUNT_PEPPER`, made by the deploy the first time
  (48 random bytes) and never replaced: a new one would make every account unreachable. It
  lives only in Cloudflare. Without it (shorter than 32 characters), the Worker refuses to
  sign anyone in, rather than hash weakly.
- **Sessions** last a year from sign-in; signing out deletes one at once. Every signed-in call
  marks the account as used.
- **The account's code** (the first 12 hex characters of its id, as `xxxx-xxxx-xxxx`) is how a
  person tells the owner who they are. It opens nothing by itself.

**Deletion on time.** The Worker's schedule (`triggers.crons` in `wrangler.jsonc`, every ten
minutes) deletes what has had its time, so nothing waits for a request or a person: expired
sessions, sign-ins under way after ten minutes, one-time codes after two, the daily limits' sums
when their day ends, and an account unused for 8 years with all it has (the owner,
2026-12-26). The privacy page alone says so (the owner, 2026-12-31): the settings have no line about it, and nobody is warned, since no email is kept. Only the
accounts `ADMIN_USERS` names are never deleted that way. A site's `DESIGN.md` says what else goes with an
account; what happens to its groups is under "Roles".

**On the site:** a sign-in button, the signed-in name with "sign out", "delete my account" in
the settings, and a link to the privacy page (what is kept, for how long, how to delete it) in
the footer: the shared one below, or a large site's own.

**Deleting an account, the same on every site** (the owner, 2026-12-25). The working example is
`src/server/DeleteAccount.tsx`:

1. _Delete account_ is the last thing in the account's settings, red, and apart from the rest.
2. A window says what is deleted, what stays, and that it cannot be undone. Both lists are the site's own and
   are checked against the code: a change to what `DELETE /me` leaves changes them too. A line of a group's log
   left with nobody in it is nothing of the person's, and is not mentioned (the owner, 2026-12-27).
3. Cancel has the focus. The red button stays off until the word is typed (מחיקה, _delete_); spaces around it
   and capitals do not matter.
4. It is done at once, in one batch on the server, and every device is signed out. When it did not work nothing
   is deleted, and the window says so. When the session had already ended (401), it says to sign in again.
5. Then the site says _The account was deleted_.
6. The owner of a group others are in deletes the group first ("Roles").

The account's id is a keyed hash of Google's, so whoever deletes and signs in again has the same code, and an
admin is an admin again: the window promises nothing else.

**The privacy page carries no date** (the owner, 2026-12-27): nothing to keep up on every edit; what changed is in
the git history.

**The shared privacy page opens in a window of the site** (the owner, 2026-12-31). The link keeps the page's full
address in an `<a>`, so copying it, opening it in a new tab, and Google's review of the sign-in all get the page
itself; a plain tap opens it in a window. The window reads the page from the site's own origin, so the text stays
in one place, with no frame and no outside host, and where it cannot be read the window offers the link. In the
template it is `src/server/privacy/`. A site with an origin of its own cannot read it so, and keeps
the plain link. Not checked yet: whether Google's reviewer accepts a tap that opens a window. The link is in
the footer, once on a page: on _About_, and in the settings where they have one, it is a row there, and the footer leaves it out. The Content Security
Policy needs no `frame-src` for it.

**Admins**, where a site has any beyond its groups' own roles: the account codes in the
repository's Actions variable `ADMIN_USERS` (not a secret: a code opens nothing), checked by
every admin route before anything else.

**What the owner sets up, once, in a browser:**

1. **One Google Cloud project for the owner's sites,** except the large ones (below), named after the owner's apps (`Mey Apps`), whose
   consent screen (Google Auth Platform → Branding) shows that name, a support email, and only
   the basic scopes; published (Audience → Publish app). The basic scopes need no review.
2. **One OAuth client per site** in it (Clients → Create client → Web application), named after
   the site, with one redirect address: `https://<site>-api.mey-apps.workers.dev/auth/google/callback`.
   A client per site keeps each secret separate: revoking one touches no other site.
3. **One Cloudflare account API token per repository** (Manage account → Account API tokens),
   never a user token (My Profile → API Tokens, `cfut_`). An account token belongs to the
   account, not to a login, is limited to it, and starts with `cfat_`, which leak scanners
   recognise.
   - Every repository that talks to Cloudflare has its own, a repository that only publishes
     data to another's database included: revoking one stops no other.
   - The token's name is the repository's name, exactly, so the list says where each one is
     kept. A repository that is renamed has its token renamed with it (Edit, not Roll: the
     value and the secret stay).
   - Only the permissions its workflows use: Workers → Editor and D1 → Edit for a site with a
     server; Account Analytics → Read where a workflow measures the daily usage; D1 → Edit alone
     for one that only publishes data. Not the "Edit Cloudflare Workers" card, which adds about
     ten more, nor Workers Scripts, which Cloudflare marks as legacy.
   - Editor updates a Worker but cannot create one: a new project's first deploy needs
     Workers → Admin, lowered to Editor once it has passed.
   - Replacing a token: make the new one, update the secret, run every workflow that uses it,
     and only then delete the old one.
4. **In each site's repository** (Settings → Secrets and variables → Actions): the secrets
   `CLOUDFLARE_API_TOKEN` (that token), `CLOUDFLARE_ACCOUNT_ID`, `GOOGLE_CLIENT_ID` and
   `GOOGLE_CLIENT_SECRET`. Each deploy hands the Google pair to the Worker as its secrets and
   makes `ACCOUNT_PEPPER` if the Worker has none; if it cannot read the Worker's list of
   secrets, it fails instead. Without the Google pair, sign-in answers that it is unavailable
   and the rest of the site works.

**One home page and one privacy page for the shared project.** The Branding page takes one of
each, for all the sites together. Google wants the home page public, saying what the app does,
and linking to the privacy policy, which is on the same domain. So they are not one site's
pages but the owner's central ones: `https://matan0810.github.io/` (what Mey Apps is, and its
sites) and `https://matan0810.github.io/privacy.html` (what signing in keeps, the same on every
site, and a section for what each site keeps beyond it), plain files with no `#` in the address,
from the repository `matan0810.github.io`. A new site with a wide
audience is added to the home page (one made for a single group is not), and a site with
sign-in gets its section on the privacy page and only links to it: a second page of its own would be
a second source (the owner, 2026-12-24). A change to what a site keeps, or for how long, changes
its section too.

**A large site stands alone** (the owner, 2026-12-24). A site important enough has a Google Cloud
project of its own, with its own consent screen, home page and privacy page, and the shared privacy
page says it does not cover it. Today these are Pastpaper and OnAir. Which site is large is the
owner's decision: ask before setting up sign-in. Everything else here is the same for it. Which
of the two pages a site leads to is `privacy` in `package.json`: `shared` unless it is changed to `own`, which shows
the page in `src/server/privacy/OwnPrivacy.tsx` with the words of `src/i18n/privacy.ts`. Only the one that is chosen is
in the build.

**Brand verification, later and once.** Until Google verifies the brand, its screen shows the
address people return to (`mey-apps.workers.dev`) instead of the name `Mey Apps`; sign-in works
all the same. It needs the two pages above and the owner's domains proven in Google Search
Console, by the Google account that owns the project (`matan0810.github.io` by a file the site
serves). Whether Google accepts `github.io` and `workers.dev` names is to be checked; if not,
it takes a domain of the owner's own. No logo is uploaded before then.

**The known limit, the same on every site:** all the owner's sites on GitHub Pages share the
origin `matan0810.github.io`, and with it `localStorage`. A script that got into one could read
another's session. A site served by Cloudflare has an origin of its own already (part 1); for the
rest, the answer is a domain of the owner's own, with each site on its own subdomain; it costs
money, so it waits for the owner's yes.

### Invites

Like WhatsApp or Discord:

- The secret goes after `#`, so it never reaches a server log, and the site sends it in a
  header.
- Every admin can share the link at any time, from any device (the owner, 2026-12-26). So beside the hash that
  a join is checked against, the secret is kept encrypted: AES-GCM with a new random nonce each time, and a key
  derived for each group from the Worker's pepper. The database alone opens nothing, and a deleted group
  leaves no link. The working example is `worker/src/groups/invites.ts`.
- The secret leaves the address once the link is opened, so it is not in the browser's history nor in the way
  back from the sign-in, which passes through the server. It waits in the tab (`src/server/groups/JoinScreen.tsx`).
- Only the owner makes a new link, and the old one stops working at once; the members already in stay in.
- A link does not expire and has no maximum of uses unless a project needs it.
- An optional "an admin approves each new member" is off by default for friends.

### Phases and secrecy (ASVS: validation and business logic)

- What a member may read depends on the game's phase, decided on the server. Hidden entries are
  not sent at all, not merely hidden on the screen.
- Times come from the server's clock, never the client's. A lock time (the start of a show) is
  stored with the season and checked on every write.

### Requests (ASVS: API and web service)

- CORS allows the site's own origin only.
- Request bodies are JSON only and said to be (`Content-Type`, else `415`), so no other page can send one
  without the browser asking first; with a size cap, and parsed by `shared/`.
- An unknown field is refused, not ignored (OWASP: mass assignment).
- Every id and country is checked against a closed list, and every length and number is capped.
- Errors say what was wrong in general terms: no stack, no data, no hint that a secret was
  close.
- Rate limits answer with `429` and a `Retry-After` header, which CORS exposes to the site.
- A limit by address or by account is Cloudflare's own rate limiter (`ratelimits` in `wrangler.jsonc`, the
  owner, 2026-12-27): it counts in memory for a minute, by a keyed hash, and stores nothing, so the database
  gathers no trace of addresses and a flood cannot use up its writes. The numbers are in `shared/limits.ts`, and a
  test holds the deployed ones to them. What anyone may send and is written down also has a daily limit for
  everyone together, a plain sum in the database.
- A save made on something that changed meanwhile is refused with `409`: the request says what it was made on
  (`from`), and the site shows what is there now and keeps what was typed, to be saved over it knowingly. The working example is the group's name:
  `renameGroup` in `worker/src/groups/groups.ts` and `src/server/groups/GroupName.tsx`.

### Limits (defaults; a project may lower them, and raises one only with a reason)

| What                                          | Limit                                                                   |
| --------------------------------------------- | ----------------------------------------------------------------------- |
| Request body                                  | 32 KB                                                                   |
| Names (member, group)                         | 1 to 40 characters, cleaned of control and direction marks              |
| Members in a group                            | 40                                                                      |
| Groups one account owns                       | 10                                                                      |
| Sign-ins started from one address             | 10 a minute                                                             |
| Groups in all                                 | 2,000, with the warnings of part 1                                      |
| Writes from one account                       | 60 a minute                                                             |
| Invitations shown from one address            | 30 a minute (a family joins from one home; a secret is 256 random bits) |
| Groups opened in a day, by everyone           | 100                                                                     |
| Those out of a group, kept to be brought back | 1 year, and 80 nicknames in a group with those in it                    |
| Live room connections                         | 50 per group                                                            |
| Each log                                      | 1,000 entries (the group's: per group), or 1 year                       |

### Two logs, kept apart (OWASP: logging)

**The group's log,** for its owner and admins:

- **What is appended:** joins, nicknames claimed or freed, role changes, a new invite link, people added or
  taken out, a group that passed on, and the settings a project adds. Each entry records who, what and when.
- Who is a member's id, never a nickname: the site shows the nickname the member has now. Once the member is
  deleted the line stays with no id and no nickname.
- The group's log goes with the group.

**The site admin's log,** on the admin's page (the owner, 2026-12-27):

- The act and its time, and nothing else: no nickname, no member's or group's id, no account code, not even of
  the admin who did it. Someone deleted on request must not go on in the record of the deletion.

In both, a secret, a token, a message's words and the content of a hidden entry are never recorded, and nobody
edits them.

### Errors and use

- **Errors on visitors' devices** (`POST /errors`, `shared/errorReport.ts`): the message cleaned of
  anything that may be a person's (quoted text, addresses, long numbers), the file and place in
  it, the screen, the version and the kind of browser. One row per error, counted by device, 90
  days. Errors that are not the site's (the network, an extension, a browser too old, a page
  the browser translated) are not sent, so what arrives is worth reading.
- **Use** (`POST /uses`, `shared/usage.ts`): a closed list of things, each told once a day by a
  device and kept as a day's sum, 400 days. No identifier and no session goes with it; a browser that
  asks not to be followed, and the admin, are not counted. A project adds only what answers a
  question the owner has.
- **Problems people tell of** (`POST /reports`, `shared/reports.ts`, the owner, 2026-12-27): up to 300 characters
  of their own words, with the name of the screen and the version. From someone signed in only, five a day, and
  a note beside the field asks for nothing personal and says that nobody can be answered. The report has no
  link to the account: none is written beside it, it holds the day and not the time, and the count of an
  account's day is a keyed hash in another table that ends with the day. So deleting an account cannot find its
  reports, and the window that deletes says they stay. Deleted once handled, and in any case within 90 days. Whether
  a site has it is asked of the owner (README.md, "Starting a project").
- **Failures of the server** (`worker/src/failures.ts`): the address as the code writes it
  (`/admin/errors/:id`) and the error's class, counted, for 90 days after the last one. Never an id, a query, a
  message or who met it.
- Requests refused for passing a limit: a day's sum, 30 days.
- All but the refusals are read on the admin's page (below), and the privacy page names errors and use.

### The admin's page: one for every site with a server (the owner, 2026-12-25)

What the site's owner needs to look after it from a phone, in this order. Only an account named in
`ADMIN_USERS` sees it or its link, and each address behind it checks that first.

1. **What waits for the admin:** the problems people told of, and what the project itself needs (results to
   enter, say), if anything.
2. **The site in numbers:** one small card, not a card for each number: a line for the site (groups,
   accounts) and a line for what is on now. Sums of everything together and nothing else: never a name, a
   list of groups or accounts, nor who is in which group.
3. **A message to everyone:** one line of up to 120 characters at the top of the site, in Hebrew and,
   if wanted, in English, for a day, 3, 7 or 30. It goes by itself, and can be taken down sooner.
4. **Health:** the versions of the site and of the server and when each was published, how much of the
   free database is used, and the errors on the server and on visitors' devices, or that there were none.
5. **The admin's log:** what was done here and when, newest first, opened by a button (above, "Two logs").
6. **Dangerous actions,** folded away and marked in red, each with what it does and what goes on as usual:
   stopping new groups, and stopping sign-in. Whoever is signed in goes on, and an admin can always sign in.
   A group is never handed over from here: it passes on by itself ("Roles").

Everything done here is written to the log. A site leaves out only what it has nothing for.

The template has all of it: `src/server/admin/`, `shared/admin.ts`, `worker/src/{admin,site,adminLog}.ts`. A project adds what it needs first on the page, its own
totals and its own acts.

### When the owner is away

Another person can take over what needs one: a second admin (their account code, after a comma,
in `ADMIN_USERS`, then Deploy Worker is run), and for rollbacks and releases a collaborator on the
repository. Nothing is set up until the owner picks someone.

### Leaving, deleting, exporting

- A member can leave. Their entries go with them, or stay under their name or "a former player" if a
  finished season needs them.
- The owner of a group others are in cannot leave it, or delete their account before deleting it, and the
  refusal says so.
- The owner can delete the group after typing its name. Everything goes, at once.
- Everyone can take the group's data home (`CLAUDE.md`, section 5, "Taking the data home").

### Testing

- **The capability matrix:** every role × every action, allowed and refused, run in the
  Workers runtime.
- **Every refusal:**
  - no token, a wrong token, an expired or signed-out session, another group's member;
  - not the admin or not the owner;
  - a body too big, an unknown field, an unknown value;
  - a write after the lock, any request over a limit;
  - an invite revoked, expired or used up.
- **Two at the same moment:** two claims of one name and two joins under one new name, where the second does
  all of it between the first one's look and its write. The test fails without the guard.
- **Sign-in,** against a stand-in for Google's two endpoints, never the real one: each claim of
  the ID token wrong in turn (issuer, audience, expiry, nonce, an unverified email), a replayed
  or forged state, a `back` that leaves the site, the verifier sent with the code, a one-time
  code used twice or late, and the pepper missing. Nothing stored names a person in clear.
- **Deletion:** the schedule deletes each kind on time, and `DELETE /me` leaves nothing of the
  account.
- **Secrecy:** hidden entries are absent from every response.
- **The browser test** runs the real Worker locally with a small stand-in for Google that signs
  in whoever the test names, so every sign-in goes through the real flow, on two devices at
  least.
