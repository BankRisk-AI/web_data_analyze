import { useState } from "react";
import { useLoad } from "../../hooks/useAsync";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api/client";
import type { IndicatorSeries } from "../../api/types";
import { ErrorBox, Spinner } from "../../components/Common";

export function RawIndicatorPage() {
  const { indicatorId } = useParams();
  const params = new URLSearchParams(window.location.search);
  const bankId = Number(params.get("bank_id"));
  const [data, setData] = useState<IndicatorSeries | null>(null);
  const [error, setError] = useState<unknown>(null);
  useLoad(
    () => api.indicatorSeries(Number(indicatorId), bankId),
    setData,
    setError,
    [indicatorId, bankId],
  );
  return (
    <div>
      <p>
        <Link to={`/banks/${bankId}`}>← Bank panel</Link>
      </p>
      <h1>Raw indicator series</h1>
      <ErrorBox error={error} />
      {!data ? (
        <Spinner />
      ) : !data.rows.length ? (
        <p className="muted">No raw observations.</p>
      ) : (
        <div className="table-wrap">
          <table aria-label="Raw indicator observations">
            <thead>
              <tr>
                <th>Period</th>
                <th>Value</th>
                <th>Source edition</th>
                <th>Source code</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row, i) => (
                <tr key={i}>
                  <td>{String(row.period ?? "")}</td>
                  <td>{String(row.value ?? "")}</td>
                  <td>{String(row.source_edition ?? row.edition ?? "")}</td>
                  <td>{String(row.source_code ?? row.code ?? "")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
