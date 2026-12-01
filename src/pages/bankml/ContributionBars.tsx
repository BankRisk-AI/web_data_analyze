import {
  Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip,
  XAxis, YAxis,
} from "recharts";
import type { MlContribution } from "../../api/mlScores";
import { groupContributions } from "./helpers";

const UP = "#a33b3b";
const DOWN = "#2f6f9f";

export function ContributionBars({ items }: { items: MlContribution[] }) {
  const { groups, missing } = groupContributions(items);
  if (!groups.length && !missing.length) {
    return <p className="muted">No contributions stored.</p>;
  }
  const signed = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(3)}`;
  return (
    <div>
      <h3>Top contributions</h3>
      <ResponsiveContainer width="100%" height={36 * groups.length + 30}>
        <BarChart data={groups} layout="vertical"
          margin={{ left: 16, right: 16 }}>
          <XAxis type="number" />
          <YAxis type="category" dataKey="label" width={130} />
          <Tooltip formatter={(v) => signed(Number(v))} />
          <ReferenceLine x={0} stroke="#607080" />
          <Bar dataKey="value" isAnimationActive={false}>
            {groups.map((g) => (
              <Cell key={g.base} fill={g.value >= 0 ? UP : DOWN} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <ul aria-label="Contributions" className="muted">
        {groups.map((g) => (
          <li key={g.base}>{g.label}: {signed(g.value)}</li>
        ))}
      </ul>
      <p className="muted">
        <span style={{ color: UP }}>■</span> raises the risk score ·{" "}
        <span style={{ color: DOWN }}>■</span> lowers the risk score
      </p>
      {missing.length > 0 && (
        <p className="muted" aria-label="Missing-value effects">
          Missing-value effect:{" "}
          {missing.map((g) => `${g.label} ${signed(g.value)}`).join(", ")}
        </p>
      )}
    </div>
  );
}
