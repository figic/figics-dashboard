export function PageHeader({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs tracking-[0.18em] text-accent uppercase">{eyebrow}</p>
        <h1 className="font-display text-5xl leading-none md:text-6xl">{title}</h1>
      </div>
      {action}
    </div>
  );
}

export function Notice({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-line bg-panel px-3 py-2 text-sm text-muted">{children}</p>;
}
