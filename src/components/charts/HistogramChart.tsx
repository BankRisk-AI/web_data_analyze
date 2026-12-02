import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis,
  YAxis,
} from "recharts";
import type { Histogram } from "../../api/publicData";
import { AmountStats } from "./AmountStats";

const label = (b: { x0: number; x1: number }) => `${b.x0} – ${b.x1}`;

export function HistogramChart({ data }: { data: Histogram }) {
  const { item, period, rows, stats } = data;
  const bars = data.bins.map((b) => ({ ...b, label: label(b) }));
  const caption = `Item ${item} · period ${period}`
    + ` · ${rows.toLocaleString()} rows`;
  if (!bars.length) {
    return <p className="muted" role="status">
      No histogram data for {caption}.</p>;
  }
  return (
    <figure>
      <figcaption>{caption}</figcaption>
      <AmountStats stats={stats} />
      <div role="img" data-testid="histogram"
        aria-label={`Histogram of ${caption}, ${bars.length} bins; `
          + "the values are in the table below."}>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={bars}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name="Count" fill="#2f6f9f"
              isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details>
        <summary>Show the bins as a table</summary>
        <table aria-label="Histogram bins">
          <thead><tr><th>Bin</th><th className="num">Count</th></tr></thead>
          <tbody>{bars.map((b, i) => (
            <tr key={i}><td>{b.label}</td>
              <td className="num">{b.count.toLocaleString()}</td></tr>))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
