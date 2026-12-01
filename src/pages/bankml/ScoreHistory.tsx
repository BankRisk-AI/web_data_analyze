import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis,
  YAxis,
} from "recharts";
import type { MlHistoryPeriod } from "../../api/mlScores";
import { DEFAULT_MODE, monthOf } from "./helpers";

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

export function ScoreHistory({ periods }: { periods: MlHistoryPeriod[] }) {
  const data: Row[] = periods.map((p) => ({
    period: monthOf(p.period_end), score: p.score, rank: p.rank,
    n: p.n_scored,
    alert: p.alerts.some((a) => a.setting === DEFAULT_MODE && a.alert),
  }));
  if (!data.length) return <p className="muted">No score history.</p>;
  const flagged = data.filter((d) => d.alert).length;
  return (
    <div>
      <h3>Risk score history</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="period" />
          <YAxis />
          <Tooltip />
          <Line dataKey="score" stroke="#2f6f9f" isAnimationActive={false}
            dot={<AlertDot />} />
        </LineChart>
      </ResponsiveContainer>
      <p className="muted">
        <span style={{ color: "#a33b3b" }}>●</span> period in the top 10%
        alert cut ({flagged} of {data.length}); ranking score, not a
        calibrated probability.
      </p>
    </div>
  );
}
