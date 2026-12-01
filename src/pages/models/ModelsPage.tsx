import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { ModelRow } from "../../api/mlModels";
import { Badge, ErrorBox, Spinner, statusKind } from "../../components/Common";
import { useAsync } from "../../hooks/useAsync";
import { index01, isoDate } from "../../lib/format";

const SIZE = 25;
const SORTS = [["created_at", "Created date"], ["name", "Name"],
  ["algorithm", "Algorithm"]] as const;

export function ModelsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [algorithm, setAlgorithm] = useState("");
  const [target, setTarget] = useState("");
  const [grid, setGrid] = useState("");
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>("created_at");
  const list = useAsync(() => api.mlModels({
    page, page_size: SIZE, status: status || undefined }), [page, status]);
  const has = (v: string, q: string) =>
    !q || v.toLowerCase().includes(q.toLowerCase());
  const rows = useMemo(() => ((list.data?.rows ?? []) as unknown as ModelRow[])
    .filter((m) => has(m.algorithm, algorithm) && has(m.target, target)
      && has(m.grid, grid))
    .sort((a, b) => String(a[sort]).localeCompare(String(b[sort]),
      undefined, { numeric: true })),
  [list.data, algorithm, target, grid, sort]);
  const total = list.data?.total ?? 0;
  return (
    <div>
      <h1>Models</h1>
      <p className="muted">Read-only model registry.</p>
      <ErrorBox error={list.error} />
      <section>
        <div className="row gap">
          <label>Status
            <select value={status} onChange={(e) => {
              setStatus(e.target.value); setPage(1); }}>
              <option value="">All statuses</option>
              <option>champion</option><option>validated</option>
              <option>archived</option>
            </select></label>
          <label>Algorithm
            <input value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value)} /></label>
          <label>Target
            <input value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
          <label>Grid
            <input value={grid} onChange={(e) => setGrid(e.target.value)} />
          </label>
          <label>Sort
            <select value={sort} onChange={(e) =>
              setSort(e.target.value as typeof sort)}>
              {SORTS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select></label>
        </div>
        {list.loading ? <Spinner /> : (
          <div className="table-wrap">
            <table aria-label="Models">
              <thead><tr><th>Name</th><th>Algorithm</th><th>Target / grid</th>
                <th>Status</th><th>Test ROC-AUC</th><th>Test PR-AUC</th>
                <th>Created</th></tr></thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.model_id}>
                    <td><Link to={`/models/${m.model_id}`}>{m.name}</Link></td>
                    <td>{m.algorithm}</td>
                    <td>{m.target} / {m.grid}</td>
                    <td><Badge kind={statusKind(m.status)}>{m.status}</Badge>
                      {m.protected && <> <Badge kind="info">protected</Badge>
                      </>}</td>
                    <td className="num">
                      {index01(m.model_card?.test_metrics?.roc_auc)}</td>
                    <td className="num">
                      {index01(m.model_card?.test_metrics?.pr_auc)}</td>
                    <td>{isoDate(m.created_at)}</td>
                  </tr>
                ))}
                {!rows.length && <tr><td colSpan={7} className="muted">
                  No models match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="row gap">
          <button disabled={page <= 1}
            onClick={() => setPage(page - 1)}>Previous</button>
          <span className="muted">Page {page} · {total.toLocaleString()}
            {" "}models</span>
          <button disabled={page * SIZE >= total}
            onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </section>
    </div>
  );
}
