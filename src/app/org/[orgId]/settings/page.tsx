'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ApiKeysPanel } from '@/components/org/api-keys-panel';
import { useWorkspace } from '@/components/shell/use-workspace';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/field';
import { Notice, PageHeader } from '@/components/ui/page-header';
import { canManageTeam, inviteRoles } from '@/lib/access';
import { ApiError, createApi } from '@/lib/api/client';
import type { OrgRole } from '@/lib/api/types';

const profileSchema = z.object({ name: z.string().min(2, 'Use at least 2 characters').max(80) });
const inviteSchema = z.object({
  email: z.email(),
  role: z.enum(['superAdmin', 'admin', 'support', 'billing', 'member']),
});

export default function SettingsPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const workspace = useWorkspace(orgId);
  const queryClient = useQueryClient();
  const [error, setError] = useState<string>();
  const roles = inviteRoles(workspace.org?.role);
  const profile = useForm<{ name: string }>({
    resolver: zodResolver(profileSchema),
    values: { name: workspace.org?.name ?? '' },
  });
  const invite = useForm<{ email: string; role: OrgRole }>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '', role: roles[0] ?? 'member' },
  });
  const members = useQuery({
    queryKey: ['members', orgId],
    enabled: Boolean(workspace.session),
    queryFn: () => createApi(workspace.session!.token).members(orgId),
  });
  const saveProfile = useMutation({
    mutationFn: (name: string) => createApi(workspace.session!.token).updateOrg(orgId, { name }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orgs'] }),
  });
  const sendInvite = useMutation({
    mutationFn: (values: { email: string; role: OrgRole }) =>
      createApi(workspace.session!.token).invite(orgId, values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['members', orgId] });
      invite.reset({ email: '', role: roles[0] ?? 'member' });
    },
    onError: (caught) => setError(caught instanceof ApiError ? caught.message : 'Invite failed'),
  });

  return (
    <div className="section-page grid gap-8">
      <PageHeader eyebrow="Organization" title="Team" />
      <form
        className="grid max-w-md gap-4"
        noValidate
        onSubmit={profile.handleSubmit((values) => saveProfile.mutate(values.name))}
      >
        <Field label="Organization name" error={profile.formState.errors.name?.message}>
          <Input {...profile.register('name')} />
        </Field>
        <Button type="submit" variant="ghost" disabled={saveProfile.isPending}>
          Save profile
        </Button>
      </form>
      <form
        className="grid max-w-md gap-4"
        noValidate
        onSubmit={invite.handleSubmit((values) => {
          setError(undefined);
          sendInvite.mutate(values);
        })}
      >
        <Field label="Invite by email" error={invite.formState.errors.email?.message}>
          <Input type="email" {...invite.register('email')} />
        </Field>
        <Field label="Role">
          <Select
            value={invite.watch('role')}
            onValueChange={(value) => invite.setValue('role', value as OrgRole)}
            options={roles.map((role) => ({ value: role, label: role }))}
          />
        </Field>
        {error ? <p className="text-sm text-magenta">{error}</p> : null}
        <Button type="submit" disabled={sendInvite.isPending}>
          Invite member
        </Button>
      </form>
      {members.isLoading ? <p className="text-muted">Loading members</p> : null}
      {members.error ? <Notice>{members.error.message}</Notice> : null}
      <ul className="divide-y divide-line border border-line">
        {members.data?.map((member) => (
          <li key={member.id} className="flex items-center justify-between gap-4 px-4 py-3">
            <div>
              <p>{member.user?.name ?? 'Unknown user'}</p>
              <p className="text-sm text-muted">{member.user?.email}</p>
            </div>
            <span className="text-sm text-accent">{member.role}</span>
          </li>
        ))}
      </ul>
      {workspace.session && canManageTeam(workspace.org?.role) ? (
        <ApiKeysPanel orgId={orgId} token={workspace.session.token} allowlist={workspace.org?.plan.allowlist ?? []} />
      ) : null}
    </div>
  );
}
