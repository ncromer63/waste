export function PlaceholderPage({ title, version }: { title: string; version: string }) {
  return (
    <section className="rounded-xl border border-dashed border-accent bg-support p-6">
      <h1 className="text-xl font-semibold text-deep">{title}</h1>
      <p className="mt-2 text-sm text-ink/70">Bu ekran {version} sürümünde yapılacak (docs/TASKS.md).</p>
    </section>
  );
}
