'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Notice, PageHeader } from '@/components/ui/page-header';
import { createApi } from '@/lib/api/client';
import type { Contact } from '@/lib/api/types';
import { useSession } from '@/lib/auth/session';

export default function CrmContactsPage() {
  const { orgId, projectId } = useParams<{ orgId: string; projectId: string }>();
  const { session } = useSession();
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState<string>();
  const api = session ? createApi(session.token) : null;
  const contacts = useQuery({
    queryKey: ['crm-contacts', orgId, projectId, q],
    enabled: Boolean(api),
    queryFn: () => api!.contacts(orgId, projectId, q ? { q } : undefined),
  });
  const detail = useQuery({
    queryKey: ['crm-contact', orgId, projectId, selectedId],
    enabled: Boolean(api && selectedId),
    queryFn: () => api!.contact(orgId, projectId, selectedId!),
  });

  return (
    <div className="section-page">
      <PageHeader eyebrow="CRM" title="Contacts" />
      <div className="mb-4 max-w-sm">
        <Field label="Search">
          <Input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Name, email, phone" />
        </Field>
      </div>
      {contacts.isLoading ? <p className="text-muted">Loading contacts</p> : null}
      {contacts.error ? <Notice>{contacts.error.message}</Notice> : null}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
        <div className="overflow-x-auto rounded-lg border border-line bg-panel">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="px-3 py-3 font-medium">Name</th>
                <th className="px-3 py-3 font-medium">Email</th>
                <th className="px-3 py-3 font-medium">Company</th>
              </tr>
            </thead>
            <tbody>
              {contacts.data?.data.map((contact: Contact) => (
                <tr key={contact.id} className="border-t border-line">
                  <td className="px-3 py-3">
                    <button className="text-left hover:text-accent" onClick={() => setSelectedId(contact.id)}>
                      {contact.fullName}
                    </button>
                  </td>
                  <td className="px-3 py-3 text-muted">{contact.email}</td>
                  <td className="px-3 py-3 text-muted">{contact.company}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {selectedId ? (
          <aside className="rounded-lg border border-line bg-panel p-4">
            {detail.isLoading ? <p className="text-muted">Loading contact</p> : null}
            {detail.error ? <Notice>{detail.error.message}</Notice> : null}
            {detail.data ? (
              <div className="grid gap-5 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs tracking-wide text-muted uppercase">Contact</p>
                    <h2 className="font-display text-3xl">{detail.data.fullName}</h2>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedId(undefined)}>
                    Close
                  </Button>
                </div>
                <p className="text-muted">
                  {[detail.data.email, detail.data.phone, detail.data.company].filter(Boolean).join(' · ')}
                </p>
                <section>
                  <h3 className="mb-2 text-xs tracking-wide text-muted uppercase">Leads</h3>
                  <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
                    {detail.data.leads.map((lead) => (
                      <li key={lead.id} className="px-3 py-2">
                        {lead.title} · {lead.status} · {lead.source}
                      </li>
                    ))}
                    {!detail.data.leads.length ? <li className="px-3 py-2 text-muted">No linked leads</li> : null}
                  </ul>
                </section>
                <section>
                  <h3 className="mb-2 text-xs tracking-wide text-muted uppercase">Form submissions</h3>
                  <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
                    {detail.data.submissions.map((submission) => (
                      <li key={submission.id} className="px-3 py-2">
                        {submission.formSlug} v{submission.formVersion}
                      </li>
                    ))}
                    {!detail.data.submissions.length ? (
                      <li className="px-3 py-2 text-muted">No submissions</li>
                    ) : null}
                  </ul>
                </section>
                <section>
                  <h3 className="mb-2 text-xs tracking-wide text-muted uppercase">Activity</h3>
                  <ul className="divide-y divide-line border border-line">
                    {detail.data.activities.map((activity) => (
                      <li key={activity.id} className="px-3 py-2">
                        <p className="text-xs uppercase text-accent">{activity.type}</p>
                        <p>{activity.summary}</p>
                      </li>
                    ))}
                    {!detail.data.activities.length ? (
                      <li className="px-3 py-2 text-muted">No activity yet</li>
                    ) : null}
                  </ul>
                </section>
              </div>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
