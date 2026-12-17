'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { createApi } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';

export default function HomePage() {
  const router = useRouter();
  const { session, ready } = useSession();
  const orgs = useQuery({
    queryKey: ['orgs', session?.user.id],
    enabled: Boolean(session),
    queryFn: () => createApi(session!.token).orgs(),
  });

  useEffect(() => {
    if (!ready) return;
    if (!session) {
      router.replace('/login');
      return;
    }
    if (!orgs.data) return;
    if (orgs.data.length === 0) {
      router.replace(session.user.platformRole ? '/admin' : '/onboarding');
      return;
    }
    router.replace(`/org/${orgs.data[0].id}`);
  }, [ready, session, orgs.data, router]);

  return (
    <div className="grid min-h-screen place-items-center text-muted">
      {orgs.error ? orgs.error.message : 'Routing your workspace'}
    </div>
  );
}
