# project-template

The starting point for every new project: a working React and TypeScript site on GitHub
Pages or Cloudflare, with the whole working method already in place. `CLAUDE.md` (how work is done),
continuous integration, versioned releases, Dependabot, a security baseline, and the
documents a project keeps. Everything works on the first push.

## Starting a project

### The owner, in a browser (a phone is fine)

1. On https://github.com/matan0810/project-template press **Use this template** →
   **Create a new repository**. Name it (lowercase, with hyphens: it becomes the site's
   address), public, and create it.
2. In the new repository, **Settings**:
   - **Pages** → **Source**: **GitHub Actions**. Not needed for a site on Cloudflare.
   - **Branches** is left as it is; the default branch is `master`.
   - **Advanced Security**: turn on Dependabot alerts, Dependabot security updates, Grouped
     security updates, Malware alerts, secret scanning with Push protection, and CodeQL
     analysis (Default).
   - **Rules** → **Rulesets** → **New branch ruleset**: name `protect`, Active, targets
     `master` and `dev` (by pattern), rules **Restrict deletions** and **Block force
     pushes** only. Create.
   - **Actions** → **General** → **Workflow permissions**: **Read repository contents and
     packages permissions**, and leave "Allow GitHub Actions to create and approve pull
     requests" off. Save.
3. Open a Claude Code session on the new repository and say what the project is.

### Claude, in the first session

1. Create `dev` from `master` and work there (`CLAUDE.md`, section 3).
2. In `package.json`: `name` = the repository's name, `description`, `homepage`. The address decides where the site
   is served from, GitHub Pages or Cloudflare: ask the owner (`SERVER.md`, "How a server project is laid out"). Set it
   before the commands below. The name in `hosting/wrangler.jsonc` goes with it; a test checks that they agree.
   - **No server** (no accounts, nothing shared between people): `npm run no-server` takes out
     the Worker, the sign-in, the privacy page and their tests, once and for good.
   - **A server:** the same name goes in `worker/wrangler.jsonc` (a test checks that they agree),
     and each of the `ratelimits` there gets a `namespace_id` no other site of the owner's has.
     `api` in `package.json` stays empty until the server is first deployed ("Turning the server
     on", below); until then the site shows nothing of accounts.

   - **A server without groups:** `npm run no-groups` takes out the groups, their screens and tests, once.

   Then `npm install`, to bring `package-lock.json` in step.

3. In `CLAUDE.md`: replace every `{{PLACEHOLDER}}`, fill section 13, delete what does not
   apply and the opening comment. Do the same in `DESIGN.md` and `SECURITY.md`, and rewrite
   this README for the project.
4. Replace the first screen and the strings. Set the brand (`CLAUDE.md`, section 5): the
   name and tagline in `brand.json`, the mark in `public/favicon.svg`, the colours in
   `src/styles/global.css`; then `node scripts/brand.ts` draws the icons and the link card.
   Once the first screens stand, set the size budget (`scripts/size.ts`).
   Then ask the owner whether people should be able to report a problem (`#/report`; without it, take out
   `reports.ts` and `ReportForm.tsx` with what calls them), whether the site needs a "how to play" or "how to use" page, and show the
   words of _About_ for approval (`CLAUDE.md`, section 5).
5. `npm run check`, `npm run build && npm run e2e`, push `dev`, check CI.
6. On the owner's order, the first release: `npm run bump -- minor` (0.0.0 → 0.1.0), then
   `CLAUDE.md`, section 9. From then on, the live site exists and every release is tagged.

### Turning the server on

The server is ready as it is: sign-in with Google, deleting an account, groups with roles and invitations, rate limits, deletions on
time, errors from visitors' devices, daily counts of use, and a page for the admin.

1. The owner, once, in a browser: the steps of `SERVER.md`, part 2, "What the owner sets up".
2. A release: **Deploy Worker** creates the database and deploys. Its summary shows the address.
3. That address goes in `package.json`'s `api`, and in the next release the site has accounts.
4. The owner signs in, and the account code from the settings goes in the Actions variable
   `ADMIN_USERS`; after another run of Deploy Worker the menu under the person's circle
   leads to the admin's page.
5. The privacy page: a site links to the one the owner's sites share, which gets a section for what this site keeps,
   in the owner's words, before that release. A large site (`SERVER.md`, "A large site stands alone") says
   `"privacy": "own"` in `package.json` and shows the page that is here: its words (`src/i18n/privacy.ts`) are
   approved by the owner before the release that shows it, and again whenever what is stored changes. `SECURITY.md`
   has the facts; the words are the owner's.

## What is in it

| Path                                                    | What                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CLAUDE.md`                                             | The working method; section 13 holds the project's own facts                                                                                                                                                                                                          |
| `README.md`, `DESIGN.md`, `CHANGELOG.md`, `SECURITY.md` | The project's documents, as skeletons                                                                                                                                                                                                                                 |
| `SERVER.md`                                             | For a project with a server: one platform, identity and access                                                                                                                                                                                                        |
| `src/`                                                  | The site: first screen, settings, light and dark, Hebrew and English strings, saved names, the error screen, design tokens                                                                                                                                            |
| `vite.config.ts`                                        | Build, the Pages path from `package.json`, the Content Security Policy, the brand's title and link card                                                                                                                                                               |
| `brand.json`, `public/`                                 | The name and tagline; the mark, the icons, the manifest and the link card (`brand/card.jpg`)                                                                                                                                                                          |
| `scripts/`                                              | `npm run bump`, the CHANGELOG helpers, the release plan, `brand.ts` (the brand files), their tests                                                                                                                                                                    |
| `worker/`, `shared/`, `src/server/`                     | The server, what it and the site both check, and the site's side of it; `npm run no-server` takes them out                                                                                                                                                            |
| `scripts/size.ts`                                       | The size budget: CI fails when a first visit grows past it                                                                                                                                                                                                            |
| `scripts/check-live.ts`                                 | After a deploy: the address serves the build that was published, and the server lets it in                                                                                                                                                                            |
| `hosting/`                                              | The site on Cloudflare, for a `homepage` there; unused on GitHub Pages                                                                                                                                                                                                |
| `tests/e2e/`                                            | Browser test: every screen on desktop and phone, both languages and themes, accessibility, CSP, no outside hosts, a screen that fails                                                                                                                                 |
| `.github/workflows/`                                    | `checks.yml` (every check), `ci.yml` (dev and pull requests), `deploy.yml` (Pages or Cloudflare, a check that it is live, then tag and release), `deploy-worker.yml` (the server), `uptime.yml` (weekly: is the site up), `daily.yml` (the server's failures and use) |
| `.github/dependabot.yml`                                | Grouped monthly updates against `dev`                                                                                                                                                                                                                                 |
| `.npmrc`, `.nvmrc`                                      | No install scripts; the Node version                                                                                                                                                                                                                                  |

## Commands

- `npm run dev`: the site with instant reload.
- `npm run check`: types, lint, format, unit tests. Must pass before any push.
- `npm run build && npm run e2e`: the browser test. `npm run size`: the size budget.
- `npm run no-server`: takes the server out, once. `npm run no-groups`: takes the groups alone.
- `npm run worker:build`: bundles the Worker, sending nothing. `npm run worker:test`: a group on Cloudflare's own
  engine, on this machine.
- `npm run bump -- patch|minor|major`: prepare a release.

## Improving the template

A lesson learned in a project that belongs in every project is made here, in this
repository, so the next project starts with it. Projects already created do not change by
themselves; bring a lesson to them in their own sessions.
