import {
  Area, CartesianGrid, ComposedChart, Line, ReferenceArea,
  ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { MlRow } from "../../../api/bnmMl";
import { regimeRuns } from "./regime";

const f3 = (v: number) => v.toFixed(3);

export function chartSummary(rows: MlRow[], threshold: number): string {
  if (!rows.length) return "No scores.";
  const s = rows.map((r) => r.score);
  return `Score per period, ${rows[0].period} to `
    + `${rows[rows.length - 1].period}: from ${f3(Math.min(...s))} to `
    + `${f3(Math.max(...s))}; threshold ${f3(threshold)}; `
    + `${rows.filter((r) => r.above_threshold).length} of `
    + `${rows.length} periods above it. Full values are in the table.`;
}

export function MlChart(
  { rows, threshold }: { rows: MlRow[]; threshold: number },
) {
  const data = rows.map((r) => ({
    period: r.period, score: r.score, band: [r.band_min, r.band_max],
  }));
  return (
    <div role="img" aria-label={chartSummary(rows, threshold)}
      data-testid="ml-chart">
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="period" />
          <YAxis domain={[0, 1]} />
          <Tooltip formatter={(v) => Array.isArray(v)
            ? `${f3(v[0])} - ${f3(v[1])}` : f3(Number(v))} />
          {regimeRuns(rows).map((r) => (
            <ReferenceArea key={r.from} x1={r.from} x2={r.to}
              fill="#a33b3b" fillOpacity={0.12} />))}
          <Area dataKey="band" name="Band" stroke="none"
            fill="#2f6f9f" fillOpacity={0.2} isAnimationActive={false} />
          <ReferenceLine y={threshold} stroke="#a33b3b"
            strokeDasharray="6 4" />
          <Line dataKey="score" name="Score" stroke="#2f6f9f"
            isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
      <p className="muted">Line: score. Shaded blue: band min-max. Dashed
        red: threshold {f3(threshold)}. Shaded red: periods under a listed
        regime.</p>
    </div>
  );
}
