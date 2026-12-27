import { DataError, type Read } from '../../../shared/check';
import { GROUP_LIMITS } from '../../../shared/groups/limits';
import { REFUSALS, type Refusal } from '../../../shared/groups/refusals';
import { HttpError, readJson } from '../http';

/** A refusal the site has words for. */
export const refuse = (code: Refusal): HttpError => new HttpError(REFUSALS[code], code);

/** A body read by one of `shared/groups/requests.ts`: anything it does not know is refused. */
export async function readBody<T>(request: Request, read: Read<T>): Promise<T> {
  const body = await readJson(request, GROUP_LIMITS.body);
  try {
    return read(body, '');
  } catch (error) {
    if (error instanceof DataError) throw refuse('bad-request');
    throw error;
  }
}
