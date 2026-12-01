import { useMemo, useRef, useState } from "react";
import { ALERT_MARKERS, percentValue } from "../lib/format";
import { useLoad } from "../hooks/useAsync";
import { Link, useParams } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client";
import type { AlertDetail, AlertListItem, AlertProfile, AlertSummary, BankAlerts } from "../api/types";
import { Badge, ErrorBox, Spinner } from "../components/Common";

export const ALERT_LEVELS = ["green", "amber", "red", "not_evaluated"] as const;
export const LEVEL_COLORS: Record<string, string> = { green: "#287a55", amber: "#9a5522", red: "#a33b3b", not_evaluated: "#5f6f7e" };
const FAMILY_NAMES = ["capital", "asset_quality", "profitability", "dynamics"];
export function levelLabel(level: string) { return level.replace(/_/g, " "); }
export function profileKey(profile: AlertProfile) { return `${profile.profile_name}:${profile.sha}`; }
export function latestEbaProfile(profiles: AlertProfile[]) {
  return profiles.filter((p) => p.profile_name === "eu_eba").sort((a, b) => String(b.version ?? "").localeCompare(String(a.version ?? ""), undefined, { numeric: true }))[0] ?? profiles[0];
}
export function markerPeriod(period: string) { return period === ALERT_MARKERS.quarterlyFrom ? "Quarterly data from here" : period === ALERT_MARKERS.nplDefinitionChange ? "NPL definition change" : undefined; }
export function summaryChartData(periods: AlertSummary[]) {
  return periods.map((item) => {
    const values = ALERT_LEVELS.map((level) => Number(item.shares[level] ?? 0));
    const total = values.reduce((sum, value) => sum + value, 0);
    return { period: item.period, ...Object.fromEntries(ALERT_LEVELS.map((level, index) => [level, total ? values[index] / total * 100 : 0])) };
  });
}
function levelKind(level: string): "ok" | "warn" | "bad" | "info" {
  return level === "green" ? "ok" : level === "red" ? "bad" : level === "amber" ? "warn" : "info";
}
export function LevelBadge({ level }: { level: string }) {
  return <Badge kind={levelKind(level)}>{levelLabel(level)}</Badge>;
}
function ProfileSelector({ profiles, value, onChange }: { profiles: AlertProfile[]; value?: AlertProfile; onChange: (p: AlertProfile) => void }) {
  return <label>Alert profile<select aria-label="Alert profile" value={value ? profileKey(value) : ""} onChange={(e) => { const selected = profiles.find((p) => profileKey(p) === e.target.value); if (selected) onChange(selected); }}>
    {profiles.map((p) => <option key={profileKey(p)} value={profileKey(p)}>{p.profile_name} {p.version ?? "unversioned"}{p.frozen ? " · frozen" : ""} · {p.sha.slice(0, 10)}</option>)}
  </select></label>;
}
function useProfiles() {
  const [profiles, setProfiles] = useState<AlertProfile[]>([]); const [profile, setProfile] = useState<AlertProfile>(); const [error, setError] = useState<unknown>(null);
  useLoad(() => api.alertProfiles(), (items) => { setProfiles(items); setProfile(latestEbaProfile(items)); }, setError, []);
  return { profiles, profile, setProfile, error };
}
function AlertChartMarkers() {
  return <><ReferenceLine x={ALERT_MARKERS.quarterlyFrom} stroke="#b9682c" strokeDasharray="4 4" label="Quarterly data from here" /><ReferenceLine x={ALERT_MARKERS.nplDefinitionChange} stroke="#607080" strokeDasharray="4 4" label="NPL definition change" /></>;
}

export function AlertsOverviewPage() {
  const { profiles, profile, setProfile, error: profileError } = useProfiles(); const [data, setData] = useState<ReturnType<typeof summaryChartData>>([]); const [error, setError] = useState<unknown>(null);
  useLoad(() => api.alertSummary(profile!.sha), (value) => setData(summaryChartData(value.periods)), setError, [profile], !!profile);
  return <div><h1>Alerts overview</h1><p className="muted">Alert levels across reporting periods.</p><ErrorBox error={profileError ?? error} /><section><div className="row gap"><ProfileSelector profiles={profiles} value={profile} onChange={setProfile} />{profile && <span className="muted">SHA {profile.sha}</span>}</div>
    {!profile || !data.length ? <Spinner label={profile ? "No alert summary data." : "Loading alert profiles ..."} /> : <ResponsiveContainer width="100%" height={360}><AreaChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="period" /><YAxis domain={[0, 100]} tickFormatter={(value) => `${Math.round(Number(value))}%`} /><Tooltip formatter={(value, name) => [percentValue(Number(value), 1), levelLabel(String(name))]} /><AlertChartMarkers />{ALERT_LEVELS.map((level) => <Area key={level} type="monotone" dataKey={level} stackId="levels" stroke={LEVEL_COLORS[level]} fill={LEVEL_COLORS[level]} name={level} />)}</AreaChart></ResponsiveContainer>}
    <div className="alert-legend">{ALERT_LEVELS.map((level) => <span key={level}><i style={{ background: LEVEL_COLORS[level] }} />{levelLabel(level)}</span>)}</div>
    <p className="muted">Four families (capital, asset quality, profitability, dynamics) are each scored 0–3 by their most severe rule. Red means a regulatory breach or two families at 2+; amber means total score 2+.</p>
  </section></div>;
}

