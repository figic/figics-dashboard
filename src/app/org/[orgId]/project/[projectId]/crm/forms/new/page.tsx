'use client';

import { useParams } from 'next/navigation';
import { FormBuilder } from '@/components/crm/form-builder';

export default function NewCrmFormPage() {
  const { orgId, projectId } = useParams<{ orgId: string; projectId: string }>();
  return <FormBuilder orgId={orgId} projectId={projectId} />;
}
