import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { Health, Meta, PublicPeriod, PublicPreview } from "../api/types";
import { Badge, ErrorBox, Spinner, statusKind } from "../components/Common";

export function SystemPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [periods, setPeriods] = useState<PublicPeriod[] | null>(null);
  const [version, setVersion] = useState<number | null>(null);
  const [dataset, setDataset] = useState("");
  const [preview, setPreview] = useState<PublicPreview | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    Promise.all([api.health(), api.meta(), api.periods()])
      .then(([h, m, p]) => { setHealth(h); setMeta(m); setPeriods(p); setVersion(p[0]?.version_id ?? null); })
      .catch(setError);
  }, []);
  useEffect(() => {
    if (version === null || !dataset) { setPreview(null); return; }
    api.publicPreview(version, dataset, { page, page_size: 10 }).then(setPreview).catch(setError);
  }, [version, dataset, page]);

  const datasets = meta?.file_types.filter((name) => ["tr_oth", "tr_cre", "tr_mrk", "tr_sov"].includes(name)) ?? [];
  return <div>
    <h1>System and public data</h1>
    <ErrorBox error={error} />
    {!health || !meta || !periods ? <Spinner /> : <>
      <section className="status-card">
        <h2>Service status <Badge kind={statusKind(health.status)}>{health.status}</Badge></h2>
        <p className="muted">Version {health.version} · database {health.database ? "available" : "unavailable"} · modules: {health.modules.join(", ")}</p>
        {health.worker_hint && <div className="warning">{health.worker_hint}</div>}
        {health.queue && <p className="muted">Queue: {health.queue.pending} pending, {health.queue.processing} processing, {health.queue.failed_last_24h} failed in 24h</p>}
      </section>
      <section>
        <h2>Active public reporting periods</h2>
        {periods.length === 0 ? <p className="muted">No public periods are available.</p> : <div className="table-wrap"><table>
          <thead><tr><th>Period</th><th>Version</th><th>Import</th><th className="num">OTH rows</th><th className="num">CRE rows</th><th className="num">MRK rows</th></tr></thead>
          <tbody>{periods.map((p) => <tr key={p.version_id}><td>Q{p.quarter} {p.year} ({p.period_end})</td><td>{p.version_id}</td><td>#{p.import_id}</td><td className="num">{p.rows_oth.toLocaleString()}</td><td className="num">{p.rows_cre.toLocaleString()}</td><td className="num">{p.rows_mrk.toLocaleString()}</td></tr>)}</tbody>
        </table></div>}
      </section>
      <section>
        <h2>Public dataset preview</h2>
        <div className="row gap"><label>Version <select value={version ?? ""} onChange={(e) => { setVersion(Number(e.target.value)); setPage(1); }}>{periods.map((p) => <option key={p.version_id} value={p.version_id}>{p.version_id} · Q{p.quarter} {p.year}</option>)}</select></label>
          <label>Dataset <select value={dataset} onChange={(e) => { setDataset(e.target.value); setPage(1); }}><option value="">Choose dataset</option>{datasets.map((d) => <option key={d} value={d}>{d}</option>)}</select></label></div>
        {preview && <><div className="table-wrap"><table><thead><tr>{preview.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{preview.rows.map((row, i) => <tr key={i}>{preview.columns.map((c) => <td key={c}>{String(row[c] ?? "")}</td>)}</tr>)}</tbody></table></div>
          <div className="row gap"><span className="muted">{preview.total.toLocaleString()} rows · page {preview.page} of {preview.pages}</span><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button disabled={page >= preview.pages} onClick={() => setPage(page + 1)}>Next</button></div></>}
      </section>
    </>}
  </div>;
}
