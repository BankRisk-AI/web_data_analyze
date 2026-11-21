import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client";
import type { MlModel, MlRecord } from "../api/types";
import { Badge, ErrorBox, Spinner, statusKind } from "../components/Common";

const text = (row: MlRecord, ...keys: string[]) => {
  for (const key of keys) if (row[key] != null) return String(row[key]);
  return "";
};
const number = (row: MlRecord, ...keys: string[]) => {
  for (const key of keys) { const value = Number(row[key]); if (Number.isFinite(value)) return value; }
  return null;
};
const array = (row: MlRecord, ...keys: string[]) => {
  for (const key of keys) if (Array.isArray(row[key])) return row[key] as MlRecord[];
  return [];
};
const record = (value: unknown): MlRecord => value && typeof value === "object" && !Array.isArray(value) ? value as MlRecord : {};
function pageData<T>(value: { rows?: T[]; total?: number; page?: number; page_size?: number }) {
  return { rows: value.rows ?? [], total: value.total ?? value.rows?.length ?? 0, page: value.page ?? 1, pageSize: value.page_size ?? 25 };
}
function ModelBadges({ model }: { model: MlRecord }) {
  return <span className="row gap compact">{text(model, "champion", "is_champion") === "true" && <Badge kind="ok">Champion</Badge>}{text(model, "protected", "is_protected") === "true" && <Badge kind="info">Protected</Badge>}</span>;
}

export function JobProgress({ experiment }: { experiment: MlRecord }) {
  const [data, setData] = useState(experiment); const [error, setError] = useState<unknown>(null);
  const id = number(experiment, "experiment_id", "id"); const status = text(data, "status", "job_status").toLowerCase();
  useEffect(() => { setData(experiment); }, [experiment]);
  useEffect(() => {
    if (!id || !["queued", "running", "pending", "started"].includes(status)) return;
    const timer = window.setInterval(() => api.mlExperiment(id).then(setData).catch(setError), 5000);
    return () => window.clearInterval(timer);
  }, [id, status]);
  const progress = number(data, "progress", "percentage") ?? 0;
  return <section aria-label="Job progress"><h2>Job progress</h2><ErrorBox error={error} /><p><Badge kind={statusKind(status)}>{status || "unknown"}</Badge> {text(data, "phase", "stage") || "—"} · {progress}%</p><progress max={100} value={progress} /><p className="muted">Heartbeat: {text(data, "heartbeat_age", "heartbeat_age_seconds") || "—"}</p>{text(data, "error", "error_message") && <p className="bad-text">{text(data, "error", "error_message")}</p>}</section>;
}

export function ModelsPage() {
  const [models, setModels] = useState<MlModel[]>([]); const [total, setTotal] = useState(0); const [page, setPage] = useState(1);
  const [status, setStatus] = useState(""); const [algorithm, setAlgorithm] = useState(""); const [target, setTarget] = useState(""); const [grid, setGrid] = useState(""); const [sort, setSort] = useState("created_at"); const [error, setError] = useState<unknown>(null);
  useEffect(() => { api.mlModels({ page, page_size: 25, status: status || undefined }).then((value) => { const data = pageData(value); setModels(data.rows); setTotal(data.total); }).catch(setError); }, [page, status]);
  const filtered = useMemo(() => models.filter((model) => (!algorithm || text(model, "algorithm").toLowerCase().includes(algorithm.toLowerCase())) && (!target || text(model, "target").toLowerCase().includes(target.toLowerCase())) && (!grid || text(model, "grid").toLowerCase().includes(grid.toLowerCase()))).sort((a, b) => text(a, sort).localeCompare(text(b, sort), undefined, { numeric: true })), [models, algorithm, target, grid, sort]);
  return <div><h1>Models</h1><p className="muted">Read-only model registry.</p><ErrorBox error={error} /><section><div className="row gap"><label>Status<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option><option>ready</option><option>archived</option><option>failed</option></select></label><label>Algorithm<input value={algorithm} onChange={(e) => setAlgorithm(e.target.value)} /></label><label>Target<input value={target} onChange={(e) => setTarget(e.target.value)} /></label><label>Grid<input value={grid} onChange={(e) => setGrid(e.target.value)} /></label><label>Sort<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="created_at">Created date</option><option value="name">Name</option><option value="algorithm">Algorithm</option></select></label></div>
    {!models.length && !error ? <Spinner label="No models found." /> : <div className="table-wrap"><table aria-label="Models"><thead><tr><th>Name</th><th>Algorithm</th><th>Target / grid</th><th>Status</th><th>Badges</th><th>PR-AUC</th><th>ROC-AUC</th><th>Created</th></tr></thead><tbody>{filtered.map((model, index) => { const id = number(model, "model_id", "id"); return <tr key={id ?? index}><td>{id ? <Link to={`/models/${id}`}>{text(model, "name", "model_name") || `Model ${id}`}</Link> : text(model, "name", "model_name")}</td><td>{text(model, "algorithm") || "—"}</td><td>{text(model, "target") || "—"} / {text(model, "grid") || "—"}</td><td><Badge kind={statusKind(text(model, "status"))}>{text(model, "status") || "unknown"}</Badge></td><td><ModelBadges model={model} /></td><td className="num">{number(model, "pooled_pr_auc", "pr_auc")?.toFixed(3) ?? "—"}</td><td className="num">{number(model, "pooled_roc_auc", "roc_auc")?.toFixed(3) ?? "—"}</td><td>{text(model, "created_at") || "—"}</td></tr>; })}{!filtered.length && <tr><td colSpan={8} className="muted">No models match these filters.</td></tr>}</tbody></table></div>}
    <div className="row gap"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span className="muted">Page {page} · {total.toLocaleString()} models</span><button disabled={page * 25 >= total} onClick={() => setPage(page + 1)}>Next</button></div>
  </section></div>;
}

