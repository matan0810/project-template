import { useCallback, useEffect, useState } from 'react';
import type { Answer, Failure } from './api';

/**
 * Something of the server's, asked for when the screen opens. `load` is made with `useCallback`:
 * a new one asks again. `show` puts in its place what a change answered with.
 */
export function useLoaded<T>(load: () => Promise<Answer<T>>) {
  const [value, show] = useState<T>();
  const [error, setError] = useState<Failure>();
  const take = useCallback((answer: Answer<T>) => {
    setError(answer.ok ? undefined : answer.error);
    if (answer.ok) show(answer.value);
  }, []);
  useEffect(() => {
    let live = true;
    void load().then((answer) => live && take(answer));
    return () => {
      live = false;
    };
  }, [load, take]);
  return { value, error, show, retry: () => void load().then(take) };
}
