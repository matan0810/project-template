import { useCallback, useState } from 'react';
import { isRecord } from '../../shared/check';
import { SAVED } from '../saved';

// What was typed in a form and not sent yet. It waits in this tab alone (`sessionStorage`),
// through a session that ended, signing in again at Google or a refresh, and goes with the tab.
// Storage may be full or turned off: then it is lost with the page, as it would be anyway.

const keyOf = (form: string) => `${SAVED.draft}:${form}`;

/** The texts of `empty`'s fields as they were left; a field that is damaged or new is empty. */
export function parseDraft<K extends string>(
  raw: string | null,
  empty: Readonly<Record<K, string>>,
): Record<K, string> {
  const draft: Record<K, string> = { ...empty };
  try {
    const kept: unknown = JSON.parse(raw ?? 'null');
    if (isRecord(kept))
      for (const field in empty) {
        const text = kept[field];
        if (typeof text === 'string') draft[field] = text;
      }
  } catch {
    // Nothing that can be read: as if nothing was typed.
  }
  return draft;
}

function read(form: string): string | null {
  try {
    return sessionStorage.getItem(keyOf(form));
  } catch {
    return null;
  }
}

function keep(form: string, draft: Record<string, string>): void {
  try {
    if (Object.values(draft).some(Boolean))
      sessionStorage.setItem(keyOf(form), JSON.stringify(draft));
    else sessionStorage.removeItem(keyOf(form));
  } catch {
    // Nothing to do: see above.
  }
}

/** Every form's, for whoever signs out by choice: the next person here must not read them. */
export function forgetDrafts(): void {
  try {
    for (const key of Object.keys(sessionStorage))
      if (key.startsWith(keyOf(''))) sessionStorage.removeItem(key);
  } catch {
    // Nothing to do: see above.
  }
}

/**
 * A form's texts, kept until they are sent: `const [draft, set, clear] = useDraft('report',
 * EMPTY)`. `empty` is made once, outside the component, and names the fields.
 */
export function useDraft<K extends string>(form: string, empty: Readonly<Record<K, string>>) {
  const [draft, setDraft] = useState(() => parseDraft(read(form), empty));
  const set = useCallback(
    (field: K, text: string) =>
      setDraft((now) => {
        const next = { ...now, [field]: text };
        keep(form, next);
        return next;
      }),
    [form],
  );
  const clear = () => {
    keep(form, empty);
    setDraft({ ...empty });
  };
  return [draft, set, clear] as const;
}
