// A screen that falls says so and leads home, and the site goes on.
export async function run({ url, open, step }) {
  const { context, page } = await open('crash', { expected: /e2e crash/ });
  await page.goto(url);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.evaluate(() => {
    // The settings draw a list of choices, and drawing it now throws.
    const { map } = Array.prototype;
    Array.prototype.map = function (...args) {
      if (this.some((item) => item?.value === 'dark')) throw new TypeError('e2e crash');
      return map.apply(this, args);
    };
  });
  await page.getByRole('link', { name: 'הגדרות' }).click();
  await page.getByRole('heading', { name: 'משהו השתבש' }).waitFor();
  await page.getByRole('button', { name: 'לדף הראשי' }).click();
  await page.getByRole('link', { name: 'הגדרות' }).waitFor();
  await context.close();
  step('a screen that falls says so, and the way home works');
}
