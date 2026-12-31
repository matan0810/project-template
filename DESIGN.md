# {{PROJECT}}: design

What the product does and why: the rules, the numbers and the behaviour. A change to any of
them is made here first (CLAUDE.md, section 4).

## 1. Scope

| In  | Out |
| --- | --- |
|     |     |

## 2. Look

The design tokens are in `src/styles/global.css`. Describe here the direction (what it should
feel like, what it must never be), the type, the colours and the recurring forms.

**The brand**: the name, the tagline (`brand.json`) and the mark (`public/favicon.svg`), and
what the link card shows (`scripts/brand.ts`). Describe here what the name means, why the
mark looks as it does, and when the owner chose them.

## 3. Behaviour

One section per screen or feature: what it shows, the rules behind it, and every number
(limits, sizes, timings) with its reason. A first-visit guide, if there is one, lists each
step and why it earned a place.

**How to play, or how to use:** a page, or none? The owner's decision (`CLAUDE.md`, section 5): {{GUIDE_DECISION}}

### The admin's page

With a server, `#/admin`, in the order `SERVER.md` sets ("The admin's page"), linked from the menu of an
admin alone. What the project itself needs goes first, its totals join the numbers, and its acts the log
(`shared/admin.ts`). A message is one line of up to 120 characters, for a day, 3, 7 or 30; the log is kept for a
year, a thousand lines at most.

### The person's circle

Signed in, the bar shows a circle with the first letter of the person's name in place of the settings button. Behind
it: the settings, about, the admin's page for an admin, and signing out, last and apart. It closes by Escape or a tap
outside.

### Groups

For a site that has them (`SERVER.md`, "Roles" and "Invites"; the numbers are in `shared/groups/limits.ts`). An
admin adds and takes out members, frees a nickname, sends the invitation and changes the name; the owner alone
names admins, renews the link and deletes the group. Whoever leaves or is taken out is hidden, can be brought
back by an admin for a year, and is then deleted. Everyone in it can download what they see of it, as a spreadsheet or as JSON; the log is in the file only for whoever may read it. {{WHAT_A_GROUP_IS_FOR}}

### Light and dark

The site follows the device until the visitor chooses light or dark in the settings; the choice
is saved and then wins. `public/theme-init.js` sets it before the first paint, so a dark page
never flashes white.

## 4. Addresses

Every screen has its own address. List them here.

| Address                           | Screen                                                            |
| --------------------------------- | ----------------------------------------------------------------- |
| `#/`                              | The first screen; an address the site does not know opens it too  |
| `#/about`                         | About: what the site is, the version, privacy                     |
| `#/settings`                      | Settings: the language, the theme, and with a server the account  |
| `#/privacy`                       | A large site: its own privacy page                                |
| `#/report?from=<screen>`          | With a server: telling of a problem                               |
| `#/groups`, `#/group/<id>`        | With groups: the account's groups, and one of them                |
| `#/join/<id>/<secret>`            | With groups: an invitation; the secret leaves the address at once |
| `#/admin`                         | With a server: the admin's page                                   |
| `#/sign-in`, `#/signed-in/<code>` | With a server: the steps to Google's sign-in and back             |
