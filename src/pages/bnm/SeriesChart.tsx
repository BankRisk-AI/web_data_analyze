import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip,
  XAxis, YAxis,
} from "recharts";
import type { BnmSeriesPoint } from "../../api/bnm";

const LINES = [
  ["total_capital_ratio", "Total capital", "#2f6f9f"],
  ["tier1_ratio", "Tier 1 / CET1", "#287a55"],
  ["npl_ratio", "NPL ratio", "#a33b3b"],
  ["lcr", "LCR", "#b9682c"],
] as const;

export function SeriesChart({ points }: { points: BnmSeriesPoint[] }) {
  const data = points.map((p) => ({ period: p.period, ...p.indicators }));
  const present = LINES.filter(([k]) => data.some((d) => d[k] != null));
  if (!present.length) return <p className="muted">No indicators.</p>;
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="period" /><YAxis /><Tooltip /><Legend />
        {present.map(([k, name, color]) => (
          <Line key={k} dataKey={k} name={name} stroke={color}
            connectNulls isAnimationActive={false} dot={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
