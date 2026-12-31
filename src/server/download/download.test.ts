import { expect, it } from 'vitest';
import { fileName } from './saveData';
import { xlsx } from './xlsx';

/** The files of a zip that stores them as they are. */
function unzip(bytes: Uint8Array): Map<string, string> {
  const view = new DataView(bytes.buffer);
  const read = (from: number, length: number) =>
    new TextDecoder().decode(bytes.slice(from, from + length));
  const files = new Map<string, string>();
  for (let at = 0; view.getUint32(at, true) === 0x04034b50;) {
    const size = view.getUint32(at + 18, true);
    const name = view.getUint16(at + 26, true);
    files.set(read(at + 30, name), read(at + 30 + name, size));
    at += 30 + name + size;
  }
  return files;
}

it('keeps what was typed as text: no formula, no markup, no control character', () => {
  const rows = [['=1+1'], ['<b> & "x"\u0007'], [3], [null], [new Date(0)]];
  const files = unzip(xlsx([{ name: 'a/b:c', head: ['h'], rows }], true));
  const sheet = files.get('xl/worksheets/sheet1.xml');
  expect(sheet).toContain('t="inlineStr"><is><t xml:space="preserve">=1+1</t>');
  expect(sheet).toContain('&lt;b&gt; &amp; &quot;x&quot;<');
  expect(sheet).not.toContain('<f>');
  expect(sheet).toContain('rightToLeft="1"');
  expect(files.get('xl/workbook.xml')).toContain('name="a b c"');
});

it('names the file after its content, with no folder and no hidden type', () => {
  expect(fileName('טיול צפון 2026 🏔️', '2026-01-02', 'xlsx')).toBe(
    'טיול_צפון_2026_2026-01-02.xlsx',
  );
  expect(fileName('../../etc/a.exe\u202e', '2026-01-02', 'json')).toBe('etcaexe_2026-01-02.json');
  expect(fileName('🏔️', '2026-01-02', 'json')).toBe('data_2026-01-02.json');
});
