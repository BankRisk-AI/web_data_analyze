import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { useAsync } from "../../hooks/useAsync";
import { Spinner } from "../../components/Common";
import { BankState, StatusBadge } from "./BankState";
import { BnmError, RunNotes } from "./RunNotes";
import { coversQuarter, newestFirst } from "./quarters";

const PROFILES = [
  { key: "legal", label: "BNM regulatory" },
  { key: "npl_eba", label: "Sensitivity: EBA NPL thresholds" },
];

export function BnmPage() {
  const [profile, setProfile] = useState("legal");
  const [period, setPeriod] = useState<string | undefined>();
  const banks = useAsync(() => api.bnmBanks(), []);
  const periods = useAsync(() => api.bnmPeriods(), []);
  const status = useAsync(() => api.bnmStatus(profile, period),
    [profile, period]);
  const error = banks.error ?? periods.error ?? status.error;
  const quarters = useMemo(
    () => newestFirst(periods.data?.periods ?? []), [periods.data]);
  const s = status.data;
  const byId = new Map(s?.banks.map((b) => [b.id, b]));
  const shown = (banks.data?.banks ?? []).filter(
    (b) => !s || coversQuarter(b, s.period));
  return (
    <div>
      <h1>Moldova (BNM)</h1>
      <BnmError error={error} />
      <section>
        <div className="row gap">
          <label>Quarter
            <select value={period ?? s?.period ?? ""}
              onChange={(e) => setPeriod(e.target.value)}>
              {(quarters.length ? quarters : [s?.period ?? ""])
                .map((q) => <option key={q}>{q}</option>)}
            </select>
          </label>
          <label>Profile
            <select value={profile}
              onChange={(e) => setProfile(e.target.value)}>
              {PROFILES.map((p) => (
                <option key={p.key} value={p.key}>{p.label}</option>))}
            </select>
          </label>
        </div>
        {s && (
          <p role="status">
            Profile: <strong>{s.profile.label}</strong>
            {!s.profile.regulatory && " (non-regulatory)"} · quarter{" "}
            {s.period}
          </p>
        )}
        {status.loading && <Spinner />}
        {s && (
          <div className="table-wrap">
            <table aria-label="BNM banks">
              <thead><tr><th>Bank</th><th>Bank state</th>
                <th>Status</th><th>Reason</th></tr></thead>
              <tbody>
                {shown.map((b) => {
                  const row = byId.get(b.id);
                  return (
                    <tr key={b.id}>
                      <td><Link to={`/bnm/${b.id}`}>{b.name}</Link></td>
                      <td><BankState bank={b} /></td>
                      <td>{row ? <StatusBadge status={row.status} />
                        : <span className="muted">—</span>}</td>
                      <td className="muted">{row?.reason ?? ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {banks.data && <p className="muted">Sector benchmark (not a bank):{" "}
          {banks.data.benchmark.name} · {banks.data.benchmark.role}</p>}
      </section>
      {s && <RunNotes run={s.run} notes={s.notes} />}
    </div>
  );
}
