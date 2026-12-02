import {
  CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip,
  XAxis, YAxis,
} from "recharts";
import type { Scatter as ScatterData } from "../../api/publicData";

interface Dot { lei_code: string; x: number; y: number }
type Pt = ScatterData["points"][number];

const complete = (p: Pt): p is Dot => p.x !== null && p.y !== null;

function Tip({ active, payload, itemX, itemY }: {
  active?: boolean; payload?: { payload: Dot }[];
  itemX: string; itemY: string;
}) {
  const d = active ? payload?.[0]?.payload : undefined;
  if (!d) return null;
  return (
    <div role="tooltip" style={{ background: "#fff", padding: 8,
      border: "1px solid #dbe3eb", borderRadius: 6 }}>
      <strong>{d.lei_code}</strong>
      <div>{itemX}: {d.x}</div><div>{itemY}: {d.y}</div>
    </div>
  );
}

export function ScatterPlot({ data }: { data: ScatterData }) {
  const { item_x: itemX, item_y: itemY, period } = data;
  const dots = data.points.filter(complete);
  const missing = data.points.length - dots.length;
  const caption = `${itemX} × ${itemY} · period ${period}`;
  const note = missing > 0
    && <p className="muted">{missing} points without values</p>;
  if (!dots.length) {
    return <><p className="muted" role="status">
      No points for {caption}.</p>{note}</>;
  }
  return (
    <figure>
      <figcaption>{caption} · {dots.length} points</figcaption>
      {note}
      <div role="img" data-testid="scatter"
        aria-label={`Scatter plot of ${caption}, ${dots.length} points; `
          + "the values are in the table below."}>
        <ResponsiveContainer width="100%" height={300}>
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" dataKey="x" name={itemX} />
            <YAxis type="number" dataKey="y" name={itemY} />
            <Tooltip content={<Tip itemX={itemX} itemY={itemY} />} />
            <Scatter data={dots} fill="#2f6f9f"
              isAnimationActive={false} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <details>
        <summary>Show the points as a table</summary>
        <table aria-label="Scatter points">
          <thead><tr><th>LEI</th><th className="num">{itemX}</th>
            <th className="num">{itemY}</th></tr></thead>
          <tbody>{dots.slice(0, 200).map((d, i) => (
            <tr key={i}><td>{d.lei_code}</td>
              <td className="num">{d.x}</td>
              <td className="num">{d.y}</td></tr>))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
