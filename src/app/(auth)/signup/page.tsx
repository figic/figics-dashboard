'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { ApiError, createFigicsClient, unwrap } from '@/lib/api/client';
import { writeSession } from '@/lib/auth/session';

const schema = z.object({
  name: z.string().min(2, 'Name is too short').max(80),
  email: z.email('Enter a valid email'),
  password: z.string().min(8, 'Use at least 8 characters').max(72),
});

type FormValues = z.infer<typeof schema>;

export default function SignupPage() {
  const router = useRouter();
  const [formError, setFormError] = useState<string>();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '' },
  });

  async function onSubmit(values: FormValues) {
    setFormError(undefined);
    try {
      const result = await unwrap(
        await createFigicsClient().POST('/v1/auth/signup', { body: values }),
      );
      writeSession({ token: result.accessToken, user: result.user });
      router.replace('/');
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Could not create the account');
    }
  }

  return (
    <form className="grid w-full max-w-sm gap-4" noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <div>
        <p className="text-xs tracking-[0.18em] text-accent uppercase">Create account</p>
        <h2 className="font-display text-6xl leading-none">Start a workspace</h2>
      </div>
      <Field label="Name" error={form.formState.errors.name?.message}>
        <Input autoComplete="name" {...form.register('name')} />
      </Field>
      <Field label="Email" error={form.formState.errors.email?.message}>
        <Input type="email" autoComplete="email" {...form.register('email')} />
      </Field>
      <Field label="Password" error={form.formState.errors.password?.message}>
        <Input type="password" autoComplete="new-password" {...form.register('password')} />
      </Field>
      {formError ? <p className="text-sm text-magenta">{formError}</p> : null}
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? 'Creating account' : 'Continue'}
      </Button>
      <p className="text-sm text-muted">
        Already have an account?{' '}
        <Link className="text-accent" href="/login">
          Sign in
        </Link>
      </p>
    </form>
  );
}
