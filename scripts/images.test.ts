import { globSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { describe, expect, it } from 'vitest';
import { IMAGE_FILES, imageKinds, isSafeSvg, MAX_IMAGE_BYTES } from './images';

const bytes = (text: string) => new TextEncoder().encode(text);

describe('every stored picture', () => {
  it.each(globSync(IMAGE_FILES))('%s is what its name says, small, and does nothing', (file) => {
    const content = readFileSync(file);
    expect(imageKinds(content)).toContain(extname(file).slice(1).toLowerCase());
    expect(content.length).toBeLessThanOrEqual(MAX_IMAGE_BYTES);
    if (file.endsWith('.svg')) expect(isSafeSvg(content.toString('utf8'))).toBe(true);
  });
});

it('a picture is known by its content, whatever it is called', () => {
  for (const page of ['<!doctype html><p>x', 'x', '', '{"a":1}'])
    expect(imageKinds(bytes(page))).toEqual([]);
  expect(imageKinds(bytes('<?xml version="1.0"?>\n<svg/>'))).toEqual(['svg']);
  expect(imageKinds(bytes('RIFFxxxxWEBPVP8 '))).toEqual(['webp']);
});

it.each([
  '<svg><script>x</script></svg>',
  '<svg onload="x()"/>',
  '<svg><a href="javascript:x"/></svg>',
  '<svg><image href="https://a.test/x.png"/></svg>',
  '<svg><use xlink:href="//a.test/x#y"/></svg>',
  '<svg><foreignObject/></svg>',
  '<svg><style>@import "x"</style></svg>',
  '<svg style="fill:url(https://a.test/x)"/>',
])('refuses %s', (text) => {
  expect(isSafeSvg(text)).toBe(false);
  expect(isSafeSvg('<svg><path fill="url(#a)" d="M0 0"/><use href="#a"/></svg>')).toBe(true);
});
