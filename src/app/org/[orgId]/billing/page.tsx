'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { Notice, PageHeader } from '@/components/ui/page-header';
import { createApi } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import { coveredGroups, planLabel } from '@/lib/plans';

export default function BillingPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { session } = useSession();
  const billing = useQuery({
    queryKey: ['billing', orgId],
    enabled: Boolean(session),
    queryFn: () => createApi(session!.token).billing(orgId),
  });

  return (
    <div className="section-page">
      <PageHeader eyebrow="Organization" title="Billing" />
      {billing.isLoading ? <p className="text-muted">Loading plan</p> : null}
      {billing.error ? <Notice>{billing.error.message}</Notice> : null}
      {billing.data ? (
        <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
          <section className="border border-line p-4">
            <p className="text-xs tracking-wide text-muted uppercase">Plan</p>
            <p className="mt-2 font-display text-5xl">{planLabel(billing.data.plan)}</p>
            <p className="mt-2 text-sm text-muted">
              {billing.data.plan.type === 'predefined' ? 'Predefined plan' : 'Custom allowlist'} ·{' '}
              {billing.data.billingStatus}
            </p>
            <p className="mt-3 text-sm text-muted">
              {coveredGroups(billing.data.plan.allowlist).map((group) => group.label).join(' · ') ||
                'No features on this plan'}
            </p>
          </section>
          <section className="border border-line">
            <h2 className="border-b border-line px-3 py-2 text-xs tracking-wide text-muted uppercase">Invoices</h2>
            {billing.data.invoices.data.length === 0 ? (
              <p className="px-3 py-3 text-sm text-muted">No invoices yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {billing.data.invoices.data.map((invoice) => (
                  <li key={invoice.id} className="flex justify-between px-3 py-3 text-sm">
                    <span>{invoice.number}</span>
                    <span>
                      {(invoice.amountCents / 100).toLocaleString(undefined, {
                        style: 'currency',
                        currency: invoice.currency,
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
