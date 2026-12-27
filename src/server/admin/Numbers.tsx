import type { AdminOverview } from '../../../shared/admin';
import { useI18n } from '../../i18n/context';
import { Facts } from './Facts';

/** The site in numbers: totals, and never whose. A project adds its own lines. */
export function Numbers({ overview }: { overview: AdminOverview }) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="numbers">
      <h2 id="numbers">{t.admin.numbers}</h2>
      <Facts
        rows={[
          [t.admin.accounts, String(overview.accounts)],
          // groups:start
          [t.groups, String(overview.groups)],
          // groups:end
          ...overview.uses.map(
            (use) => [t.uses[use.event], t.admin.sums(use.week, use.month)] as const,
          ),
        ]}
      />
      <p>{t.admin.usesHint}</p>
    </section>
  );
}
