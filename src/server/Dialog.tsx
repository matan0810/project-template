import { useEffect, useId, useRef, type ReactNode } from 'react';
import ui from './ui.module.css';

interface Props {
  title: string;
  /** The element in it marked `data-first` has the focus. */
  children: ReactNode;
  /** For something to read, and not a question. */
  wide?: boolean;
  /** Asked to close, by a button of its own or by Escape: whoever opened it takes it away. */
  onClose: () => void;
}

/** The site's own window over the page. Closed, the focus goes back to where it was. */
export function Dialog({ title, children, wide, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const from = document.activeElement;
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLElement>('[data-first]')?.focus();
    return () => {
      if (from instanceof HTMLElement) from.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className={wide ? `${ui.dialog} ${ui.wide}` : ui.dialog}
      aria-labelledby={heading}
      onClose={onClose}
    >
      <h2 id={heading}>{title}</h2>
      {children}
    </dialog>
  );
}
