import assert from 'node:assert/strict';

// The network drops while a screen's code is on its way. The browser gives up on that address,
// and the screen opens at a fresh one; with no network at all it says so, and opens on the next
// visit to it, with no refresh.
export async function run({ url, open, step }) {
  const { context, page } = await open('dropped', {
    expected: /ERR_FAILED|dynamically imported module/,
  });
  const link = page.getByRole('link', { name: 'דיווח על תקלה' });
  const title = page.getByRole('heading', { level: 1, name: 'דיווח על תקלה' });
  let asked = [];
  let drops = (again) => !again;
  await context.route(/\/assets\/ReportForm-[^/]*\.js/, (route) => {
    const again = new URL(route.request().url()).search;
    asked.push(again);
    return drops(again) ? route.abort() : route.continue();
  });
  await page.goto(`${url}#/report`);
  await title.waitFor();
  assert.equal(asked.at(-1), '?again=1');

  await page.goto(url);
  await page.reload();
  asked = [];
  drops = () => true;
  await link.click();
  await page.getByRole('heading', { name: 'משהו השתבש' }).waitFor();
  assert.equal(asked.at(-1), '?again=1');
  drops = (again) => !again;
  await page.getByRole('button', { name: 'לדף הראשי' }).click();
  await link.click();
  await title.waitFor();
  assert.equal(asked.at(-1), '?again=2');
  await context.close();
  step('a screen whose code did not load is asked for again, and opens');
}