async function fetchAllAlerts(period: string, profile: string, excludeSpecialist: boolean) {
  const first = await api.alerts({ period, profile, exclude_specialist: excludeSpecialist, page: 1, page_size: 1000 });
  const pages = Math.ceil(first.total / first.page_size);
  if (pages <= 1) return first.rows;
  const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, index) => api.alerts({ period, profile, exclude_specialist: excludeSpecialist, page: index + 2, page_size: 1000 })));
  return first.rows.concat(...rest.map((page) => page.rows));
}
export function sortHeatmapRows(rows: AlertListItem[]) {
  const grouped = new Map<number, AlertListItem[]>();
  rows.forEach((row) => grouped.set(row.bank_id, [...(grouped.get(row.bank_id) ?? []), row]));
  return [...grouped.values()].sort((a, b) => (b.filter((r) => r.level === "red").length - a.filter((r) => r.level === "red").length) || String(a[0].bank_name ?? a[0].lei).localeCompare(String(b[0].bank_name ?? b[0].lei)));
}
export function AlertsHeatmapPage() {
  const { profiles, profile, setProfile, error: profileError } = useProfiles(); const [periods, setPeriods] = useState<string[]>([]); const [rows, setRows] = useState<AlertListItem[]>([]); const [banks, setBanks] = useState<Record<number, { country: string | null; specialist: boolean }>>({}); const cache = useRef(new Map<string, AlertListItem[]>()); const [country, setCountry] = useState(""); const [search, setSearch] = useState(""); const [exclude, setExclude] = useState(true); const [error, setError] = useState<unknown>(null);
  useLoad(() => api.alertSummary(profile!.sha), (value) => setPeriods(value.periods.map((p) => p.period)), setError, [profile], !!profile);
  useLoad(() => Promise.all(periods.map(async (period) => { const key = `${profile!.sha}:${period}:${exclude}`; const cached = cache.current.get(key); const value = cached ?? await fetchAllAlerts(period, profile!.sha, exclude); cache.current.set(key, value); return value; })), (all) => setRows(all.flat()), setError, [profile, periods, exclude], !!profile && !!periods.length);
  useLoad(() => api.banks({ page: 1, page_size: 1000 }), (value) => setBanks(Object.fromEntries(value.rows.map((bank) => [bank.bank_id, { country: bank.country, specialist: bank.specialist_institution }]))), setError, []);
  const filtered = useMemo(() => sortHeatmapRows(rows).filter((group) => { const row = group[0]; const bank = banks[row.bank_id]; return (!country || bank?.country === country) && (!search || `${row.bank_name ?? ""} ${row.lei}`.toLowerCase().includes(search.toLowerCase())); }), [rows, banks, country, search]);
  const countries = [...new Set(Object.values(banks).map((b) => b.country).filter(Boolean))].sort() as string[];
  return <div><h1>Alerts heatmap</h1><ErrorBox error={profileError ?? error} /><section><div className="row gap"><ProfileSelector profiles={profiles} value={profile} onChange={setProfile} /><label>Country<select value={country} onChange={(e) => setCountry(e.target.value)}><option value="">All countries</option>{countries.map((item) => <option key={item}>{item}</option>)}</select></label><label>Search name or LEI<input value={search} onChange={(e) => setSearch(e.target.value)} /></label><label className="checkbox"><input type="checkbox" checked={exclude} onChange={(e) => setExclude(e.target.checked)} /> Exclude specialist institutions</label></div>
    {!periods.length ? <Spinner /> : !filtered.length ? <p className="muted">No alerts found for these filters.</p> : <div className="table-wrap alert-heatmap"><table aria-label="Alerts heatmap"><thead><tr><th>Bank</th>{periods.map((period) => <th key={period}>{period}</th>)}</tr></thead><tbody>{filtered.map((group) => { const byPeriod = new Map(group.map((row) => [row.period, row])); return <tr key={group[0].bank_id}><th><Link to={`/banks/${group[0].bank_id}`}>{group[0].bank_name ?? group[0].lei}</Link><small>{group[0].lei}</small></th>{periods.map((period) => { const row = byPeriod.get(period); return <td key={period}>{row ? <Link className="alert-cell" to={`/alerts/${row.alert_id}`} title={`${row.bank_name ?? row.lei}, ${period}: ${levelLabel(row.level)}${row.reason ? `, ${row.reason}` : ""}`} style={{ background: LEVEL_COLORS[row.level] ?? LEVEL_COLORS.not_evaluated }} aria-label={`${row.bank_name ?? row.lei} ${period} ${levelLabel(row.level)}`}>{row.level === "not_evaluated" ? "not evaluated" : levelLabel(row.level)}</Link> : <span className="muted">—</span>}</td>; })}</tr>; })}</tbody></table></div>}
  </section></div>;
}

