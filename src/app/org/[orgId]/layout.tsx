import { Suspense } from 'react';
import { OrgShell } from '@/components/shell/org-shell';

export default function OrgLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center text-sm text-muted">Opening workspace</div>
      }
    >
      <OrgFrame params={params}>{children}</OrgFrame>
    </Suspense>
  );
}

async function OrgFrame({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;
  return <OrgShell orgId={orgId}>{children}</OrgShell>;
}
