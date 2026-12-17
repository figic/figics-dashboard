'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useWorkspace } from '@/components/shell/use-workspace';
import { homeFor } from '@/lib/access';

export default function OrgIndexPage() {
  const params = useParams<{ orgId: string }>();
  const orgId = params.orgId;
  const router = useRouter();
  const workspace = useWorkspace(orgId);

  useEffect(() => {
    if (!workspace.org || workspace.isLoading) return;
    const project = workspace.projects.find((item) => item.status === 'active');
    router.replace(homeFor(workspace.org, project?.id));
  }, [workspace.org, workspace.projects, workspace.isLoading, router]);

  return <p className="text-muted">Choosing a landing page</p>;
}
