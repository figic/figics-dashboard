'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PlansPanel } from '@/components/admin/plans-panel';
import { Notice, PageHeader } from '@/components/ui/page-header';
import { createApi } from '@/lib/api/client';
import { clearSession, useSession } from '@/lib/auth/session';

export default function AdminPage() {
  const router = useRouter();
  const { session, ready } = useSession();
  const [mounted, setMounted] = useState(false);
  const allowed = session?.user.platformRole === 'figicsAdmin' || session?.user.platformRole === 'figicsSupport';
  const orgs = useQuery({
    queryKey: ['admin-orgs'],
    enabled: Boolean(session && allowed),
    queryFn: () => createApi(session!.token).adminOrgs(),
  });
  const users = useQuery({
    queryKey: ['admin-users'],
    enabled: Boolean(session && allowed),
    queryFn: () => createApi(session!.token).adminUsers(),
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace('/login');
    else if (!allowed) router.replace('/');
  }, [ready, session, allowed, router]);

  if (!mounted || !allowed) return <p className="p-8 text-muted">Checking staff access</p>;

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:px-8">
      <div className="flex items-center justify-between">
        <PageHeader eyebrow="Platform" title="Staff" />
        <button
          className="text-sm text-muted"
          onClick={() => {
            clearSession();
            router.replace('/login');
          }}
        >
          Sign out
        </button>
      </div>
      <p className="text-sm text-muted">
        Support access is read-only. Every request is written to platform audit logs.{' '}
        <Link className="text-accent" href="/">
          Back to workspaces
        </Link>
      </p>
      {orgs.error ? <Notice>{orgs.error.message}</Notice> : null}
      <section>
        <h2 className="font-display text-4xl">Organizations</h2>
        <ul className="mt-3 divide-y divide-line border border-line">
          {orgs.data?.data.map((org) => (
            <li key={org.id} className="flex justify-between px-4 py-3 text-sm">
              <span>{org.name}</span>
              <span className="text-muted">{org.slug}</span>
            </li>
          ))}
        </ul>
      </section>
      {session ? (
        <PlansPanel token={session.token} canWrite={session.user.platformRole === 'figicsAdmin'} orgs={orgs.data?.data ?? []} />
      ) : null}
      <section>
        <h2 className="font-display text-4xl">Users</h2>
        <ul className="mt-3 divide-y divide-line border border-line">
          {users.data?.data.map((user) => (
            <li key={user.id} className="flex justify-between px-4 py-3 text-sm">
              <span>{user.email}</span>
              <span className="text-muted">{user.platformRole ?? 'customer'}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
