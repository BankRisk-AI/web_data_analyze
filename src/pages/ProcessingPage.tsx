import { AdminOnly } from "../auth/AuthProvider";
import { percentValue } from "../lib/format";
import { useLoad } from "../hooks/useAsync";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { DatasetSummary, HistogramResponse, ImportSummary, ItemPage, NullAnalysis, PreviewPage, ProfileResponse, ProcessingConfig, ScatterResponse, ValidationState } from "../api/types";
import { Badge, ErrorBox, Spinner, statusKind } from "../components/Common";

type Tab = "preview" | "profile" | "nulls" | "histogram" | "scatter" | "validation";
const tabs: { id: Tab; label: string }[] = [
  { id: "preview", label: "Preview" }, { id: "profile", label: "Profile" }, { id: "nulls", label: "Null analysis" },
  { id: "histogram", label: "Histogram" }, { id: "scatter", label: "Scatter" }, { id: "validation", label: "Validation" },
];

export function ProcessingPage() {
  const [imports, setImports] = useState<ImportSummary[]>([]);
  const [importId, setImportId] = useState<number | null>(null);
  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [fileId, setFileId] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("preview");
  const [error, setError] = useState<unknown>(null);
  const [config, setConfig] = useState<ProcessingConfig | null>(null);
  const [datasetDetails, setDatasetDetails] = useState<DatasetSummary | null>(null);

  useEffect(() => {
    Promise.all([api.imports(), api.processingConfig()])
      .then(([items, processingConfig]) => { setImports(items); setImportId(items[0]?.import_id ?? null); setConfig(processingConfig); })
      .catch(setError);
  }, []);
  useEffect(() => {
    if (importId === null) return;
    setFileId(null); setDatasets([]);
    api.datasets(importId).then((items) => { setDatasets(items); setFileId(items[0]?.file_id ?? null); }).catch(setError);
  }, [importId]);
  const selected = datasets.find((d) => d.file_id === fileId) ?? null;
  useEffect(() => {
    if (fileId === null) { setDatasetDetails(null); return; }
    api.dataset(fileId).then(setDatasetDetails).catch(setError);
  }, [fileId]);

  return <div>
    <div className="processing-heading"><div><h1>Data processing</h1><p className="muted">Explore staged EBA data and validate an import.</p>{config && <p className="muted">Server limits: {config.max_page_size.toLocaleString()} rows/page, {config.max_bins} histogram bins, {config.max_scatter_points.toLocaleString()} scatter points.</p>}</div><Link to="/imports">Back to imports</Link></div>
    <ErrorBox error={error} />
    <div className="processing-selectors row gap">
      <label>Import
        <select value={importId ?? ""} onChange={(e) => setImportId(Number(e.target.value))} disabled={!imports.length}>
          {!imports.length && <option value="">No imports available</option>}
          {imports.map((i) => <option key={i.import_id} value={i.import_id}>#{i.import_id} · {i.edition_label ?? "no edition"} · {i.status}</option>)}
        </select>
      </label>
      <label>Dataset
        <select value={fileId ?? ""} onChange={(e) => setFileId(Number(e.target.value))} disabled={!datasets.length}>
          {!datasets.length && <option value="">No staged datasets</option>}
          {datasets.map((d) => <option key={d.file_id} value={d.file_id}>{d.file_name} · {d.rows.toLocaleString()} rows</option>)}
        </select>
      </label>
      {selected && <span className="muted">{(datasetDetails ?? selected).columns.length} columns · {(datasetDetails ?? selected).periods.length} periods</span>}
    </div>
    {!imports.length && <Spinner label="Loading imports ..." />}
    {imports.length > 0 && !datasets.length && <div className="warning">This import has no staged datasets. Load an import first or keep its staging tables.</div>}
    {selected && <>
      <div className="tabs" role="tablist">{tabs.map((item) => <button key={item.id} role="tab" aria-selected={tab === item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}>{item.label}</button>)}</div>
      <Analysis tab={tab} file={selected} importId={importId!} onError={setError} />
    </>}
  </div>;
}

function Analysis({ tab, file, importId, onError }: { tab: Tab; file: DatasetSummary; importId: number; onError: (e: unknown) => void }) {
  if (tab === "preview") return <Preview file={file} onError={onError} />;
  if (tab === "profile") return <Profile file={file} onError={onError} />;
  if (tab === "nulls") return <Nulls file={file} onError={onError} />;
  if (tab === "histogram") return <Histogram file={file} onError={onError} />;
  if (tab === "scatter") return <Scatter file={file} onError={onError} />;
  return <Validation importId={importId} onError={onError} />;
}

function Preview({ file, onError }: { file: DatasetSummary; onError: (e: unknown) => void }) {
  const [data, setData] = useState<PreviewPage | null>(null); const [page, setPage] = useState(1); const [period, setPeriod] = useState("");
  useEffect(() => { setData(null); }, [file.file_id, page, period]);
  useLoad(() => api.preview(file.file_id, { page, page_size: 50, period: period || undefined }), setData, onError, [file.file_id, page, period, onError]);
  return <section><h2>{file.file_name} <Badge kind="info">preview</Badge></h2>
    <div className="row gap"><label>Period <select value={period} onChange={(e) => { setPeriod(e.target.value); setPage(1); }}><option value="">All periods</option>{file.periods.map((p) => <option key={p.period}>{p.period}</option>)}</select></label><span className="muted">{data ? `${data.total.toLocaleString()} matching rows · ${data.elapsed_ms} ms` : "Loading ..."}</span></div>
    {!data ? <Spinner /> : <><div className="table-wrap"><table aria-label="Preview rows"><thead><tr>{data.columns.map((c) => <th key={c.name}>{c.name}<small>{c.role}</small></th>)}</tr></thead><tbody>{data.rows.map((row, i) => <tr key={i}>{data.columns.map((c) => <td key={c.name}>{String(row[c.name] ?? "")}</td>)}</tr>)}</tbody></table></div><Pager page={data.page} pages={data.pages} onPage={setPage} /></>}
  </section>;
}

function Profile({ file, onError }: { file: DatasetSummary; onError: (e: unknown) => void }) {
  const [data, setData] = useState<ProfileResponse | null>(null);
  useEffect(() => { setData(null); }, [file.file_id]);
  useLoad(() => api.profile(file.file_id), setData, onError, [file.file_id, onError]);
  if (!data) return <Spinner label="Loading profile ..." />;
  return <section><h2>Column profile</h2><p className="muted">{data.rows.toLocaleString()} rows · amount numeric: {data.amount.numeric.toLocaleString()} · nulls: {data.amount.non_numeric.toLocaleString()}</p><div className="table-wrap"><table aria-label="Column profile"><thead><tr><th>Column</th><th>Role</th><th className="num">Non-null</th><th className="num">Nulls</th><th className="num">Null %</th><th>Top values</th></tr></thead><tbody>{data.columns.map((c) => <tr key={c.name}><td>{c.name}</td><td>{c.role}</td><td className="num">{c.non_null.toLocaleString()}</td><td className="num">{c.nulls.toLocaleString()}</td><td className="num">{percentValue(c.null_pct, 2)}</td><td>{c.top_values.map((v) => `${v.value ?? "∅"} (${v.count})`).join(", ")}</td></tr>)}</tbody></table></div></section>;
}

function Nulls({ file, onError }: { file: DatasetSummary; onError: (e: unknown) => void }) {
  const [by, setBy] = useState<"period" | "item">("period"); const [data, setData] = useState<NullAnalysis | null>(null);
  useEffect(() => { setData(null); }, [file.file_id, by]);
  useLoad(() => api.nulls(file.file_id, { by }), setData, onError, [file.file_id, by, onError]);
  return <section><h2>Null analysis</h2><label>Group by <select value={by} onChange={(e) => setBy(e.target.value as "period" | "item")}><option value="period">Period</option><option value="item">Item</option></select></label>{!data ? <Spinner /> : <div className="table-wrap"><table aria-label="Null analysis"><thead><tr><th>{by}</th><th className="num">Rows</th>{data.columns.map((c) => <th key={c}>{c} null %</th>)}</tr></thead><tbody>{data.groups.map((g) => <tr key={g.group}><td>{g.group}{g.label ? ` · ${g.label}` : ""}</td><td className="num">{g.rows.toLocaleString()}</td>{data.columns.map((c) => <td key={c}>{percentValue(g.null_pct[c] ?? 0, 2)} ({g.nulls[c] ?? 0})</td>)}</tr>)}</tbody></table></div>}</section>;
}

function Histogram({ file, onError }: { file: DatasetSummary; onError: (e: unknown) => void }) {
  const [item, setItem] = useState(""); const [period, setPeriod] = useState(""); const [data, setData] = useState<HistogramResponse | null>(null);
  const [items, setItems] = useState<ItemPage | null>(null);
  useLoad(() => api.items(file.file_id, { page_size: 100 }), setItems, onError, [file.file_id, onError]);
  const hItem = item || items?.items[0]?.item;
  useEffect(() => { if (hItem) { setItem(hItem); setData(null); } }, [file.file_id, hItem, period]);
  useLoad(() => api.histogram(file.file_id, { item: hItem!, period: period || undefined }), setData, onError, [file.file_id, hItem, period, onError], !!hItem);
  const max = Math.max(...(data?.bins.map((b) => b.count) ?? [1]), 1);
  return <section><h2>Amount distribution</h2><div className="row gap"><label>Item <select value={item} onChange={(e) => setItem(e.target.value)}>{items?.items.map((i) => <option key={i.item} value={i.item}>{i.item}{i.label ? ` · ${i.label}` : ""}</option>)}</select></label><label>Period <select value={period} onChange={(e) => setPeriod(e.target.value)}><option value="">All periods</option>{file.periods.map((p) => <option key={p.period}>{p.period}</option>)}</select></label></div>{!data ? <Spinner /> : <><p className="muted">{data.n.toLocaleString()} numeric values · {data.nulls.toLocaleString()} nulls · {data.outside.toLocaleString()} outside bins</p><div className="histogram">{data.bins.map((b) => <div key={`${b.x0}-${b.x1}`} title={`${b.x0} - ${b.x1}: ${b.count}`} style={{ height: `${Math.max(2, b.count / max * 180)}px` }} />)}</div>{data.stats && <p>min {data.stats.min} · median {data.stats.median} · mean {data.stats.mean} · max {data.stats.max}</p>}</>}</section>;
}

function Scatter({ file, onError }: { file: DatasetSummary; onError: (e: unknown) => void }) {
  const [items, setItems] = useState<ItemPage | null>(null); const [x, setX] = useState(""); const [y, setY] = useState(""); const period = file.periods[0]?.period ?? ""; const [data, setData] = useState<ScatterResponse | null>(null);
  useLoad(() => api.items(file.file_id, { page_size: 100 }), (p) => { setItems(p); setX(p.items[0]?.item ?? ""); setY(p.items[1]?.item ?? p.items[0]?.item ?? ""); }, onError, [file.file_id, onError]);
  useEffect(() => { setData(null); }, [file.file_id, x, y, period]);
  useLoad(() => api.scatter(file.file_id, { x_item: x, y_item: y, x_period: period, y_period: period }), setData, onError, [file.file_id, x, y, period, onError], !!x && !!y && !!period);
  return <section><h2>Scatter by bank</h2><div className="row gap"><label>X item <select value={x} onChange={(e) => setX(e.target.value)}>{items?.items.map((i) => <option key={i.item}>{i.item}</option>)}</select></label><label>Y item <select value={y} onChange={(e) => setY(e.target.value)}>{items?.items.map((i) => <option key={i.item}>{i.item}</option>)}</select></label><span className="muted">period {period || "none"}</span></div>{!data ? <Spinner /> : <><p className="muted">{data.n_pairs.toLocaleString()} pairs · Pearson {data.stats.pearson ?? "n/a"} · Spearman {data.stats.spearman ?? "n/a"}</p><div className="scatter"><span className="axis-label">y</span>{data.points.slice(0, 500).map((p) => <i key={p.lei} title={`${p.lei}: ${p.x}, ${p.y}`} style={{ left: `${Math.min(98, Math.max(2, p.x * 10))}%`, bottom: `${Math.min(98, Math.max(2, p.y * 10))}%` }} />)}<span className="axis-label x">x</span></div></>}</section>;
}

function Validation({ importId, onError }: { importId: number; onError: (e: unknown) => void }) {
  const [data, setData] = useState<ValidationState | null>(null); const [running, setRunning] = useState(false);
  const refresh = () => api.validation(importId).then(setData).catch(onError);
  useEffect(() => { refresh(); }, [importId]);
  const run = async () => { setRunning(true); try { await api.queueValidation(importId); await refresh(); } catch (e) { onError(e); } finally { setRunning(false); } };
  return <section><h2>Validation <AdminOnly><button className="primary" onClick={run} disabled={running}>{running ? "Queueing ..." : "Run validation"}</button></AdminOnly></h2>{!data ? <Spinner /> : <>{data.job && <p><Badge kind={statusKind(data.job.status)}>{data.job.status}</Badge> {data.job.progress}% {data.job.message ?? ""}</p>}{data.report ? <><div className="validation-summary"><strong>{data.report.summary.errors} errors</strong><strong>{data.report.summary.warnings} warnings</strong><strong>{data.report.summary.infos} infos</strong><Badge kind={data.report.summary.can_proceed ? "ok" : "bad"}>{data.report.summary.can_proceed ? "Can proceed" : "Blocked"}</Badge></div>{data.report.files.map((f) => <details key={f.file_id}><summary>{f.file_name}: {f.errors} errors, {f.warnings} warnings</summary>{f.issues.map((i) => <div className="issue" key={i.rule}><Badge kind={i.severity === "error" ? "bad" : "warn"}>{i.severity}</Badge> <strong>{i.rule} · {i.title}</strong><p>{i.detail}</p></div>)}</details>)}</> : <p className="muted">No validation report yet.</p>}</>}</section>;
}

function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  return <div className="row gap"><button disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button><span className="muted">Page {page} of {pages}</span><button disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button></div>;
}