export function BankAlertsTab({ bankId }: { bankId: number }) {
  const { profile } = useProfiles(); const [data, setData] = useState<BankAlerts | null>(null); const [error, setError] = useState<unknown>(null);
  useLoad(() => api.bankAlerts(bankId, profile!.sha), setData, setError, [bankId, profile], !!profile);
  const rows = data?.rows ?? []; const series = rows.map((row) => ({ period: String(row.period ?? ""), level: String(row.level ?? "not_evaluated"), ...Object.fromEntries(FAMILY_NAMES.map((family) => [family, typeof row[family] === "number" ? row[family] : row.family_scores && typeof row.family_scores === "object" ? Number((row.family_scores as Record<string, unknown>)[family]) : null])) }));
  return <section><h2>Alerts</h2><ErrorBox error={error} />{!data ? <Spinner /> : !rows.length ? <p className="muted">No alert data for this bank.</p> : <><ResponsiveContainer width="100%" height={220}><LineChart data={series}><XAxis dataKey="period" /><YAxis domain={[0, 3]} ticks={[0, 1, 2, 3]} /><Tooltip /><AlertChartMarkers />{FAMILY_NAMES.map((family, index) => <Line key={family} type="step" dataKey={family} stroke={["#2463a5", "#287a55", "#b9682c", "#a33b3b"][index]} connectNulls={false} name={family} />)}</LineChart></ResponsiveContainer><div className="alert-strip">{series.map((row) => <Link key={row.period} to={`/alerts/${String(rows.find((item) => String(item.period) === row.period)?.alert_id ?? "")}`} title={row.period} style={{ background: LEVEL_COLORS[row.level] ?? LEVEL_COLORS.not_evaluated }}><span className="sr-only">{row.period} {levelLabel(row.level)}</span></Link>)}</div><div className="table-wrap"><table aria-label="Alerts of the bank"><thead><tr><th>Period</th><th>Level</th><th>Reason</th></tr></thead><tbody>{rows.map((row, i) => <tr key={String(row.alert_id ?? i)}><td><Link to={`/alerts/${String(row.alert_id ?? "")}`}>{String(row.period ?? "")}</Link></td><td><LevelBadge level={String(row.level ?? "not_evaluated")} /></td><td>{String(row.reason ?? "No reason provided")}</td></tr>)}</tbody></table></div></>}</section>;
}

function valueText(value: unknown) { return value == null ? "—" : typeof value === "object" ? JSON.stringify(value) : String(value); }
export function AlertDetailPage() {
  const { id } = useParams(); const [data, setData] = useState<AlertDetail | null>(null); const [error, setError] = useState<unknown>(null);
  useLoad(() => api.alert(Number(id)), setData, setError, [id], !!id);
  return <div><p><Link to="/alerts">← Alerts overview</Link></p><h1>Alert detail</h1><ErrorBox error={error} />{!data ? <Spinner /> : <><section><h2><LevelBadge level={data.level} /> <span className="period-heading">{data.period}</span></h2><p>{data.reason ?? "No reason provided."}</p><p className="muted">Profile: {data.profile_name} {data.profile_version ?? "unversioned"} · SHA {data.profile_sha256}</p><div className="family-scores">{FAMILY_NAMES.map((family) => <div key={family}><strong>{family.replace("_", " ")}</strong><span>{data.family_scores?.[family] == null ? "not available for this profile version" : valueText(data.family_scores[family])}</span></div>)}</div></section><section><h2>Rule results</h2><div className="table-wrap"><table aria-label="Rules of the alert"><thead><tr><th>Rule</th><th>Family</th><th>Input</th><th>Threshold</th><th>Severity</th><th>Status</th><th>Flags</th></tr></thead><tbody>{data.rules.map((rule, index) => <tr key={index}><td>{valueText(rule.rule ?? rule.id)}</td><td>{valueText(rule.family)}</td><td>{valueText(rule.input_value ?? rule.value)}</td><td>{valueText(rule.threshold)}</td><td>{valueText(rule.severity)}</td><td>{valueText(rule.triggered ?? rule.status ?? "not evaluated")}</td><td>{valueText(rule.input_flags ?? rule.flags ?? "")}</td></tr>)}</tbody></table></div></section></>}</div>;
}