function MetricTable({ title, rows }: { title: string; rows: MlRecord[] }) {
  if (!rows.length) return null;
  return <section><h2>{title}</h2><div className="table-wrap"><table><thead><tr>{Object.keys(rows[0]).slice(0, 6).map((key) => <th key={key}>{key}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{Object.keys(rows[0]).slice(0, 6).map((key) => <td key={key}>{row[key] == null ? "—" : String(row[key])}</td>)}</tr>)}</tbody></table></div></section>;
}
export function ModelDetailPage() {
  const { id } = useParams(); const [model, setModel] = useState<MlModel | null>(null); const [error, setError] = useState<unknown>(null);
  useEffect(() => { if (id) api.mlModel(Number(id)).then(setModel).catch(setError); }, [id]);
  if (!model) return <div><p><Link to="/models">← Models</Link></p><h1>Model detail</h1><ErrorBox error={error} /><Spinner /></div>;
  const shap = array(model, "shap", "global_shap", "shap_importance").slice(0, 10); const folds = array(model, "fold_metrics", "folds"); const events = array(model, "event_evaluation", "events"); const experimentId = number(model, "experiment_id");
  const chart = shap.map((item) => ({ name: text(item, "feature", "name"), value: number(item, "importance", "value", "mean_abs_shap") ?? 0 }));
  return <div><p><Link to="/models">← Models</Link></p><h1>{text(model, "name", "model_name") || `Model ${id}`}</h1><section><ModelBadges model={model} /><p>{text(model, "algorithm")} · {text(model, "target")} / {text(model, "grid")} · <Badge kind={statusKind(text(model, "status"))}>{text(model, "status")}</Badge></p><p className="muted">Dataset hash: {text(model, "dataset_hash", "content_hash") || "—"} · Seed: {text(model, "seed") || "—"} · Folds: {text(model, "folds") || "—"} · Git commit: {text(model, "git_commit") || "—"} · Artefact SHA: {text(model, "artifact_sha", "artefact_sha") || "—"}</p>{experimentId && <Link to={`/experiments/${experimentId}`}>Open experiment and job</Link>}</section>
    <MetricTable title="Hyperparameters" rows={[record(model.hyperparameters)]} /><MetricTable title="Fold metrics" rows={folds} /><MetricTable title="Event evaluation" rows={events} /><section><h2>Pooled metrics</h2><p>PR-AUC: {number(model, "pooled_pr_auc", "pr_auc")?.toFixed(3) ?? "—"} · ROC-AUC: {number(model, "pooled_roc_auc", "roc_auc")?.toFixed(3) ?? "—"}</p></section>{chart.length > 0 && <section><h2>Global SHAP importance (top 10)</h2><ResponsiveContainer width="100%" height={280}><BarChart data={chart} layout="vertical"><XAxis type="number" /><YAxis dataKey="name" type="category" width={140} /><Tooltip /><Bar dataKey="value" fill="#2463a5" /></BarChart></ResponsiveContainer></section>}</div>;
}

export function ExperimentDetailPage() {
  const { id } = useParams(); const [experiment, setExperiment] = useState<MlRecord | null>(null); const [error, setError] = useState<unknown>(null);
  useEffect(() => { if (id) api.mlExperiment(Number(id)).then(setExperiment).catch(setError); }, [id]);
  return <div><p><Link to="/models">← Models</Link></p><h1>Experiment</h1><ErrorBox error={error} />{!experiment ? <Spinner /> : <><section><p>{text(experiment, "target")} / {text(experiment, "grid")} · Algorithms: {text(experiment, "algorithms") || "—"}</p></section><JobProgress experiment={experiment} /></>}</div>;
}

export function ChampionPredictionsPanel({ bankId }: { bankId: number }) {
  const [rows, setRows] = useState<MlRecord[]>([]); const [error, setError] = useState<unknown>(null);
  useEffect(() => { api.mlPredictions({ page: 1, page_size: 200, champion_only: true }).then((value) => setRows((value.rows ?? []).filter((row) => Number(row.bank_id) === bankId))).catch(setError); }, [bankId]);
  return <section><h2>ML model (experimental)</h2><ErrorBox error={error} />{!rows.length && !error ? <p className="muted">No champion predictions for this bank.</p> : <div className="table-wrap"><table><thead><tr><th>Period</th><th>Champion probability</th><th>Matched FAR</th><th>Max UR 0.9</th></tr></thead><tbody>{rows.map((row, i) => <tr key={i}><td>{text(row, "period")}</td><td>{number(row, "probability", "champion_probability", "prediction")?.toFixed(3) ?? "—"}</td><td>{String(row.matched_far ?? "—")}</td><td>{String(row.max_ur_0_9 ?? "—")}</td></tr>)}</tbody></table></div>}</section>;
}
