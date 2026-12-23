/** A piece of the privacy page's text, to render as text: never as HTML. */
export type RichPiece =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'mail'; text: string };

const MAIL = /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/;

/**
 * Splits a text with `**bold**` and `` `code` `` runs into pieces; a code run that is a mail
 * address becomes a link. Markers without their pair stay as they are.
 */
export function richText(text: string): RichPiece[] {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/)
    .filter((part) => part !== '')
    .map((part): RichPiece => {
      if (part.length > 4 && part.startsWith('**') && part.endsWith('**'))
        return { kind: 'bold', text: part.slice(2, -2) };
      if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) {
        const inner = part.slice(1, -1);
        return { kind: MAIL.test(inner) ? 'mail' : 'code', text: inner };
      }
      return { kind: 'text', text: part };
    });
}
