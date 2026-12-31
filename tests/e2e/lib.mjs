// What every step of the browser test shares: the built site, served; a browser context that
// notes every problem; and the checks of a screen.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { preview } from 'vite';
// server:start
import { startServer } from './server.mjs';
// server:end

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url)));
export const { name: siteName, version, homepage, api } = await readJson('../../package.json');
export const brand = await readJson('../../brand.json');

const AXE = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

/** Serves the build and opens the browser. `problems` is what must stay empty. */
export async function start() {
  const serve = (outDir) =>
    preview({ preview: { port: 0 }, build: { outDir }, logLevel: 'silent' });
  let server = await serve('dist');
  // server:start
  // The steps run on a build of their own, against the real Worker on this machine; the build
  // as it ships is `shipped` (steps/shipped.mjs).
  const shipped = server;
  const worker = await startServer();
  server = await serve(worker.outDir);
  worker.serves(server.resolvedUrls.local[0]);
  // server:end
  // Without a UTF-8 locale the browser gives a file with a Hebrew name another one.
  const browser = await chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' } });
  const problems = [];

  const open = async (tag, { expected, ...options } = {}) => {
    const context = await browser.newContext({ locale: 'he-IL', ...options });
    // A broken step fails in seconds, not after Playwright's half-minute wait.
    context.setDefaultTimeout(15_000);
    await context.route(
      (target) => target.hostname !== 'localhost',
      (route) => {
        problems.push(`${tag}: request to another host ${route.request().url()}`);
        return route.abort();
      },
    );
    await context.exposeFunction('__cspViolation', (what) =>
      problems.push(`${tag}: blocked by the CSP: ${what}`),
    );
    await context.addInitScript(() =>
      document.addEventListener('securitypolicyviolation', (e) =>
        window.__cspViolation(`${e.violatedDirective} ${e.blockedURI}`),
      ),
    );
    const page = await context.newPage();
    // An error a step causes on purpose matches `expected`; any other is a problem.
    const note = (what) => {
      if (!expected?.test(what)) problems.push(`${tag}: ${what}`);
    };
    page.on('pageerror', (error) => note(error.message));
    page.on('console', (m) => m.type() === 'error' && note(`console ${m.text()}`));
    return { context, page };
  };

  const close = async () => {
    await browser.close();
    await new Promise((resolve) => server.httpServer.close(resolve));
    // server:start
    await new Promise((resolve) => shipped.httpServer.close(resolve));
    await worker.close();
    // server:end
  };
  return {
    url: server.resolvedUrls.local[0],
    // server:start
    shipped: shipped.resolvedUrls.local[0],
    worker,
    // server:end
    open,
    problems,
    close,
  };
}

export async function noOverflow(page, where) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(extra <= 0, `${where}: the page is ${extra}px wider than the screen`);
}

/** The screen passes axe-core's rules: contrast, names, roles, headings, landmarks. */
export async function accessible(page, where) {
  // Run by the test tool, not by the page: the page's policy allows no such script.
  await page.evaluate(`${AXE};0`);
  const found = await page.evaluate(async () => {
    const { violations } = await window.axe.run(document, { resultTypes: ['violations'] });
    return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  });
  assert.deepEqual(found, [], `${where}: accessibility`);
}
