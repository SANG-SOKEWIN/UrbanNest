"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Point } from "@/lib/admin/metrics";

const PRIMARY = "#20513d";
const axis = { fontSize: 12, fill: "#66736c" };
const month = new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Series labels arrive as "MM-DD" (daily) or "YYYY-MM" (monthly). */
const pretty = (label: string) =>
  label.length === 7 ? month.format(new Date(`${label}-01T00:00:00Z`)) : day.format(new Date(`2024-${label}T00:00:00Z`));

/** A count over time, with a text summary and the same numbers as a table for assistive technology. */
export function TrendChart({ title, unit, data, height = 220 }: { title: string; unit: string; data: Point[]; height?: number }) {
  const total = data.reduce((sum, p) => sum + p.value, 0);
  if (total === 0) return <p className="flex items-center justify-center text-muted" style={{ height }}>No data for this selection.</p>;
  const peak = data.reduce((best, p) => (p.value > best.value ? p : best));
  // Whole-number ticks with a little headroom, even when counts are tiny.
  const step = Math.max(1, Math.ceil(peak.value / 4));
  const top = step * Math.max(2, Math.ceil((peak.value * 1.1) / step));
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);

  return (
    <figure>
      <figcaption className="sr-only">{`${title}: ${total} ${unit} in total; highest ${peak.value} on ${pretty(peak.label)}.`}</figcaption>
      <div aria-hidden style={{ height }}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height }}>
          {/* Daily and monthly counts are discrete, so bars rather than a joined line. */}
          <BarChart accessibilityLayer={false} data={data} margin={{ top: 6, right: 22, left: -28, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid stroke="#e4e9e6" strokeDasharray="3 4" vertical={false} />
            {/* Tick marks tie each date to its day, including days with no bar. */}
            <XAxis dataKey="label" tick={axis} tickFormatter={pretty} tickLine={{ stroke: "#8a978f" }} tickSize={5} axisLine={{ stroke: "#c9d1cc" }} minTickGap={28} tickMargin={4} />
            <YAxis tick={axis} tickLine={false} axisLine={false} domain={[0, top]} ticks={ticks} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: "#e8f2ec", fillOpacity: 0.7 }}
              labelFormatter={(label) => pretty(String(label))}
              formatter={(value) => [`${value} ${unit}`, ""]}
              separator=""
              contentStyle={{ border: "1px solid #e4e9e6", borderRadius: 8, fontSize: 12, boxShadow: "0 4px 12px rgb(23 34 28 / 0.08)" }}
            />
            <Bar dataKey="value" name={title} fill={PRIMARY} radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>{data.map((p) => <tr key={p.label}><th scope="row">{pretty(p.label)}</th><td>{p.value}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
