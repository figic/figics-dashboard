'use client';

import { useQuery } from '@tanstack/react-query';
import { createApi } from '@/lib/api/client';
import { canViewProjects } from '@/lib/access';
import { useSession } from '@/lib/auth/session';

export function useWorkspace(orgId: string) {
  const { session, ready } = useSession();
  const orgs = useQuery({
    queryKey: ['orgs', session?.user.id],
    enabled: Boolean(session),
    queryFn: () => createApi(session!.token).orgs(),
  });
  const org = orgs.data?.find((item) => item.id === orgId);
  const canLoadProjects = Boolean(org && canViewProjects(org.role));
  const projects = useQuery({
    queryKey: ['projects', orgId],
    enabled: Boolean(session && canLoadProjects),
    queryFn: () => createApi(session!.token).projects(orgId),
  });

  return {
    ready,
    session,
    org,
    orgs: orgs.data ?? [],
    projects: projects.data?.data ?? [],
    isLoading: !ready || orgs.isLoading || (canLoadProjects && projects.isLoading),
    error: (orgs.error ?? projects.error) as Error | null,
  };
}
