'use server';

import { revalidateCmsTags } from '@/lib/cms/public';

export async function revalidatePublishedContent(input: { projectId: string; entryId?: string }) {
  revalidateCmsTags(input);
}
