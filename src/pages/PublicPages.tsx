import { useEffect, useMemo, useState } from "react";
import { ALERT_MARKERS, byUnit } from "../lib/format";
import { useLoad } from "../hooks/useAsync";
import { Link, useParams } from "react-router-dom";
import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client";
import type { BankSummary, CrossSection, FeatureDefinition, IndicatorSeries, PanelFeatures, PanelSeries, PublicPeriod, ReportQuarter, ReportType } from "../api/types";
import { Badge, ErrorBox, Spinner } from "../components/Common";
import { BankAlertsTab } from "./AlertsPages";
import { BankMlPanel } from "./bankml/BankMlPanel";

export function PeriodSelector({ onChange }: { onChange?: (period: string) => void }) {
  const [types, setTypes] = useState<ReportType[]>([]); const [type, setType] = useState("");
  const [years, setYears] = useState<number[]>([]); const [year, setYear] = useState("");
  const [quarters, setQuarters] = useState<ReportQuarter[]>([]); const [period, setPeriod] = useState("");
  const [error, setError] = useState<unknown>(null);
  useLoad(() => api.reportTypes(), (items) => { setTypes(items); setType(items[0]?.name ?? ""); }, setError, []);
  useEffect(() => { setYear(""); setPeriod(""); setYears([]); setQuarters([]); }, [type]);
  useLoad(() => api.reportYears(type), (items) => setYears(items.map((i) => i.year)), setError, [type], !!type);
  useEffect(() => { setPeriod(""); setQuarters([]); }, [type, year]);
  useLoad(() => api.reportQuarters(type, Number(year)), setQuarters, setError, [type, year], !!type && !!year);
  const choosePeriod = (value: string) => { setPeriod(value); onChange?.(value); };
  return <section className="period-selector"><h2>Reporting period</h2><ErrorBox error={error} /><div className="row gap">
    <label>Report type<select aria-label="Report type" value={type} onChange={(e) => setType(e.target.value)} disabled={!types.length}><option value="">Select report type</option>{types.map((item) => <option key={item.name} value={item.name}>{item.label}</option>)}</select></label>
    <label>Year<select aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)} disabled={!type || !years.length}><option value="">Select year</option>{years.map((item) => <option key={item}>{item}</option>)}</select></label>
    <label>Quarter<select aria-label="Quarter" value={period} onChange={(e) => choosePeriod(e.target.value)} disabled={!year || !quarters.length}><option value="">Select quarter</option>{quarters.map((item) => <option key={item.period} value={item.period}>{item.quarter} {year} ({item.reporting_date})</option>)}</select></label>
  </div></section>;
}

