import {
  CartesianGrid, Line, LineChart, ReferenceDot, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import type { MlHistoryPeriod } from "../../api/mlScores";
import { index01, monthOf } from "../../lib/format";
import { DEFAULT_MODE } from "./helpers";

interface DotProps { cx?: number; cy?: number; payload?: Row }
interface Row {
  period: string; score: number; alert: boolean; rank: number;
  n: number;
}

function AlertDot({ cx, cy, payload }: DotProps) {
  if (cx == null || cy == null || !payload) return <g />;
  return payload.alert
    ? <circle cx={cx} cy={cy} r={5} fill="#a33b3b" />
    : <circle cx={cx} cy={cy} r={2.5} fill="#2f6f9f" />;
}

export function ScoreHistory({ periods, selected }: {
  periods: MlHistoryPeriod[]; selected?: string;
}) {
  const data: Row[] = periods.map((p) => ({
    period: monthOf(p.period_end), score: p.score, rank: p.rank,
    n: p.n_scored,
    alert: p.alerts.some((a) => a.setting === DEFAULT_MODE && a.alert),
  }));
  if (!data.length) return <p className="muted">No score history.</p>;
  const sel = data.find((d) => d.period === selected);
  const flagged = data.filter((d) => d.alert).length;
  return (
    <div>
      <h3>Risk score history</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="period" />
          <YAxis tickFormatter={(v: number) => index01(v, 2)} />
          <Tooltip />
          {sel && <ReferenceDot x={sel.period} y={sel.score} r={9}
            fill="none" stroke="#1b2a3a" strokeWidth={2} />}
          <Line dataKey="score" stroke="#2f6f9f" isAnimationActive={false}
            dot={<AlertDot />} />
        </LineChart>
      </ResponsiveContainer>
      <details>
        <summary>Show the values as a table</summary>
        <table aria-label="Score history">
          <thead><tr><th>Period</th><th>Risk score (0–1)</th><th>Rank</th>
            <th>Top 10% alert</th></tr></thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.period}><td>{d.period}</td>
                <td className="num">{index01(d.score)}</td>
                <td className="num">{d.rank} of {d.n}</td>
                <td>{d.alert ? "alert" : "no alert"}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
      <p className="muted">
        <span style={{ color: "#a33b3b" }}>●</span> period in the top 10%
        alert cut ({flagged} of {data.length}); ranking score, not a
        calibrated probability.
        {sel && ` Selected period: ${sel.period} (ringed).`}
      </p>
    </div>
  );
}
