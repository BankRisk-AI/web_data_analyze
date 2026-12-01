import { useEffect, useState } from "react";
import { useLoad } from "../hooks/useAsync";
import { api } from "../api/client";
import type {
  Health, Meta, PublicAggregate, PublicDataset, PublicHistogram, PublicPeriod, PublicPreview, PublicProfile, PublicScatter,
} from "../api/types";
import { Badge, ErrorBox, Spinner, statusKind } from "../components/Common";

type AnalysisTab = "profile" | "histogram" | "aggregate" | "scatter";
const analysisTabs: { id: AnalysisTab; label: string }[] = [
  { id: "profile", label: "Profile" }, { id: "histogram", label: "Histogram" },
  { id: "aggregate", label: "Aggregate" }, { id: "scatter", label: "Scatter" },
];

export function SystemPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [periods, setPeriods] = useState<PublicPeriod[] | null>(null);
  const [version, setVersion] = useState<number | null>(null);
  const [dataset, setDataset] = useState("");
  const [preview, setPreview] = useState<PublicPreview | null>(null);
  const [page, setPage] = useState(1);
  const [analysisTab, setAnalysisTab] = useState<AnalysisTab>("profile");
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [histogram, setHistogram] = useState<PublicHistogram | null>(null);
  const [aggregate, setAggregate] = useState<PublicAggregate | null>(null);
  const [scatter, setScatter] = useState<PublicScatter | null>(null);
  const [item, setItem] = useState("");
  const [itemY, setItemY] = useState("");
  const [period, setPeriod] = useState("");
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useLoad(
    () => Promise.all([api.health(), api.meta(), api.publicAnalysisPeriods()]),
    ([h, m, p]) => {
      setHealth(h); setMeta(m); setPeriods(p); setVersion(p[0]?.version_id ?? null);
    }, setError, []);
  const ready = version !== null && !!dataset;
  useEffect(() => { if (!ready) setPreview(null); }, [ready]);
  useLoad(
    () => api.publicAnalysisPreview(version!, dataset as PublicDataset, { page, page_size: 10 }),
    setPreview, setError, [version, dataset, page], ready);

  useEffect(() => {
    setProfile(null); setHistogram(null); setAggregate(null); setScatter(null);
  }, [version, dataset]);
  useLoad(() => api.publicProfile(version!, dataset as PublicDataset),
    setProfile, setError, [version, dataset], ready);

  const datasets = meta?.file_types.filter((name): name is PublicDataset =>
    ["oth", "cre", "mrk", "tr_oth", "tr_cre", "tr_mrk"].includes(name),
  ) ?? [];
  const selectedPeriod = period || periods?.[0]?.period_end.replaceAll("-", "").slice(0, 6) || "";
  const runAnalysis = async () => {
    if (version === null || !dataset || !item || !selectedPeriod) return;
    setAnalysisLoading(true); setError(null);
    try {
      if (analysisTab === "histogram") setHistogram(await api.publicHistogram(version, dataset as PublicDataset, { item, period: selectedPeriod }));
      if (analysisTab === "aggregate") setAggregate(await api.publicAggregate(version, dataset as PublicDataset, { item, period: selectedPeriod }));
      if (analysisTab === "scatter" && itemY) setScatter(await api.publicScatter(version, dataset as PublicDataset, { item_x: item, item_y: itemY, period: selectedPeriod }));
    } catch (e) { setError(e); } finally { setAnalysisLoading(false); }
  };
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
        {periods.length === 0 ? <p className="muted">No public periods are available.</p> : <div className="table-wrap"><table aria-label="Public periods">
          <thead><tr><th>Period</th><th>Version</th><th>Import</th><th className="num">OTH rows</th><th className="num">CRE rows</th><th className="num">MRK rows</th></tr></thead>
          <tbody>{periods.map((p) => <tr key={p.version_id}><td>Q{p.quarter} {p.year} ({p.period_end})</td><td>{p.version_id}</td><td>#{p.import_id}</td><td className="num">{p.rows_oth.toLocaleString()}</td><td className="num">{p.rows_cre.toLocaleString()}</td><td className="num">{p.rows_mrk.toLocaleString()}</td></tr>)}</tbody>
        </table></div>}
      </section>
      <section>
        <h2>Public dataset preview</h2>
        <div className="row gap"><label>Version <select value={version ?? ""} onChange={(e) => { setVersion(Number(e.target.value)); setPage(1); }}>{periods.map((p) => <option key={p.version_id} value={p.version_id}>{p.version_id} · Q{p.quarter} {p.year}</option>)}</select></label>
          <label>Dataset <select value={dataset} onChange={(e) => { setDataset(e.target.value); setPage(1); }}><option value="">Choose dataset</option>{datasets.map((d) => <option key={d} value={d}>{d}</option>)}</select></label></div>
        {preview && <><div className="table-wrap"><table aria-label="Preview rows"><thead><tr>{preview.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{preview.rows.map((row, i) => <tr key={i}>{preview.columns.map((c) => <td key={c}>{String(row[c] ?? "")}</td>)}</tr>)}</tbody></table></div>
          <div className="row gap"><span className="muted">{preview.total.toLocaleString()} rows · page {preview.page} of {preview.pages}</span><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button disabled={page >= preview.pages} onClick={() => setPage(page + 1)}>Next</button></div></>}
      </section>
      <section>
        <h2>Public analysis</h2>
        <div className="tabs" role="tablist">{analysisTabs.map((tab) => <button key={tab.id} role="tab" aria-selected={analysisTab === tab.id} className={analysisTab === tab.id ? "active" : ""} onClick={() => setAnalysisTab(tab.id)}>{tab.label}</button>)}</div>
        <div className="row gap">
          <label>Item <input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Indicator code" /></label>
          {(analysisTab === "histogram" || analysisTab === "aggregate" || analysisTab === "scatter") &&
            <label>Period <input value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="YYYYMM" /></label>}
          {analysisTab === "scatter" && <label>Y item <input value={itemY} onChange={(e) => setItemY(e.target.value)} placeholder="Indicator code" /></label>}
          {analysisTab !== "profile" && <button className="primary" onClick={runAnalysis} disabled={analysisLoading || !dataset || !item || !selectedPeriod || (analysisTab === "scatter" && !itemY)}>{analysisLoading ? "Loading ..." : "Run analysis"}</button>}
        </div>
        {analysisTab === "profile" && (!profile ? <Spinner label="Loading profile ..." /> : <div className="table-wrap"><table aria-label="Column profile"><thead><tr><th>Column</th><th>Details</th></tr></thead><tbody>{profile.columns.map((column, index) => <tr key={index}><td>{String(column.name ?? column.column ?? index + 1)}</td><td><code>{JSON.stringify(column)}</code></td></tr>)}</tbody></table><p className="muted">{profile.rows.toLocaleString()} rows · amount <code>{JSON.stringify(profile.amount)}</code></p></div>)}
        {analysisTab === "histogram" && histogram && <AnalysisJson title={`${histogram.item} · ${histogram.period}`} value={histogram} />}
        {analysisTab === "aggregate" && aggregate && <p className="analysis-result"><strong>{aggregate.function}</strong> of {aggregate.item} ({aggregate.period}): <strong>{aggregate.value ?? "n/a"}</strong></p>}
        {analysisTab === "scatter" && scatter && <AnalysisJson title={`${scatter.item_x} × ${scatter.item_y} · ${scatter.period}`} value={scatter} />}
      </section>
    </>}
  </div>;
}

function AnalysisJson({ title, value }: { title: string; value: PublicHistogram | PublicScatter }) {
  return <div><h3>{title}</h3><pre className="analysis-result">{JSON.stringify(value, null, 2)}</pre></div>;
}
