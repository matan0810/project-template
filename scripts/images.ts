// What a picture file really is, judged by its content (images.test.ts holds every stored one to it).

/** At most this many bytes a picture; a larger one is a mistake, or a decision said in the commit. */
export const MAX_IMAGE_BYTES = 300 * 1024;
export const IMAGE_FILES = '{public,src}/**/*.{svg,png,jpg,jpeg,webp,gif,avif,ico}';

const ascii = (bytes: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...bytes.slice(from, to));

/** The extensions these bytes may carry, or none for anything that is not a picture. */
export function imageKinds(bytes: Uint8Array): string[] {
  const starts = (...signature: number[]) => signature.every((byte, i) => bytes[i] === byte);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return ['png'];
  if (starts(0xff, 0xd8, 0xff)) return ['jpg', 'jpeg'];
  if (starts(0, 0, 1, 0)) return ['ico'];
  if (/^GIF8[79]a$/.test(ascii(bytes, 0, 6))) return ['gif'];
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') return ['webp'];
  if (ascii(bytes, 4, 12) === 'ftypavif') return ['avif'];
  const head = new TextDecoder().decode(bytes.slice(0, 1024)).trimStart();
  return /^<(?:\?xml|svg|!)/.test(head) && head.includes('<svg') ? ['svg'] : [];
}

/**
 * An SVG opened directly runs its scripts on the site's own origin, so a stored one holds
 * nothing active and loads nothing from elsewhere.
 */
export const isSafeSvg = (text: string): boolean =>
  !/<script|\bon[a-z]+\s*=|javascript:|<foreignObject|<iframe|<embed|<object|<!ENTITY|@import|url\(\s*["']?\s*(?:https?:|\/\/)|(?:xlink:)?href\s*=\s*["']?\s*(?:https?:|\/\/|data:text)/i.test(
    text,
  );
