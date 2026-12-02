import type { AsyncState } from "../../hooks/useAsync";
import type { PublicPeriod } from "../../api/publicData";
import { ErrorBox, Spinner } from "../../components/Common";

const n = (v: number) => v.toLocaleString();

export function PeriodsSection(
  { periods }: { periods: AsyncState<PublicPeriod[]> },
) {
  const list = periods.data;
  return (
    <section aria-label="Public periods">
      <h2>Active public reporting periods</h2>
      <ErrorBox error={periods.error} />
      {periods.loading && <Spinner />}
      {list && list.length === 0 && (
        <p className="muted">No public periods are available.</p>)}
      {list && list.length > 0 && (
        <div className="table-wrap">
          <table aria-label="Public periods">
            <thead><tr><th>Period</th><th>Version</th><th>Import</th>
              <th className="num">OTH rows</th>
              <th className="num">CRE rows</th>
              <th className="num">MRK rows</th>
              <th className="num">SOV rows</th></tr></thead>
            <tbody>{list.map((p) => (
              <tr key={p.version_id}>
                <td>Q{p.quarter} {p.year} ({p.period_end})</td>
                <td>{p.version_id}</td><td>#{p.import_id}</td>
                <td className="num">{n(p.rows_oth)}</td>
                <td className="num">{n(p.rows_cre)}</td>
                <td className="num">{n(p.rows_mrk)}</td>
                <td className="num">{n(p.rows_sov)}</td>
              </tr>))}</tbody>
          </table>
        </div>)}
    </section>
  );
}
