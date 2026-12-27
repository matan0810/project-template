import { describe, expect, it } from 'vitest';
import { newId } from '../../../shared/groups/ids';
import { can, CAPABILITIES, ROLES, type Action } from '../../../shared/groups/roles';
import { ROUTES } from '../../src/app';
import { account, call } from '../client';
import { as, family, refusal } from './family';

/**
 * Every address of a group, and the action it needs. The test walks every role over every one,
 * and fails for an address that is not here.
 */
const NEEDS: Record<string, Action> = {
  'GET /groups/:id': 'group.read',
  'DELETE /groups/:id': 'group.delete',
  'POST /groups/:id/name': 'group.name',
  'GET /groups/:id/audit': 'audit.read',
  'GET /groups/:id/link': 'invite.read',
  'POST /groups/:id/invite': 'invite.rotate',
  'POST /groups/:id/names': 'member.add',
  'DELETE /groups/:id/members/me': 'group.read',
  'DELETE /groups/:id/members/:id': 'member.remove',
  'POST /groups/:id/members/:id/release': 'member.release',
  'POST /groups/:id/members/:id/role': 'admin.manage',
};
/** Opened by something else than a role: a session alone, or the invitation. */
const OTHERWISE = [
  'GET /groups',
  'POST /groups',
  'GET /groups/:id/invite',
  'POST /groups/:id/members',
];
const actions = Object.keys(CAPABILITIES) as Action[];
const addressOf = (route: string, groupId: string) => {
  const [method = '', path = ''] = route.split(' ');
  return [method, path.replace(':id', groupId).replace(':id', newId())] as const;
};

describe('the capability table', () => {
  it('names an action for every address of a group', () => {
    const all = ROUTES.map(([method, path]) => `${method} ${path}`);
    expect([...Object.keys(NEEDS), ...OTHERWISE].sort()).toEqual(
      all.filter((route) => route.includes(' /groups')).sort(),
    );
    expect(new Set(Object.values(NEEDS))).toEqual(new Set(actions));
  });

  it('lets a higher role do all that a lower one may', () => {
    for (const action of actions) {
      const allowed = ROLES.map((role) => can(role, action));
      expect(allowed, action).toEqual([...allowed].sort((a, b) => Number(b) - Number(a)));
      expect(can('owner', action)).toBe(true);
    }
  });

  it.each(Object.entries(NEEDS))('%s is for who may %s', async (route, action) => {
    const f = await family();
    const [method, path] = addressOf(route, f.id);
    const people = { member: f.one, admin: f.admin, owner: f.owner };
    // An empty body: whoever may is told so by any answer but "forbidden".
    for (const role of ROLES) {
      const answer = await as(people[role], method, path, method === 'GET' ? undefined : {});
      const refused = answer.status === 403 && (await refusal(answer))[1] === 'forbidden';
      expect(refused, role).toBe(!can(role, action));
    }
  });

  it.each(Object.keys(NEEDS))('%s refuses a guest, and hides from a stranger', async (route) => {
    const f = await family();
    const [method, path] = addressOf(route, f.id);
    const body = method === 'GET' ? undefined : {};
    expect((await call(method, path, { body })).status).toBe(401);
    const stranger = await as(await account('stranger'), method, path, body);
    expect(await refusal(stranger)).toEqual([404, 'not-found']);
  });
});
