import type { Point } from "@/lib/admin/metrics";

/** Compact category comparison. The labels and numbers are the content; bars are decoration. */
export function BarList({ data, label, share }: { data: Point[]; label: string; share?: boolean }) {
  const max = Math.max(...data.map((p) => p.value), 0);
  const total = data.reduce((sum, p) => sum + p.value, 0);
  if (max === 0) return <p className="py-6 text-center text-muted">No data for this selection.</p>;

  return (
    <ul aria-label={label} className="space-y-3">
      {data.map((p) => (
        <li key={p.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">{p.label}</span>
            <span className="shrink-0 font-medium tabular-nums">
              {p.value}
              {share && <span className="ml-2 inline-block w-9 text-right font-normal text-muted">{Math.round((p.value / total) * 100)}%</span>}
            </span>
          </div>
          <div aria-hidden className="mt-1 h-1.5 overflow-hidden rounded-full bg-soft">
            <div className="h-full rounded-full bg-primary" style={{ width: `${(p.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
