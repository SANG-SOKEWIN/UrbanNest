export default function Loading() {
  return (
    <div role="status" className="animate-pulse space-y-4">
      <span className="sr-only">Loading…</span>
      <div className="h-8 w-48 rounded-lg bg-soft" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-[10px] bg-soft" />)}</div>
      <div className="h-64 rounded-[10px] bg-soft" />
    </div>
  );
}
