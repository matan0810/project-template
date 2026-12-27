import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SAVED } from '../saved';
import { forgetDrafts, parseDraft } from './draft';

const EMPTY = { he: '', en: '' };

it('comes back as it was left, field by field', () => {
  expect(parseDraft('{"he":"שלום"}', EMPTY)).toEqual({ he: 'שלום', en: '' });
  expect(parseDraft('{"he":7,"en":"hi","other":"x"}', EMPTY)).toEqual({ he: '', en: 'hi' });
  for (const damaged of [null, '{', '[]', '"x"']) expect(parseDraft(damaged, EMPTY)).toEqual(EMPTY);
});

let store: Record<string, string>;
beforeEach(() => {
  store = { [`${SAVED.draft}:report`]: '{}', [`${SAVED.draft}:message`]: '{}', 'other:x': 'y' };
  Object.defineProperty(store, 'removeItem', {
    value: (key: string) => Reflect.deleteProperty(store, key),
  });
  vi.stubGlobal('sessionStorage', store);
});
afterEach(() => vi.unstubAllGlobals());

it('is forgotten, all of it and nothing else, by signing out', () => {
  forgetDrafts();
  expect(Object.keys(store)).toEqual(['other:x']);
  vi.stubGlobal('sessionStorage', undefined);
  expect(forgetDrafts).not.toThrow();
});
