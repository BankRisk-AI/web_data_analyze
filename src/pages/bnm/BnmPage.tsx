import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { BnmBanks, BnmPeriods, BnmStatus } from "../../api/bnm";
import { Spinner } from "../../components/Common";
import { BankState, StatusBadge } from "./BankState";
import { BnmError, RunNotes } from "./RunNotes";
import { coversQuarter, newestFirst } from "./quarters";

const PROFILES = [
  { key: "legal", label: "BNM regulatory" },
  { key: "npl_eba", label: "Sensitivity: EBA NPL thresholds" },
];

export function BnmPage() {
  const [banks, setBanks] = useState<BnmBanks | null>(null);
  const [periods, setPeriods] = useState<BnmPeriods | null>(null);
  const [status, setStatus] = useState<BnmStatus | null>(null);
  const [profile, setProfile] = useState("legal");
  const [period, setPeriod] = useState<string | undefined>();
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    api.bnmBanks().then(setBanks).catch(setError);
    api.bnmPeriods().then(setPeriods).catch(setError);
  }, []);
  useEffect(() => {
    setError(null);
    api.bnmStatus(profile, period).then((s) => {
      setStatus(s); setPeriod((p) => p ?? s.period);
    }).catch(setError);
  }, [profile, period]);
  const quarters = useMemo(
    () => newestFirst(periods?.periods ?? []), [periods]);
  const byId = new Map(status?.banks.map((b) => [b.id, b]));
  const shown = (banks?.banks ?? []).filter(
    (b) => !status || coversQuarter(b, status.period));
  return (
    <div>
      <h1>Moldova (BNM)</h1>
      <BnmError error={error} />
      <section>
        <div className="row gap">
          <label>Quarter
            <select value={period ?? status?.period ?? ""}
              onChange={(e) => setPeriod(e.target.value)}>
              {(quarters.length ? quarters : [status?.period ?? ""])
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
        {status && (
          <p role="status">
            Profile: <strong>{status.profile.label}</strong>
            {!status.profile.regulatory && " (non-regulatory)"} · quarter{" "}
            {status.period}
          </p>
        )}
        {!status && !error && <Spinner />}
        {status && (
          <div className="table-wrap">
            <table aria-label="BNM banks">
              <thead><tr><th>Bank</th><th>Bank state</th>
                <th>Status</th><th>Reason</th></tr></thead>
              <tbody>
                {shown.map((b) => {
                  const s = byId.get(b.id);
                  return (
                    <tr key={b.id}>
                      <td><Link to={`/bnm/${b.id}`}>{b.name}</Link></td>
                      <td><BankState bank={b} /></td>
                      <td>{s ? <StatusBadge status={s.status} />
                        : <span className="muted">—</span>}</td>
                      <td className="muted">{s?.reason ?? ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {banks && <p className="muted">Sector benchmark (not a bank):{" "}
          {banks.benchmark.name} · {banks.benchmark.role}</p>}
      </section>
      {status && <RunNotes run={status.run} notes={status.notes} />}
    </div>
  );
}
