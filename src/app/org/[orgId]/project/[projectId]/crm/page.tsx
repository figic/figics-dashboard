'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Notice, PageHeader } from '@/components/ui/page-header';
import { createApi } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';

export default function CrmDashboardPage() {
  const { orgId, projectId } = useParams<{ orgId: string; projectId: string }>();
  const { session } = useSession();
  const api = session ? createApi(session.token) : null;
  const stats = useQuery({
    queryKey: ['crm-stats', orgId, projectId],
    enabled: Boolean(api),
    queryFn: () => api!.crmStats(orgId, projectId),
  });
  const base = `/org/${orgId}/project/${projectId}/crm`;

  return (
    <div className="section-page">
      <PageHeader
        eyebrow="CRM"
        title="Dashboard"
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="ghost">
              <Link href={`${base}/leads`}>Leads</Link>
            </Button>
            <Button asChild>
              <Link href={`${base}/forms/new`}>New form</Link>
            </Button>
          </div>
        }
      />
      {stats.isLoading ? <p className="text-muted">Loading project CRM stats</p> : null}
      {stats.error ? <Notice>{stats.error.message}</Notice> : null}
      {stats.data ? (
        <>
          <div className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCell label="Open leads" value={stats.data.leadsOpen} href={`${base}/leads`} />
            <StatCell label="Won leads" value={stats.data.leadsWon} href={`${base}/leads`} />
            <StatCell label="Contacts" value={stats.data.contactsTotal} href={`${base}/contacts`} />
            <StatCell
              label="Submissions (24h)"
              value={stats.data.submissionsLast24h}
              href={`${base}/forms`}
            />
          </div>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
            <section>
              <h2 className="mb-3 text-sm tracking-wide text-muted uppercase">Recent activity</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
                {stats.data.recentActivity.map((item) => (
                  <li key={item.id} className="px-3 py-3 text-sm">
                    <p className="font-medium">{item.summary}</p>
                    <p className="text-xs text-muted">
                      {item.type}
                      {item.createdAt ? ` · ${new Date(item.createdAt).toLocaleString()}` : ''}
                    </p>
                  </li>
                ))}
                {!stats.data.recentActivity.length ? (
                  <li className="px-3 py-3 text-sm text-muted">No activity yet</li>
                ) : null}
              </ul>
            </section>
            <section>
              <h2 className="mb-3 text-sm tracking-wide text-muted uppercase">Snapshot</h2>
              <div className="overflow-hidden rounded-lg border border-line bg-panel text-sm">
                <Row label="Leads total" value={stats.data.leadsTotal} />
                <Row label="Forms" value={stats.data.formsTotal} />
                <Row label="Published forms" value={stats.data.formsPublished} />
                <Row label="Submissions" value={stats.data.submissionsTotal} />
              </div>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}

function StatCell({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link
      href={href}
      className="rounded-lg border border-line bg-panel p-4 transition hover:bg-panel-2"
    >
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-2 font-display text-5xl leading-none">{value}</p>
    </Link>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-2 last:border-0">
      <span className="text-muted">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
