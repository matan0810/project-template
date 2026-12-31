import { expect, it } from 'vitest';
import type { AuditLine, GroupView } from '../../../shared/groups/view';
import { GROUP_STRINGS } from '../../i18n/groups';
import { groupData, groupSheets } from './groupData';

const group: GroupView = {
  id: 'group-id',
  name: 'Trip',
  me: 'ada-id',
  members: [
    { id: 'ada-id', nickname: 'Ada', role: 'owner', waiting: false },
    { id: 'ben-id', nickname: '=Ben', role: 'member', waiting: true },
  ],
};
const log: AuditLine[] = [
  { id: 1, at: 0, action: 'member.add', actor: 'ada-id', subject: 'ben-id' },
  { id: 2, at: 0, action: 'member.remove', actor: 'ada-id', subject: 'gone-id' },
  { id: 3, at: 0, action: 'owner.change', actor: null, subject: 'ada-id' },
];
const NOW = new Date('2026-01-02T03:04:05Z');

it('holds names and never an id, and the log only for whoever may read it', () => {
  expect(JSON.stringify(groupData(group, NOW, log))).not.toMatch(/-id/);
  expect(JSON.stringify(groupSheets(group, GROUP_STRINGS.en, log))).not.toMatch(/-id/);
  expect(groupData(group, NOW)).not.toHaveProperty('log');
  expect(groupSheets(group, GROUP_STRINGS.en)).toHaveLength(1);
});

it('says in the tables what the screen says, in each language', () => {
  for (const g of Object.values(GROUP_STRINGS)) {
    const sheets = groupSheets(group, g, log);
    for (const { head, rows } of sheets)
      for (const row of rows) expect(row).toHaveLength(head.length);
    expect(sheets[1]?.rows).toEqual([
      [new Date(0), 'Ada', `${g.acts['member.add']}: =Ben`],
      [new Date(0), 'Ada', `${g.acts['member.remove']}: ${g.gone}`],
      [new Date(0), null, `${g.acts['owner.change']}: Ada`],
    ]);
  }
});
