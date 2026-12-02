import type { MlRow } from "../../../api/bnmMl";

export function MlTable({ rows }: { rows: MlRow[] }) {
  return (
    <div className="table-wrap">
      <table aria-label="Scoruri ML pe perioade">
        <thead><tr><th>Perioada</th><th className="num">Scor</th>
          <th>Rang</th><th>Peste prag</th><th>Regim</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.period}>
              <td>{r.period}</td>
              <td className="num">{r.score.toFixed(3)}</td>
              <td>{r.rank} din {r.banks_in_period}</td>
              <td>{r.above_threshold ? "da" : "nu"}</td>
              <td>{r.regime ? r.regime.regime : "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
