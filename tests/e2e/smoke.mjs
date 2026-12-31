// Browser test: drives the built site in a real Chromium.
//
//   npm run build && npm run e2e
//
// It fails on any page error, console error or Content Security Policy violation, on any
// request that leaves the site's own address, on sideways scroll and on an accessibility
// violation. The steps run side by side, each in browser contexts of its own. A new screen is
// added to steps/screens.mjs; a new flow is a file in steps/ and a line here.

import { start } from './lib.mjs';
import * as basics from './steps/basics.mjs';
import * as crash from './steps/crash.mjs';
import * as screens from './steps/screens.mjs';
// server:start
import * as account from './steps/account.mjs';
import * as admin from './steps/admin.mjs';
import * as dropped from './steps/dropped.mjs';
// groups:start
import * as groups from './steps/groups.mjs';
// groups:end
import * as privacy from './steps/privacy.mjs';
import * as shipped from './steps/shipped.mjs';
// server:end

const steps = [basics, crash, screens];
// server:start
steps.push(account, admin, dropped, privacy, shipped);
// groups:start
steps.push(groups);
// groups:end
// server:end
const site = await start();
const step = (name) => console.log(`ok  ${name}`);
const results = await Promise.allSettled(steps.map(({ run }) => run({ ...site, step })));
await site.close();
const failed = results.flatMap((r) => (r.status === 'rejected' ? [r.reason] : []));
for (const reason of failed) console.error(reason);
if (site.problems.length) console.error(site.problems.join('\n'));
if (failed.length || site.problems.length) process.exit(1);
console.log('all good');
