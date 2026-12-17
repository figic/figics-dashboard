'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';
import { Notice, PageHeader } from '@/components/ui/page-header';
import { TabSelect } from '@/components/ui/tab-select';
import { ApiError, createApi } from '@/lib/api/client';
import type { Lead, LeadSource } from '@/lib/api/types';
import { useSession } from '@/lib/auth/session';

const schema = z.object({
  fullName: z.string().min(1, 'Name is required').max(120),
  email: z.union([z.literal(''), z.email()]),
  company: z.string().max(120).optional(),
  phone: z.string().max(40).optional(),
});

const SOURCES: Array<{ id: LeadSource | ''; label: string }> = [
  { id: '', label: 'All sources' },
  { id: 'manual', label: 'Manual' },
  { id: 'website_form', label: 'Website form' },
  { id: 'website_lead', label: 'Website lead' },
];

export default function CrmLeadsPage() {
  const { orgId, projectId } = useParams<{ orgId: string; projectId: string }>();
  const { session } = useSession();
  const queryClient = useQueryClient();
  const [view, setView] = useState<'board' | 'table'>('board');
  const [source, setSource] = useState<LeadSource | ''>('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [error, setError] = useState<string>();
  const api = session ? createApi(session.token) : null;
  const board = useQuery({
    queryKey: ['crm-board', orgId, projectId],
    enabled: Boolean(api),
    queryFn: () => api!.board(orgId, projectId),
  });
  const leads = useQuery({
    queryKey: ['crm-leads', orgId, projectId, source],
    enabled: Boolean(api),
    queryFn: () => api!.leads(orgId, projectId, source ? { source } : undefined),
  });
  const form = useForm<{ fullName: string; email: string; company?: string; phone?: string }>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', company: '', phone: '' },
  });
  const create = useMutation({
    mutationFn: async (values: { fullName: string; email: string; company?: string; phone?: string }) => {
      const pipeline = board.data?.pipeline;
      const stage = pipeline?.stages.slice().sort((a, b) => a.order - b.order)[0];
      if (!pipeline || !stage) throw new ApiError('Create a pipeline before adding leads', 400);
      return api!.createLead(orgId, projectId, {
        fullName: values.fullName,
        email: values.email || undefined,
        company: values.company,
        phone: values.phone,
        pipelineId: pipeline.id,
        stageId: stage.id,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['crm-board', orgId, projectId] }),
        queryClient.invalidateQueries({ queryKey: ['crm-leads', orgId, projectId] }),
      ]);
      setOpen(false);
      form.reset();
    },
    onError: (caught) => setError(caught instanceof ApiError ? caught.message : 'Could not create the lead'),
  });

  const filteredColumns = board.data
    ? {
        ...board.data,
        columns: board.data.columns.map((column) => ({
          ...column,
          leads: source ? column.leads.filter((lead) => lead.source === source) : column.leads,
        })),
      }
    : null;

  return (
    <div className="section-page">
      <PageHeader
        eyebrow="CRM"
        title="Leads"
        action={
          <div className="flex flex-wrap gap-2">
            <Select
              className="w-40"
              value={source}
              onValueChange={(value) => setSource(value as LeadSource | '')}
              options={SOURCES.map((item) => ({ value: item.id, label: item.label }))}
            />
            <TabSelect
              level={2}
              value={view}
              onValueChange={(value) => setView(value as 'board' | 'table')}
              items={[
                { value: 'board', label: 'Board' },
                { value: 'table', label: 'Table' },
              ]}
            />
            <Button onClick={() => setOpen(true)}>Add lead</Button>
          </div>
        }
      />
      {board.isLoading || leads.isLoading ? <p className="text-muted">Loading pipeline</p> : null}
      {board.error ? <Notice>{board.error.message}</Notice> : null}
      {view === 'board' && filteredColumns ? (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {filteredColumns.columns.map((column) => (
            <section
              key={column.stage.id}
              className="w-64 shrink-0 overflow-hidden rounded-lg border border-line bg-panel"
            >
              <h2 className="border-b border-line px-3 py-2 text-xs tracking-wide text-muted uppercase">
                {column.stage.name}
              </h2>
              <div className="divide-y divide-line">
                {column.leads.map((lead) => (
                  <button
                    key={lead.id}
                    className="w-full p-3 text-left hover:bg-panel-2"
                    onClick={() => setSelected(lead)}
                  >
                    <p className="font-medium">{lead.title}</p>
                    <p className="text-sm text-muted">
                      {lead.contactSnapshot.company || lead.contactSnapshot.email || lead.source}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          ))}
          {filteredColumns.truncated ? <Notice>Showing the latest 200 leads.</Notice> : null}
        </div>
      ) : null}
      {view === 'table' && leads.data ? (
        <div className="overflow-x-auto rounded-lg border border-line bg-panel">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="px-3 py-3 font-medium">Title</th>
                <th className="px-3 py-3 font-medium">Contact</th>
                <th className="px-3 py-3 font-medium">Source</th>
                <th className="px-3 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {leads.data.data.map((lead) => (
                <tr key={lead.id} className="border-t border-line">
                  <td className="px-3 py-3">
                    <button className="text-left hover:text-accent" onClick={() => setSelected(lead)}>
                      {lead.title}
                    </button>
                  </td>
                  <td className="px-3 py-3 text-muted">
                    {lead.contactSnapshot.fullName}
                    {lead.contactSnapshot.email ? ` · ${lead.contactSnapshot.email}` : ''}
                  </td>
                  <td className="px-3 py-3">{lead.source}</td>
                  <td className="px-3 py-3">{lead.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <Modal title="New lead" open={open} onOpenChange={setOpen}>
        <form
          className="grid gap-4"
          noValidate
          onSubmit={form.handleSubmit((values) => {
            setError(undefined);
            create.mutate(values);
          })}
        >
          <Field label="Full name" error={form.formState.errors.fullName?.message}>
            <Input {...form.register('fullName')} />
          </Field>
          <Field label="Email" error={form.formState.errors.email?.message}>
            <Input type="email" {...form.register('email')} />
          </Field>
          <Field label="Phone">
            <Input {...form.register('phone')} />
          </Field>
          <Field label="Company">
            <Input {...form.register('company')} />
          </Field>
          {error ? <p className="text-sm text-magenta">{error}</p> : null}
          <Button type="submit" disabled={create.isPending}>
            Save lead
          </Button>
        </form>
      </Modal>
      {selected && api ? (
        <LeadDrawer
          lead={selected}
          stages={board.data?.pipeline.stages ?? []}
          orgId={orgId}
          projectId={projectId}
          token={session!.token}
          onClose={() => setSelected(null)}
          onMoved={async (stageId) => {
            setSelected((current) => (current ? { ...current, stageId } : current));
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ['crm-board', orgId, projectId] }),
              queryClient.invalidateQueries({ queryKey: ['crm-leads', orgId, projectId] }),
            ]);
          }}
        />
      ) : null}
    </div>
  );
}

function LeadDrawer({
  lead,
  stages,
  orgId,
  projectId,
  token,
  onClose,
  onMoved,
}: {
  lead: Lead;
  stages: Array<{ id: string; name: string }>;
  orgId: string;
  projectId: string;
  token: string;
  onClose: () => void;
  onMoved: (stageId: string) => Promise<void>;
}) {
  const api = createApi(token);
  const [note, setNote] = useState('');
  const activities = useQuery({
    queryKey: ['crm-activities', lead.id],
    queryFn: () => api.activities(orgId, projectId, lead.id),
  });
  const move = useMutation({
    mutationFn: (stageId: string) => api.moveLead(orgId, projectId, lead.id, stageId),
    onSuccess: (_lead, stageId) => onMoved(stageId),
  });
  const add = useMutation({
    mutationFn: () => api.addNote(orgId, projectId, lead.id, note),
    onSuccess: async () => {
      setNote('');
      await activities.refetch();
    },
  });

  return (
    <aside className="fixed inset-y-0 right-0 z-30 w-[min(24rem,100%)] overflow-y-auto border-l border-line bg-panel p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-wide text-muted uppercase">Lead</p>
          <h2 className="font-display text-4xl">{lead.title}</h2>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
      <dl className="mt-4 grid gap-2 text-sm">
        <div>
          <dt className="text-muted">Contact</dt>
          <dd>{lead.contactSnapshot.fullName}</dd>
          {lead.contactSnapshot.email ? <dd className="text-muted">{lead.contactSnapshot.email}</dd> : null}
          {lead.contactSnapshot.phone ? <dd className="text-muted">{lead.contactSnapshot.phone}</dd> : null}
          {lead.contactSnapshot.company ? <dd className="text-muted">{lead.contactSnapshot.company}</dd> : null}
        </div>
        <div>
          <dt className="text-muted">Source</dt>
          <dd>{lead.source}</dd>
          {lead.sourceMeta?.formSlug ? <dd className="text-muted">Form: {lead.sourceMeta.formSlug}</dd> : null}
          {lead.sourceMeta?.pageUrl ? <dd className="text-muted">{lead.sourceMeta.pageUrl}</dd> : null}
          {lead.sourceMeta?.eventName ? <dd className="text-muted">Event: {lead.sourceMeta.eventName}</dd> : null}
        </div>
      </dl>
      <div className="mt-4 grid gap-1.5 text-sm">
        <span className="text-muted">Stage</span>
        <Select
          value={lead.stageId}
          onValueChange={(value) => move.mutate(value)}
          options={stages.map((stage) => ({ value: stage.id, label: stage.name }))}
        />
      </div>
      <h3 className="mt-6 text-xs tracking-wide text-muted uppercase">Timeline</h3>
      <ul className="mt-2 divide-y divide-line overflow-hidden rounded-lg border border-line">
        {activities.data?.data.map((activity) => (
          <li key={activity.id} className="p-3 text-sm">
            <p className="text-xs text-accent uppercase">{activity.type}</p>
            <p className="mt-1">{activity.summary}</p>
          </li>
        ))}
      </ul>
      <form
        className="mt-4 grid gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (note.trim()) add.mutate();
        }}
      >
        <Textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a note" />
        <Button type="submit" disabled={add.isPending}>
          Add note
        </Button>
      </form>
    </aside>
  );
}
