import assert from 'node:assert/strict';
import { accessible, noOverflow } from '../lib.mjs';
import { device, signIn, signOut } from '../people.mjs';

// What the admin does here, as the log counts it.
let ACTS = 6;
// groups:start
ACTS += 1;

// Someone asked by email to be deleted from a group.
async function deletePerson({ page, button }, url) {
  await page.goto(`${url}#/groups`);
  await page.getByLabel('שם הקבוצה').fill('חברים');
  await page.getByLabel('הכינוי שלך').fill('מיכל');
  await button('פתיחת הקבוצה').click();
  await page.getByLabel('הוספה לפי כינוי').fill('רון');
  await button('הוספה', { exact: true }).click();
  await button('פעולות: רון').waitFor();
  await page.goto(`${url}#/admin`);
  await page.getByText('מחיקה של אדם אחד מקבוצה').first().click();
  await page.getByLabel('שם הקבוצה').fill('חברים');
  await page.getByLabel('הכינוי').fill('רון');
  await button('חיפוש').click();
  await button('מחיקה לתמיד').click();
  await accessible(page, 'deleting a person');
  await page.getByRole('dialog').getByRole('button', { name: 'מחיקה לתמיד' }).click();
  await page.getByText('המחיקה בוצעה.').waitFor();
  await page.reload();
}
// groups:end

// Telling of a problem, and the admin's page, where it is read.
export async function run(site) {
  const { url, step, worker } = site;
  // A problem told of by someone not signed in yet: what they wrote waits for them.
  const guest = await device(site, 'guest', 'guest');
  await guest.page.getByRole('link', { name: 'דיווח על תקלה' }).click();
  const words = guest.page.getByLabel('מה השתבש?');
  await words.fill('  הכפתור   לא עובד ');
  await guest.page.reload();
  await guest.page.getByRole('link', { name: 'התחברות עם Google' }).click();
  await guest.button('שליחת הדיווח').waitFor();
  assert.equal(await words.inputValue(), '  הכפתור   לא עובד ');
  await noOverflow(guest.page, 'a report');
  await accessible(guest.page, 'a report');
  await guest.button('שליחת הדיווח').click();
  await guest.page.getByText('הדיווח נשלח. תודה!').waitFor();
  await guest.page.goto(`${url}#/settings`);
  await signOut(guest);
  step('a problem is told of, and what was written waits through the sign-in');

  await worker.until("SELECT MIN(1, SUM(devices)) AS n FROM uses WHERE event = 'account'", 1);
  const owner = await device(site, 'admin', 'owner');
  const { page } = owner;
  const fits = async (where) => {
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await noOverflow(page, `${where}, ${width}px`);
    }
    await accessible(page, where);
  };
  await signIn(owner);
  await owner.button('החשבון של דנה').click();
  await page.getByRole('link', { name: 'מסך אדמין' }).click();
  await page.getByRole('heading', { level: 1, name: 'מסך אדמין' }).waitFor();
  await page.getByRole('term').filter({ hasText: 'ביקורים' }).waitFor();
  // The error the crash step made, once it is there (crash.mjs).
  await worker.until('SELECT COUNT(*) AS n FROM errors', 1);
  worker.run("INSERT INTO server_errors VALUES ('GET /admin/errors/:id', 'TypeError', 3, 5, 9)");
  await page.reload();
  await page.getByText('TypeError: e2e crash').waitFor();
  await page.getByText('GET /admin/errors/:id · TypeError').waitFor();
  // groups:start
  await deletePerson(owner, url);
  // groups:end
  await page.getByText('הכפתור לא עובד', { exact: true }).waitFor();
  await page.getByText('settings · v').waitFor();
  await fits("the admin's page");
  const reports = page.getByRole('region', { name: 'דיווחים על תקלות' });
  await reports.getByRole('button', { name: 'טופל' }).click();
  await owner.button('מחיקת הדיווח').click();
  await page.getByText('אין דיווחים שמחכים.').waitFor();
  await owner.button('טופל').click();
  await page.getByText('TypeError: e2e crash').waitFor({ state: 'detached' });
  step("the admin's page shows the use, the health and the errors, and clears one");

  const everyone = page.getByRole('complementary', { name: 'הודעה לכולם' });
  await page.getByLabel('בעברית').fill('  האתר יעודכן   הערב ');
  await owner.button('3 ימים').click();
  await owner.button('פרסום ההודעה').click();
  await everyone.getByText('האתר יעודכן הערב').waitFor();
  await fits('a message to everyone');
  await guest.page.reload();
  await guest.page.getByRole('complementary').getByText('האתר יעודכן הערב').waitFor();
  await owner.button('הורדת ההודעה').click();
  await everyone.waitFor({ state: 'detached' });
  step('a message to everyone is seen by a guest, and is taken down');

  await page.getByText('פעולות מסוכנות').click();
  await owner.button('עצירת הכניסה לאתר').click();
  const ask = page.getByRole('dialog', { name: 'עצירת הכניסה לאתר' });
  const keep = ask.getByRole('button', { name: 'ביטול' });
  await keep.and(page.locator(':focus')).waitFor();
  await fits('the question before stopping');
  await keep.click();
  await ask.waitFor({ state: 'detached' });
  await owner.button('עצירת הכניסה לאתר').click();
  await ask.getByRole('button', { name: 'עצירת הכניסה לאתר' }).click();
  await page.getByText('הכניסה לאתר עצורה. רק האדמין יכול להיכנס.').waitFor();
  await guest.page.getByRole('link', { name: 'התחברות עם Google' }).click();
  await guest.page.getByText('הכניסה לאתר עצורה כרגע. נסו שוב מאוחר יותר.').waitFor();
  await owner.button('להחזיר את הכניסה').click();
  await owner.button('הצגת היומן').click();
  const log = page.getByRole('list', { name: 'יומן הפעולות' }).getByRole('listitem');
  await log.getByText('הכניסה לאתר חזרה לפעול').waitFor();
  assert.equal(await log.count(), ACTS);
  await fits('the log');
  step('signing in is stopped and allowed again, and the log says so');
  await Promise.all([owner.context.close(), guest.context.close()]);
}
