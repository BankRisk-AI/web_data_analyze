import { useState } from "react";
import { publicData, type Dataset } from "../../api/publicData";
import { useAsync } from "../../hooks/useAsync";
import { ErrorBox, Spinner } from "../Common";

const cell = (v: unknown): string =>
  v === null || v === undefined ? ""
    : typeof v === "object" ? "…" : String(v);

export function PreviewTable(
  { version, dataset, pageSize = 10 }:
  { version: number; dataset: Dataset; pageSize?: number },
) {
  const [page, setPage] = useState(1);
  const q = useAsync(
    () => publicData.preview(version, dataset,
      { page, page_size: pageSize }),
    [version, dataset, page, pageSize]);
  const d = q.data;
  return (
    <section aria-label="Preview">
      <ErrorBox error={q.error} />
      {q.loading && !d && <Spinner />}
      {d && d.rows.length === 0 && (
        <p className="muted" role="status">
          This dataset has no rows in this version.</p>)}
      {d && d.rows.length > 0 && (
        <div className="table-wrap">
          <table aria-label="Preview rows">
            <thead><tr>{d.columns.map((c) => <th key={c}>{c}</th>)}</tr>
            </thead>
            <tbody>{d.rows.map((row, i) => (
              <tr key={i}>{d.columns.map((c) => (
                <td key={c}>{cell(row[c])}</td>))}</tr>))}
            </tbody>
          </table>
        </div>)}
      {d && (
        <div className="row gap">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous</button>
          <span className="muted">{d.total.toLocaleString()} rows · page{" "}
            {d.page} of {d.pages}</span>
          <button disabled={page >= d.pages}
            onClick={() => setPage(page + 1)}>Next</button>
        </div>)}
    </section>
  );
}
