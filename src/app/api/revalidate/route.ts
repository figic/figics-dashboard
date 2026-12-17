import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { revalidateCmsTags } from '@/lib/cms/public';

const payload = z.object({
  projectId: z.string().min(1).optional(),
  entryId: z.string().min(1).optional(),
});

export async function POST(request: Request) {
  const expected = process.env.REVALIDATION_SECRET;
  const provided = request.headers.get('x-revalidation-secret');
  if (!expected || !provided || !safeEqual(provided, expected)) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const json: unknown = await request.json().catch(() => null);
  const parsed = payload.safeParse(json);
  if (!parsed.success || (!parsed.data.projectId && !parsed.data.entryId)) {
    return NextResponse.json(
      { message: 'Provide projectId, entryId, or both' },
      { status: 400 },
    );
  }

  revalidateCmsTags(parsed.data);
  return NextResponse.json({ revalidated: true, ...parsed.data });
}

function safeEqual(provided: string, expected: string) {
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}
