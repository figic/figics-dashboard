'use client';

import { useParams } from 'next/navigation';
import { FormBuilder } from '@/components/crm/form-builder';

export default function EditCrmFormPage() {
  const { orgId, projectId, formId } = useParams<{
    orgId: string;
    projectId: string;
    formId: string;
  }>();
  return <FormBuilder orgId={orgId} projectId={projectId} formId={formId} />;
}
