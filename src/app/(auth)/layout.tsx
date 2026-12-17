export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between border-r border-line bg-panel p-10 lg:flex">
        <p className="font-display text-3xl">Figics OS</p>
        <div>
          <h1 className="max-w-md font-display text-7xl leading-[0.9]">
            CRM and CMS, one workspace.
          </h1>
          <p className="mt-4 max-w-sm text-muted">
            Organizations hold projects. Projects hold pipelines, content models, and media.
          </p>
        </div>
        <p className="text-sm text-muted">Phase 1 · Connect and Workforce stay dark until you turn them on.</p>
      </section>
      <section className="min-h-screen overflow-y-auto p-6">
        <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-sm flex-col justify-center">{children}</div>
      </section>
    </div>
  );
}
