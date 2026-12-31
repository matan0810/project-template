# Changelog

All changes a user or the owner would notice are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- The privacy page is the one the owner's sites share, and opens in a window over the screen; a large site shows its
  own instead, by one word in `package.json`.
- The person's circle in the bar, and behind it the settings, about, the admin's page and signing out.
- A group's data can be downloaded, as a spreadsheet or as JSON, holding what that person sees.
- A site can be served by Cloudflare, by its address in `package.json` alone, with an origin and security headers of
  its own.
- A deploy ends only once the address serves the page that was built, and only then is a release made.
- The first screen, in Hebrew and English, with the version in the header.
- The brand everywhere the address travels: the tab's title, the icons, the web manifest,
  and a link card (1200 × 630) that chats show for the site's address.
- _About_: what the site is, its version and privacy. Whether a
  site also has a "how to play" or "how to use" page is a decision asked of the owner in each project.
- Settings, with light and dark: the site follows the device until the visitor chooses.
- A screen that fails says so and offers a way back, instead of a blank page.
- Checks: accessibility on every screen, a size budget for the first download, and a weekly
  check that the site is up.

- A working server for the projects that need one: sign-in with Google, deleting an account, rate
  limits, deletions on time, errors from visitors' devices, daily counts of use, and an admin's
  page. `npm run no-server` takes it all out of a project that has none.
- A daily check of the server: new failures, and coming close to what is free (the database at 50% and 80% of
  500 MB), told in a GitHub issue. What failed on the server is on the admin's page.
- The admin's page, as in every site of the owner's: the site in numbers, a message to everyone, health, the log of
  what admins did, and stopping sign-in when something goes wrong.
- A privacy page in Hebrew and English, in the wording approved for Pastpaper.

- Groups, for a site that has them: opening one, an invitation to send at any time, joining by a nickname, roles, adding
  and taking out, a log, and an end that is typed. Someone out of a group can be brought back for a year. The site's
  admin can stop new groups and delete one person on request, and is told as groups grow.
  `npm run no-groups` takes it all out.
- When two change the same thing, the second is told what it is now, keeps what they typed, and can save over it.
- _Report a problem_, in every screen's footer: a few words, sent by someone signed in with no link to their account,
  read by the admin and deleted once handled or within 90 days.
- Every stored picture is held to what its name says, by its content, and every SVG to having nothing active.
- What was typed and not sent yet waits in its tab, through a session that ended or a refresh.

### Changed

- The privacy page speaks of groups, their log, problem reports, downloading and both ways of hosting, in the
  owner's words.
- Deleting an account asks for a word to be typed, and says what is deleted, what stays, and then that it is gone.
- Limits by address are Cloudflare's own rate limiters: they count in memory for a minute, and the database no
  longer keeps a hash of any address. A test holds the deployed limits to those in the code.
- The language is chosen in the settings, and no longer in the header.
- The standard for groups: every admin can share the invitation, add someone by a nickname and take a
  player out; a name is claimed by one person only. A group is not handed over: it passes on by itself
  when its owner's account is deleted for being idle.
- What is hidden has an end: someone taken out of a group is deleted for good after the project's own
  time, and the site's admin can delete one person at once, on request.
- An account is deleted after 8 years without use, not 24 months, never an admin's, and the settings say so.
- A project that departs from the standard records it, with who decided and when, in its `CLAUDE.md`,
  section 13.
- The working rules: the owner decides the bump and the privacy wording, speed is measured, and
  real people's data and production's keys stay out of tests.
- Every repository that talks to Cloudflare has an account token of its own, never a user token,
  named exactly as the repository, with only the permissions it uses.
- The privacy page is a plain, direct link in the footer, and never a window over the site.
- The privacy rules are now a protocol: list the facts for the owner's review, give no opinion and
  write no wording.
- The admins' log keeps what was done and when, and no longer whose account did it. The group's log and the
  site admin's log are two, each with its own rule.
- What can be pressed looks it and answers, with a mouse and with a finger alike.
- The site asks in a window of its own and never in the browser's alert; the linter refuses the browser's.
- What is personal is under the person's circle, in one order in every site.
- A site with a server warns its owner once a day of new failures and of coming close to what is free.
- The browser test also opens every screen on the smallest phones, 320 and 360 pixels wide.
- A picture that is turned, swiped or moved is never carried off by the browser's own drag.

### Fixed

- On a computer, a window over the page is no longer as wide as the screen.
- A sign-in in which Google does not answer leads back to the site, which says so, instead of an error on the
  server's own address.
- A screen whose code did not load, because the network dropped, opens on the next try without a refresh.
- The site can read how long a refusal for too many requests lasts.
- The privacy page was wider than the screen on a phone 320 pixels wide.
- Everything saved on the device starts with the repository's name. The language was saved as
  `app:language`, which two sites made from the template would have shared.
- The language button's name for screen readers matches what it shows.

### Removed

- The settings' line about unused accounts. The privacy page says it.

### Security

- The server takes a body only when it says that it is JSON. Any other gets `415`.
- Build tools updated past known advisories (`cross-spawn`, `minimatch`, `ws`). Neither is part of a site.
- The Google secrets go to the Worker with no file of them left on the way.
- Every job of the workflows has a time limit.
- An alert, and the weekly check that the site is up, tell fixed words and numbers only, with no address.
- The server's failures are kept as the address in the code and the kind of error, with no id and no query.
- Opening a session refuses a request with any field it does not know.
