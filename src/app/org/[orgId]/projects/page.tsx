'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useWorkspace } from '@/components/shell/use-workspace';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';
import { Notice, PageHeader } from '@/components/ui/page-header';
import { canCreateProjects } from '@/lib/access';
import { ApiError, createApi } from '@/lib/api/client';

const schema = z.object({ name: z.string().min(2, 'Use at least 2 characters').max(80) });

export default function ProjectsPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const workspace = useWorkspace(orgId);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const form = useForm<{ name: string }>({ resolver: zodResolver(schema), defaultValues: { name: '' } });
  const create = useMutation({
    mutationFn: (name: string) => createApi(workspace.session!.token).createProject(orgId, { name }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['projects', orgId] });
      setOpen(false);
      form.reset();
    },
    onError: (caught) => setError(caught instanceof ApiError ? caught.message : 'Could not create the project'),
  });

  return (
    <div className="section-page">
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        action={
          canCreateProjects(workspace.org?.role) ? (
            <Button onClick={() => setOpen(true)}>New project</Button>
          ) : null
        }
      />
      {workspace.projects.length === 0 ? (
        <Notice>No projects yet. The first one unlocks CRM.</Notice>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
          {workspace.projects.map((project) => (
            <li key={project.id} className="flex flex-wrap items-end justify-between gap-4 p-4">
              <div>
                <p className="text-xs tracking-wide text-muted uppercase">{project.status}</p>
                <h2 className="mt-1 font-display text-4xl">{project.name}</h2>
              </div>
              <div className="flex gap-3 text-sm">
                {workspace.org?.enabledModules.crm && workspace.org.role !== 'member' ? (
                  <Link className="text-accent" href={`/org/${orgId}/project/${project.id}/crm`}>
                    CRM
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal title="New project" open={open} onOpenChange={setOpen}>
        <form
          className="grid gap-4"
          noValidate
          onSubmit={form.handleSubmit((values) => {
            setError(undefined);
            create.mutate(values.name);
          })}
        >
          <Field label="Name" error={form.formState.errors.name?.message}>
            <Input {...form.register('name')} />
          </Field>
          {error ? <p className="text-sm text-magenta">{error}</p> : null}
          <Button type="submit" disabled={create.isPending}>
            Create project
          </Button>
        </form>
      </Modal>
    </div>
  );
}
