'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { homeFor } from '@/lib/access';
import { ApiError, createApi } from '@/lib/api/client';
import type { Organization } from '@/lib/api/types';
import { useSession } from '@/lib/auth/session';

const orgSchema = z.object({ name: z.string().min(2, 'Use at least 2 characters').max(80) });
const projectSchema = z.object({ name: z.string().min(2, 'Use at least 2 characters').max(80) });

export default function OnboardingPage() {
  const router = useRouter();
  const { session, ready } = useSession();
  const [org, setOrg] = useState<Organization>();
  const [error, setError] = useState<string>();
  const orgForm = useForm<{ name: string }>({ resolver: zodResolver(orgSchema), defaultValues: { name: '' } });
  const projectForm = useForm<{ name: string }>({
    resolver: zodResolver(projectSchema),
    defaultValues: { name: '' },
  });

  useEffect(() => {
    if (ready && !session) router.replace('/login');
  }, [ready, session, router]);

  async function createOrg(values: { name: string }) {
    if (!session) return;
    setError(undefined);
    try {
      setOrg(await createApi(session.token).createOrg(values));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not create the organization');
    }
  }

  async function createProject(values: { name: string }) {
    if (!session || !org) return;
    setError(undefined);
    try {
      const project = await createApi(session.token).createProject(org.id, values);
      router.replace(homeFor({ ...org, role: 'superAdmin' }, project.id));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not create the project');
    }
  }

  return (
    <main className="mx-auto grid min-h-screen w-full max-w-lg content-center gap-6 px-6">
      <p className="text-xs tracking-[0.18em] text-accent uppercase">Onboarding</p>
      <h1 className="font-display text-6xl leading-none">{org ? 'Create the first project' : 'Name the organization'}</h1>
      {org ? (
        <form className="grid gap-4" noValidate onSubmit={projectForm.handleSubmit(createProject)}>
          <Field label="Project" error={projectForm.formState.errors.name?.message}>
            <Input placeholder="Website" {...projectForm.register('name')} />
          </Field>
          <Button type="submit" disabled={projectForm.formState.isSubmitting}>
            Open CRM
          </Button>
        </form>
      ) : (
        <form className="grid gap-4" noValidate onSubmit={orgForm.handleSubmit(createOrg)}>
          <Field label="Organization" error={orgForm.formState.errors.name?.message}>
            <Input placeholder="Northwind Studio" {...orgForm.register('name')} />
          </Field>
          <Button type="submit" disabled={orgForm.formState.isSubmitting}>
            Continue
          </Button>
        </form>
      )}
      {error ? <p className="text-sm text-magenta">{error}</p> : null}
    </main>
  );
}
