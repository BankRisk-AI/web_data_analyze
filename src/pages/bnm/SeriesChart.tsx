import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip,
  XAxis, YAxis,
} from "recharts";
import type { BnmSeriesPoint } from "../../api/bnm";
import { pct } from "../../lib/format";
import {
  chartRows, levelKeys, levelName, type ChartRow,
} from "./levels";

export const LINES = [
  ["total_capital_ratio", "Total capital", "#2f6f9f"],
  ["tier1_ratio", "Tier 1 / CET1", "#287a55"],
  ["npl_ratio", "NPL ratio", "#a33b3b"],
  ["lcr", "LCR", "#b9682c"],
] as const;

interface TipProps {
  active?: boolean; label?: string;
  payload?: { dataKey: string; name: string; value: number;
    payload: ChartRow }[];
}
function Tip({ active, label, payload }: TipProps) {
  if (!active || !payload?.length) return null;
  const sources = payload[0].payload.sources as Record<string, string>;
  return (
    <div role="tooltip" style={{ background: "#fff", padding: 8,
      border: "1px solid #dbe3eb", borderRadius: 6 }}>
      <strong>{label}</strong>
      {payload.map((p) => (
        <div key={p.dataKey}>{p.name}: {pct(p.value, 2)}
          {sources[p.dataKey] && (
            <span className="muted"> · {sources[p.dataKey]}</span>)}
        </div>
      ))}
    </div>
  );
}

/** Text alternative: the plotted values, in percent. */
function DataTable({ rows }: { rows: ChartRow[] }) {
  const cols = LINES.filter(([k]) => rows.some((r) => r[k] != null));
  return (
    <details>
      <summary>Show the values as a table</summary>
      <table aria-label="Indicator values">
        <thead><tr><th>Quarter</th>
          {cols.map(([k, n]) => <th key={k}>{n} (%)</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.period}><td>{r.period}</td>
              {cols.map(([k]) => (
                <td key={k} className="num">{pct(r[k] as number | null, 2)}
                </td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function SeriesChart({ points }: { points: BnmSeriesPoint[] }) {
  const data = chartRows(points);
  const present = LINES.filter(([k]) => data.some((d) => d[k] != null));
  if (!present.length) return <p className="muted">No indicators.</p>;
  const keys = levelKeys(data, present.map(([k]) => k));
  const color = (key: string) =>
    present.find(([k]) => key.endsWith(k))?.[2] ?? "#607080";
  return (
    <div>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="period" />
          <YAxis tickFormatter={(v: number) => pct(v, 0)} width={64} />
          <Tooltip content={<Tip />} /><Legend />
          {present.map(([k, name, c]) => (
            <Line key={k} dataKey={k} name={name} stroke={c}
              connectNulls isAnimationActive={false} dot={false} />
          ))}
          {keys.map((k) => (
            <Line key={k} dataKey={k} name={levelName(k)} type="stepAfter"
              stroke={color(k)} strokeDasharray={k.startsWith("min_")
                ? "6 4" : "2 3"} strokeOpacity={0.8} dot={false}
              isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
      <DataTable rows={data} />
    </div>
  );
}