export function PublicExplorePage() {
  const [period, setPeriod] = useState(""); const [periods, setPeriods] = useState<PublicPeriod[]>([]);
  const [dataset, setDataset] = useState<"oth" | "cre" | "mrk">("cre"); const [tab, setTab] = useState<"preview" | "profile" | "aggregate">("preview");
  const [data, setData] = useState<Record<string, unknown> | null>(null); const [error, setError] = useState<unknown>(null);
  useLoad(() => api.periods(), setPeriods, setError, []);
  const selected = periods.find((p) => `${p.year}${String(p.quarter * 3).padStart(2, "0")}` === period || `${p.year}${String(p.quarter).padStart(2, "0")}` === period);
  useEffect(() => { setData(null); }, [selected, dataset, tab, period]);
  useLoad(() => {
    const v = selected!.version_id;
    const request = tab === "preview" ? api.publicPreview(v, dataset, { page_size: 30 }) :
      tab === "profile" ? api.publicProfile(v, dataset) :
      api.publicAggregate(v, dataset, { item: "amount", period, function: "avg" });
    return request as Promise<unknown>;
  }, (value) => setData(value as Record<string, unknown>), setError, [selected, dataset, tab, period], !!selected);
  return <div><h1>Public data explorer</h1><p className="muted">Choose one reporting period, then inspect the public dataset views.</p><PeriodSelector onChange={setPeriod} /><ErrorBox error={error} />
    <section><div className="row gap"><label>Dataset<select value={dataset} onChange={(e) => setDataset(e.target.value as typeof dataset)}><option value="oth">Other</option><option value="cre">Credit</option><option value="mrk">Market</option></select></label></div>
      <div className="tabs">{(["preview", "profile", "aggregate"] as const).map((item) => <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
      {!selected ? <p className="muted">Select a reporting period to load a view.</p> : !data ? <Spinner /> : <pre className="json-preview">{JSON.stringify(data, null, 2)}</pre>}
    </section>
  </div>;
}

export function BanksPage() {
  const [rows, setRows] = useState<BankSummary[]>([]); const [total, setTotal] = useState(0); const [page, setPage] = useState(1);
  const [search, setSearch] = useState(""); const [country, setCountry] = useState(""); const [error, setError] = useState<unknown>(null);
  useLoad(() => api.banks({ page, page_size: 25, search: search || undefined, country: country || undefined }), (data) => { setRows(data.rows); setTotal(data.total); setError(null); }, setError, [page, search, country]);
  return <div><h1>Banks</h1><ErrorBox error={error} /><section><div className="row gap"><label>Search name or LEI<input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></label><label>Country<input value={country} onChange={(e) => { setCountry(e.target.value); setPage(1); }} /></label></div>
    <div className="table-wrap"><table aria-label="Banks"><thead><tr><th>Name</th><th>LEI</th><th>Country</th><th>First period</th><th>Last period</th><th>Periods</th><th>Type</th></tr></thead><tbody>{rows.map((bank) => <tr key={bank.bank_id}><td><Link to={`/banks/${bank.bank_id}`}>{bank.name ?? "Unnamed bank"}</Link></td><td>{bank.lei}</td><td>{bank.country ?? ""}</td><td>{bank.first_period ?? "—"}</td><td>{bank.last_period ?? "—"}</td><td className="num">{bank.periods}</td><td>{bank.specialist_institution && <Badge kind="info">Specialist</Badge>}</td></tr>)}{!rows.length && <tr><td colSpan={7} className="muted">No banks found.</td></tr>}</tbody></table></div>
    <div className="row gap"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span className="muted">Page {page} · {total.toLocaleString()} banks</span><button disabled={page * 25 >= total} onClick={() => setPage(page + 1)}>Next</button></div>
  </section></div>;
}

function periodValue(row: Record<string, unknown>, feature: string) {
  const value = row[feature]; return typeof value === "number" ? value : value == null ? null : Number(value);
}
function periodLabel(value: unknown) { return String(value ?? ""); }
export function buildFeatureSeries(rows: Record<string, unknown>[], feature: string) {
  return rows.map((row) => ({
    period: periodLabel(row.period), value: periodValue(row, feature),
    flag: String(row[`${feature}_flag`] ?? row.flag ?? ""),
    outlier: Boolean(row[`${feature}_outlier`] ?? row.outlier),
    extremeGrowth: Boolean(row[`${feature}_extreme_growth`] ?? row.extreme_growth),
  }));
}

export function BankDetailPage() {
  const { id } = useParams(); const bankId = Number(id); const [panel, setPanel] = useState<PanelSeries | null>(null); const [features, setFeatures] = useState<PanelFeatures | null>(null); const [tab, setTab] = useState<"panel" | "alerts">("panel"); const [error, setError] = useState<unknown>(null);
  useLoad(() => Promise.all([api.bankPanel(bankId), api.panelFeatures()]), ([p, f]) => { setPanel(p); setFeatures(f); }, setError, [bankId], Number.isInteger(bankId) && bankId > 0);
  return <div><p><Link to="/banks">← Banks</Link></p><h1>Bank panel</h1><ErrorBox error={error} />{!panel || !features ? <Spinner /> : <><div className="tabs"><button className={tab === "panel" ? "active" : ""} onClick={() => setTab("panel")}>Panel</button><button className={tab === "alerts" ? "active" : ""} onClick={() => setTab("alerts")}>Alerts</button></div>{tab === "alerts" ? <><BankAlertsTab bankId={bankId} /><BankMlPanel bankId={bankId} /></> : !panel.periods.length ? <p className="muted">No panel data for this bank.</p> : <div className="feature-grid">{features.features.map((feature) => <FeatureChart key={feature.name} feature={feature} rows={panel.periods} flags={features.flags} bankId={bankId} />)}</div>}</>}</div>;
}

function FeatureChart({ feature, rows, flags, bankId }: { feature: FeatureDefinition; rows: Record<string, unknown>[]; flags: Record<string, string>; bankId: number }) {
  const data = buildFeatureSeries(rows, feature.name);
  return <section className="feature-chart"><h2 title={`Formula: ${feature.formula}`}>{feature.label} <small>{feature.unit} · risk: {feature.risk_direction} · hover for formula</small></h2><ResponsiveContainer width="100%" height={190}><LineChart data={data}><XAxis dataKey="period" /><YAxis /><ReferenceLine x={ALERT_MARKERS.quarterlyFrom} stroke="#b9682c" strokeDasharray="4 4" label="Frequency change" /><ReferenceLine x="201900" stroke="#607080" strokeDasharray="4 4" label={feature.name === "sovereign_hhi" ? "Sovereign template" : undefined} /><Tooltip content={({ active, payload, label }) => { if (!active || !payload?.length) return null; const item = payload[0].payload as typeof data[number]; return <div className="chart-tooltip"><strong>{label}</strong><br />{item.value == null ? (flags[item.flag] ?? item.flag ?? "Missing value") : byUnit(item.value, feature.unit)}<br /><span className="muted">Formula: {feature.formula}</span></div>; }} /><Line type="monotone" dataKey="value" stroke="#2463a5" dot={(props) => { const item = props.payload as typeof data[number]; return <circle cx={props.cx} cy={props.cy} r={item.value == null ? 3 : item.outlier || item.extremeGrowth ? 5 : 2} fill={item.value == null ? "#b9682c" : item.extremeGrowth ? "#a33b3b" : item.outlier ? "#b9682c" : "#2463a5"} aria-label={item.value == null ? (flags[item.flag] ?? item.flag ?? "Missing value") : undefined} />; }} connectNulls={false} /></LineChart></ResponsiveContainer>
    {["capital", "cet1", "tier1", "total"].some((part) => feature.name.toLowerCase().includes(part)) && <Link to={`/indicators/${encodeURIComponent(feature.name)}/series?bank_id=${bankId}`}>Open raw indicator series</Link>}
  </section>;
}

export function CrossSectionPage() {
  const [features, setFeatures] = useState<PanelFeatures | null>(null); const [feature, setFeature] = useState(""); const [period, setPeriod] = useState(""); const [exclude, setExclude] = useState(false); const [data, setData] = useState<CrossSection | null>(null); const [error, setError] = useState<unknown>(null);
  useLoad(() => api.panelFeatures(), (value) => { setFeatures(value); setFeature(value.features[0]?.name ?? ""); }, setError, []);
  useLoad(() => api.crossSection({ feature, period, exclude_specialist: exclude }), setData, setError, [feature, period, exclude], !!feature && !!period);
  const sortedRows = useMemo(() => [...(data?.values ?? [])].sort((a, b) => Number(b.value) - Number(a.value)), [data]);
  const values = useMemo(() => sortedRows.map((row) => Number(row.value)).filter(Number.isFinite), [sortedRows]); const max = Math.max(...values, 1);
  return <div><h1>Panel cross-section</h1><ErrorBox error={error} /><PeriodSelector onChange={setPeriod} /><section><div className="row gap"><label>Feature<select value={feature} onChange={(e) => setFeature(e.target.value)} disabled={!features}>{features?.features.map((item) => <option key={item.name}>{item.name}</option>)}</select></label><label className="checkbox"><input type="checkbox" checked={exclude} onChange={(e) => setExclude(e.target.checked)} /> Exclude specialist institutions</label></div>{!data ? <p className="muted">Select a feature and period to load the cross-section.</p> : !data.values.length ? <p className="muted">No data for this selection.</p> : <>  <div className="histogram">{values.map((value, i) => <div key={i} title={String(value)} style={{ height: `${Math.max(3, value / max * 180)}px` }} />)}</div><div className="table-wrap"><table aria-label="Cross-section values"><thead><tr><th>Bank</th><th>Value</th></tr></thead><tbody>{sortedRows.map((row, i) => <tr key={i}><td>{String(row.name ?? row.lei ?? row.bank_id ?? "")}</td><td className="num">{String(row.value ?? "")}</td></tr>)}</tbody></table></div></>}</section></div>;
}

export function RawIndicatorPage() {
  const { indicatorId } = useParams(); const params = new URLSearchParams(window.location.search); const bankId = Number(params.get("bank_id")); const [data, setData] = useState<IndicatorSeries | null>(null); const [error, setError] = useState<unknown>(null);
  useLoad(() => api.indicatorSeries(Number(indicatorId), bankId), setData, setError, [indicatorId, bankId]);
  return <div><p><Link to={`/banks/${bankId}`}>← Bank panel</Link></p><h1>Raw indicator series</h1><ErrorBox error={error} />{!data ? <Spinner /> : !data.rows.length ? <p className="muted">No raw observations.</p> : <div className="table-wrap"><table aria-label="Raw indicator observations"><thead><tr><th>Period</th><th>Value</th><th>Source edition</th><th>Source code</th></tr></thead><tbody>{data.rows.map((row, i) => <tr key={i}><td>{String(row.period ?? "")}</td><td>{String(row.value ?? "")}</td><td>{String(row.source_edition ?? row.edition ?? "")}</td><td>{String(row.source_code ?? row.code ?? "")}</td></tr>)}</tbody></table></div>}</div>;
}
