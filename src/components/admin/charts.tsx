"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Point } from "@/lib/admin/metrics";

const FOREST = "#1f3d2f";
const axis = { fontSize: 12, fill: "#625f57" };

/** A chart plus the same numbers as a table for screen readers and keyboard users. */
export function Chart({ title, data, type = "bar" }: { title: string; data: Point[]; type?: "bar" | "line" | "rows" }) {
  if (data.every((p) => p.value === 0)) return <p className="py-10 text-center text-sm text-stone">No data for this selection.</p>;
  const rows = type === "rows";

  return (
    <figure>
      <div aria-hidden className="h-56">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 224 }}>
          {type === "line" ? (
            <LineChart accessibilityLayer={false} data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid stroke="#ebe4d6" vertical={false} />
              <XAxis dataKey="label" tick={axis} minTickGap={20} />
              <YAxis allowDecimals={false} tick={axis} />
              <Tooltip />
              <Line dataKey="value" name={title} stroke={FOREST} strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          ) : (
            <BarChart accessibilityLayer={false} data={data} layout={rows ? "vertical" : "horizontal"} margin={{ top: 8, right: 8, left: rows ? 8 : -24, bottom: 0 }}>
              <CartesianGrid stroke="#ebe4d6" horizontal={!rows} vertical={rows} />
              {rows ? <XAxis type="number" allowDecimals={false} tick={axis} /> : <XAxis dataKey="label" tick={axis} interval={0} />}
              {rows ? <YAxis type="category" dataKey="label" width={130} tick={axis} /> : <YAxis allowDecimals={false} tick={axis} />}
              <Tooltip cursor={{ fill: "#f6f2ea" }} />
              <Bar dataKey="value" name={title} fill={FOREST} isAnimationActive={false} maxBarSize={44} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>{data.map((p) => <tr key={p.label}><th scope="row">{p.label}</th><td>{p.value}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}
