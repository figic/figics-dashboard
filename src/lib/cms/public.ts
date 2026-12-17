import { revalidateTag } from 'next/cache';
import { apiBaseUrl } from '../api/client';

export function cmsTags(projectId: string, entryId?: string) {
  return entryId ? [`project-${projectId}-cms`, `entry-${entryId}`] : [`project-${projectId}-cms`];
}

export function revalidateCmsTags(input: { projectId?: string; entryId?: string }) {
  if (input.projectId) revalidateTag(`project-${input.projectId}-cms`, { expire: 0 });
  if (input.entryId) revalidateTag(`entry-${input.entryId}`, { expire: 0 });
}

export async function fetchPublishedCms(input: {
  orgSlug: string;
  projectSlug: string;
  modelSlug: string;
  projectId?: string;
  entrySlug?: string;
  entryId?: string;
}) {
  const suffix = input.entrySlug ? `/${input.entrySlug}` : '';
  const tags = [
    ...(input.projectId ? [`project-${input.projectId}-cms`] : []),
    ...(input.entryId ? [`entry-${input.entryId}`] : []),
  ];
  try {
    const response = await fetch(
      `${apiBaseUrl}/v1/public/cms/${input.orgSlug}/${input.projectSlug}/${input.modelSlug}${suffix}`,
      tags.length ? { next: { tags } } : { cache: 'no-store' },
    );
    if (!response.ok) return null;
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}
