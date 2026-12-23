import { expect, it } from 'vitest';
import { parseAccount } from './session';

it('reads a saved account, leaving out what does not check', () => {
  const token = 'a'.repeat(43);
  expect(parseAccount({ token, name: ' Dana ', code: '0123-4567-89ab', admin: true })).toEqual({
    token,
    name: 'Dana',
    code: '0123-4567-89ab',
    admin: true,
  });
  expect(parseAccount({ token, name: 5, code: 'x', admin: 'yes' })).toEqual({ token, name: '' });
  for (const bad of [null, 'x', {}, { token: 'short' }, { token: `${token} <b>` }])
    expect(parseAccount(bad)).toBeUndefined();
});
