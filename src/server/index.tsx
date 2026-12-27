import { Suspense, useEffect, type ReactNode } from 'react';
import type { Strings } from '../i18n/strings';
import type { Route } from '../router/route';
import { refreshAccount } from './account';
import { HAS_SERVER } from './api';
import { Admin, Privacy } from './later';
import { askMessage } from './messageStore';
import { sendError } from './sendError';
import { SignedIn } from './SignedIn';
import { SignIn } from './SignIn';
import { useAccount } from './session';
import { useCounted } from './useCounted';

// Everything on the site that exists only with a server. The rest of the site touches it here
// and in ErrorBoundary and Settings, between `server:start` and `server:end` marks, so
// `npm run no-server` can take it all out (scripts/no-server.ts).

/** The screens a server adds, by the first part of their address. */
export function serverPages(
  t: Strings,
  { parts, params }: Route,
): Record<string, { title: string; page: ReactNode }> {
  if (!HAS_SERVER) return {};
  const later = (page: ReactNode) => <Suspense>{page}</Suspense>;
  return {
    privacy: { title: t.privacy, page: later(<Privacy />) },
    admin: { title: t.admin.title, page: later(<Admin />) },
    'sign-in': { title: t.signIn, page: <SignIn back={params.get('back') ?? '/'} /> },
    'signed-in': { title: t.signIn, page: <SignedIn code={parts[1] ?? ''} params={params} /> },
  };
}

/** Hears the errors no screen caught, before the first screen is drawn. */
export function listenForErrors(): void {
  window.addEventListener('error', (e) => sendError(e.error));
  window.addEventListener('unhandledrejection', (e) => sendError(e.reason));
}

/** Once, when the site opens: the account and the message to everyone are asked for, and the visit is counted. */
export function useServer(): void {
  const signedIn = useAccount() !== undefined;
  useEffect(() => {
    if (!HAS_SERVER) return;
    void refreshAccount();
    void askMessage();
  }, []);
  useCounted('visit');
  useCounted('account', signedIn);
}
