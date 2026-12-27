/** The Worker's origin (package.json's `api`), or '' for a site that has no server yet. */
export const API_ORIGIN: string = __API_ORIGIN__;
export const HAS_SERVER = API_ORIGIN !== '';

/** Calls the Worker. Undefined when it did not answer: no network, or a server that is down. */
export async function callApi(
  method: string,
  path: string,
  {
    body,
    token,
    invite,
    keepalive,
  }: { body?: unknown; token?: string; invite?: string; keepalive?: boolean } = {},
): Promise<Response | undefined> {
  try {
    return await fetch(`${API_ORIGIN}${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(invite ? { 'X-Invite': invite } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive,
    });
  } catch {
    return undefined;
  }
}
