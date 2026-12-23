import { HAS_SERVER } from './api';

/**
 * Tells the server about an error, with nothing about the visitor (reportError.ts, fetched
 * only then: a visit with no error downloads none of it). Only the built site: an error in
 * development is on the developer's screen.
 */
export function sendError(error: unknown, crash = false): void {
  if (!import.meta.env.PROD || !HAS_SERVER) return;
  import('./reportError').then((m) => m.reportError(error, crash)).catch(() => undefined);
}
