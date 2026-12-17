'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Notice, PageHeader } from '@/components/ui/page-header';
import { createApi } from '@/lib/api/client';
import type { CrmForm } from '@/lib/api/types';
import { useSession } from '@/lib/auth/session';

export default function CrmFormsDashboardPage() {
  const { orgId, projectId } = useParams<{ orgId: string; projectId: string }>();
  const { session } = useSession();
  const api = session ? createApi(session.token) : null;
  const base = `/org/${orgId}/project/${projectId}/crm/forms`;
  const stats = useQuery({
    queryKey: ['crm-forms-stats', orgId, projectId],
    enabled: Boolean(api),
    queryFn: () => api!.formsStats(orgId, projectId),
  });
  const forms = useQuery({
    queryKey: ['crm-forms', orgId, projectId],
    enabled: Boolean(api),
    queryFn: () => api!.forms(orgId, projectId),
  });

  const maxDay = Math.max(1, ...(stats.data?.submissionsByDay.map((point) => point.count) ?? [1]));

  return (
    <div className="section-page">
      <PageHeader
        eyebrow="CRM"
        title="Forms"
        action={
          <Button asChild>
            <Link href={`${base}/new`}>New form</Link>
          </Button>
        }
      />
      {stats.isLoading || forms.isLoading ? <p className="text-muted">Loading forms</p> : null}
      {stats.error ? <Notice>{stats.error.message}</Notice> : null}
      {forms.error ? <Notice>{forms.error.message}</Notice> : null}

      {stats.data ? (
        <>
          <div className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Forms" value={stats.data.formsTotal} />
            <Metric label="Published" value={stats.data.formsPublished} />
            <Metric label="Draft" value={stats.data.formsDraft} />
            <Metric label="Submissions (24h)" value={stats.data.submissionsLast24h} />
          </div>
          <section className="mb-8 rounded-lg border border-line bg-panel p-4">
            <div className="mb-4">
              <h2 className="text-sm tracking-wide text-muted uppercase">Submissions</h2>
              <p className="mt-1 text-sm text-muted">Last 14 days · {stats.data.submissionsTotal} total</p>
            </div>
            <div className="flex h-40 items-end gap-1.5">
              {stats.data.submissionsByDay.map((point) => (
                <div key={point.date} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <div
                    className="w-full rounded-sm bg-accent"
                    style={{ height: `${Math.max(4, (point.count / maxDay) * 100)}%` }}
                    title={`${point.date}: ${point.count}`}
                  />
                  <span className="text-[10px] text-muted">{point.date.slice(5)}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}

      <section className="overflow-x-auto rounded-lg border border-line bg-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-3 py-3 font-medium">Name</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-3 py-3 font-medium">Version</th>
              <th className="px-3 py-3 font-medium">Updated</th>
            </tr>
          </thead>
          <tbody>
            {forms.data?.data.map((form: CrmForm) => (
              <tr key={form.id} className="border-t border-line">
                <td className="px-3 py-3">
                  <Link
                    href={`${base}/${form.id}`}
                    className="font-medium text-ink underline-offset-2 hover:underline"
                  >
                    {form.name}
                  </Link>
                  <p className="text-xs text-muted">{form.slug}</p>
                </td>
                <td className="px-3 py-3 capitalize">{form.status}</td>
                <td className="px-3 py-3">v{form.version}</td>
                <td className="px-3 py-3 text-muted">
                  {form.updatedAt ? new Date(form.updatedAt).toLocaleString() : '—'}
                </td>
              </tr>
            ))}
            {forms.data && !forms.data.data.length ? (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-muted">
                  No forms yet.{' '}
                  <Link href={`${base}/new`} className="underline">
                    Create one
                  </Link>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-line bg-panel p-4">
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-2 font-display text-5xl leading-none">{value}</p>
    </div>
  );
}
