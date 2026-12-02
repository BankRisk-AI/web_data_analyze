import { publicData, type Dataset } from "../../api/publicData";
import { useAsync } from "../../hooks/useAsync";
import { AmountStats } from "../charts/AmountStats";
import { ErrorBox, Spinner } from "../Common";

export function ProfileView(
  { version, dataset }: { version: number; dataset: Dataset },
) {
  const q = useAsync(() => publicData.profile(version, dataset),
    [version, dataset]);
  const d = q.data;
  return (
    <section aria-label="Profile">
      <ErrorBox error={q.error} />
      {q.loading && <Spinner label="Loading profile ..." />}
      {d && <p className="muted">{d.rows.toLocaleString()} rows</p>}
      {d && d.columns.length === 0 && (
        <p className="muted" role="status">No column profile.</p>)}
      {d && d.columns.length > 0 && (
        <div className="table-wrap">
          <table aria-label="Column profile">
            <thead><tr><th>Column</th><th className="num">Nulls</th>
              <th className="num">Distinct</th></tr></thead>
            <tbody>{d.columns.map((c) => (
              <tr key={c.name}><td>{c.name}</td>
                <td className="num">{c.nulls.toLocaleString()}</td>
                <td className="num">{c.distinct.toLocaleString()}</td>
              </tr>))}
            </tbody>
          </table>
        </div>)}
      {d && <AmountStats stats={d.amount} />}
    </section>
  );
}
