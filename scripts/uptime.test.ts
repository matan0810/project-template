import { describe, expect, it } from 'vitest';
import { issueBody, nextStep, pageCheck, targets } from './uptime';
// server:start
import { healthCheck } from './uptime';
// server:end

describe('the uptime check', () => {
  it('takes the site for up only when it is the site', () => {
    expect(pageCheck(200, '<body><div id="root"></div></body>')).toBeUndefined();
    expect(pageCheck(200, '<h1>Site not found</h1>')).toBeDefined();
    expect(pageCheck(404, '<div id="root">')).toBe('answered 404');
  });

  it('asks for nothing before the first release', () => {
    const homepage = 'https://me.github.io/site';
    expect(targets({ version: '0.0.0', homepage })).toEqual([]);
    expect(targets({ version: '0.1.0', homepage }).map((t) => t.url)).toEqual([`${homepage}/`]);
  });

  // server:start
  it('asks the server too, once there is one', () => {
    const pkg = { version: '0.1.0', homepage: 'https://me.github.io/site', api: 'https://x.dev' };
    expect(targets(pkg).map((t) => t.url)).toContain('https://x.dev/health');
    expect(healthCheck(200, '{"ok":true}')).toBeUndefined();
    expect(healthCheck(200, 'a page')).toBeDefined();
    expect(healthCheck(500, '{"ok":true}')).toBe('answered 500');
  });
  // server:end

  it('tells the public which of the two and a number, and no address', () => {
    const body = issueBody([
      { name: 'The site', status: 0 },
      { name: 'The server', status: 500 },
    ]);
    expect(body).toMatch(/^- The site: 0\n- The server: 500\n/);
    expect(body).not.toMatch(/https?:|\.dev|\/\//);
  });

  it('opens one issue for an outage and closes it once over', () => {
    expect(nextStep(true, false)).toBe('open');
    expect(nextStep(true, true)).toBe('none');
    expect(nextStep(false, true)).toBe('close');
    expect(nextStep(false, false)).toBe('none');
  });
});
