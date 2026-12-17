'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { CMS_UI_ENABLED } from '@/lib/access';

export default function CmsPage() {
  const { orgId, projectId } = useParams<{ orgId: string; projectId: string }>();
  const router = useRouter();

  useEffect(() => {
    if (!CMS_UI_ENABLED) {
      router.replace(`/org/${orgId}/project/${projectId}/crm`);
    }
  }, [CMS_UI_ENABLED, orgId, projectId, router]);

  return <p className="section-page text-muted">CMS is paused while we finish CRM.</p>;
}
