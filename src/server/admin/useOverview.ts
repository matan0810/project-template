import { useCallback, useEffect, useState } from 'react';
import { parseAdminOverview, type AdminOverview } from '../../../shared/admin';
import { callAsAccount } from '../account';
import { showMessage } from '../messageStore';

/** An act of the admin's: true once it was done. */
export type Run = (method: string, path: string, body?: unknown) => Promise<boolean>;

/** Every act answers with the page as it is after it. */
async function ask(...[method, path, body]: Parameters<Run>): Promise<AdminOverview | undefined> {
  const answer = await callAsAccount(method, path, body);
  return answer?.ok ? parseAdminOverview(await answer.json().catch(() => null)) : undefined;
}

/** The admin's page and what can be done on it. */
export function useOverview() {
  const [overview, setOverview] = useState<AdminOverview>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const take = useCallback((next: AdminOverview | undefined) => {
    setFailed(!next);
    if (!next) return;
    setOverview(next);
    // The admin's own page shows the message at once too.
    showMessage(next.message && { he: next.message.he, en: next.message.en });
  }, []);
  useEffect(() => {
    void ask('GET', '/admin').then(take);
  }, [take]);
  const run: Run = async (...act) => {
    setBusy(true);
    const next = await ask(...act);
    take(next);
    setBusy(false);
    return next !== undefined;
  };
  return { overview, failed, busy, run };
}
