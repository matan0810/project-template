import { richText } from './richText';

/**
 * A run of the privacy page's text: bold, code (left to right) and a mail address as a link,
 * each as text. Nothing in it is ever HTML.
 */
export function RichText({ text }: { text: string }) {
  return richText(text).map((piece, i) => {
    if (piece.kind === 'bold') return <strong key={i}>{piece.text}</strong>;
    if (piece.kind === 'code')
      return (
        <code key={i} dir="ltr">
          {piece.text}
        </code>
      );
    if (piece.kind === 'mail')
      return (
        <a key={i} href={`mailto:${piece.text}`} dir="ltr">
          {piece.text}
        </a>
      );
    return <span key={i}>{piece.text}</span>;
  });
}
