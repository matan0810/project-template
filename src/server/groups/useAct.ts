import { useState } from 'react';
import type { Answer, Failure } from './api';

/** One request at a time from a form or a window, and why the last one failed. */
export function useAct() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Failure>();
  const act = async <T>(run: () => Promise<Answer<T>>, done: (value: T) => void): Promise<void> => {
    if (busy) return;
    setBusy(true);
    const answer = await run();
    setBusy(false);
    setError(answer.ok ? undefined : answer.error);
    if (answer.ok) done(answer.value);
  };
  return { busy, error, act };
}
