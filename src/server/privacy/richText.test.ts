import { describe, expect, it } from 'vitest';
import { richText } from './richText';

describe('richText', () => {
  it('finds bold, code and mail runs, and leaves the rest as text', () => {
    expect(richText('a **b** `c` `x@y.com` d')).toEqual([
      { kind: 'text', text: 'a ' },
      { kind: 'bold', text: 'b' },
      { kind: 'text', text: ' ' },
      { kind: 'code', text: 'c' },
      { kind: 'text', text: ' ' },
      { kind: 'mail', text: 'x@y.com' },
      { kind: 'text', text: ' d' },
    ]);
  });

  it('keeps a marker without its pair, and HTML, as text', () => {
    expect(richText('2 * 3 ` <b>x</b>')).toEqual([{ kind: 'text', text: '2 * 3 ` <b>x</b>' }]);
  });
});
