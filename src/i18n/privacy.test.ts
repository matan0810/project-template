import { describe, expect, it } from 'vitest';
import { ERROR_KEEP_DAYS } from '../../shared/errorReport';
// groups:start
import { GROUP_LIMITS } from '../../shared/groups/limits';
// groups:end
import { REPORT_KEEP_DAYS, REPORT_MAX } from '../../shared/reports';
import { USE_KEEP_DAYS } from '../../shared/usage';
import { IDLE_ACCOUNT_MS } from '../../worker/src/cleanup';
import { richText } from '../server/privacy/richText';
import { PRIVACY } from './privacy';

const texts = (page: (typeof PRIVACY)['he']): string[] => [
  page.summary,
  ...page.sections.flatMap((s) => [
    s.text ?? '',
    ...(s.table?.rows.flat() ?? []),
    ...(s.list ?? []),
  ]),
];

describe('the privacy page', () => {
  it('says the same in both languages: every section, row and item', () => {
    const shape = (page: (typeof PRIVACY)['he']) =>
      page.sections.map((s) => [!!s.text, s.table?.rows.map((r) => r.length), s.list?.length]);
    expect(shape(PRIVACY.en)).toEqual(shape(PRIVACY.he));
  });

  it('promises the times the server keeps', () => {
    expect(ERROR_KEEP_DAYS).toBe(90);
    expect([REPORT_KEEP_DAYS, REPORT_MAX]).toEqual([90, 300]);
    expect(Math.round(USE_KEEP_DAYS / 30.4)).toBe(13);
    expect(IDLE_ACCOUNT_MS / 86_400_000 / 365.25).toBe(8);
    for (const page of Object.values(PRIVACY)) {
      const all = texts(page).join(' ');
      for (const time of ['90', '13', ' 8 ', '300']) expect(all).toContain(time);
    }
  });

  // groups:start
  it('promises of groups what the server does', () => {
    const { removedDays, logDays, logLines } = GROUP_LIMITS;
    expect([removedDays, logDays, logLines]).toEqual([365, 365, 1000]);
    for (const page of Object.values(PRIVACY)) expect(texts(page).join(' ')).toContain('1,000');
  });
  // groups:end

  it('leaves no mark in the text', () => {
    for (const text of Object.values(PRIVACY).flatMap(texts))
      for (const piece of richText(text)) expect(piece.text).not.toMatch(/\*\*|`/);
  });
});
