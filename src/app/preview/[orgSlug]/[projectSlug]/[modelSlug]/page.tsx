import { fetchPublishedCms } from '@/lib/cms/public';

export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; projectSlug: string; modelSlug: string }>;
  searchParams: Promise<{ projectId?: string; entry?: string; entryId?: string }>;
}) {
  const [{ orgSlug, projectSlug, modelSlug }, query] = await Promise.all([params, searchParams]);
  const payload = await fetchPublishedCms({
    orgSlug,
    projectSlug,
    modelSlug,
    projectId: query.projectId,
    entrySlug: query.entry,
    entryId: query.entryId,
  });

  return (
    <main className="mx-auto grid min-h-screen max-w-3xl content-start gap-4 px-6 py-10">
      <p className="text-xs tracking-[0.18em] text-accent uppercase">Published CMS</p>
      <h1 className="font-display text-6xl leading-none">
        {orgSlug} / {modelSlug}
      </h1>
      <p className="text-sm text-muted">
        {query.projectId
          ? `Tagged project-${query.projectId}-cms so publish can purge this page.`
          : 'Add ?projectId= to attach the project cache tag.'}
      </p>
      <pre className="overflow-auto border border-line p-4 text-xs">
        {payload ? JSON.stringify(payload, null, 2) : 'No published content.'}
      </pre>
    </main>
  );
}
