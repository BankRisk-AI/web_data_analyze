import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { useAsync } from "../../hooks/useAsync";
import { Spinner } from "../../components/Common";
import { BankState, StatusBadge } from "./BankState";
import { MlPanel } from "./ml/MlPanel";
import { LevelsTable } from "./LevelsTable";
import { QuarterDetail } from "./QuarterDetail";
import { BnmError, RunNotes } from "./RunNotes";
import { SeriesChart } from "./SeriesChart";

export function BnmBankPage() {
  const { id = "" } = useParams();
  const [chosen, setChosen] = useState<string | null>(null);
  const series = useAsync(() => api.bnmSeries(id), [id]);
  const banks = useAsync(() => api.bnmBanks(), []);
  const pts = series.data?.series ?? [];
  const period = chosen ?? pts[pts.length - 1]?.period ?? "";
  const quarter = useAsync(() => api.bnmQuarter(id, period),
    [id, period], { enabled: period !== "" });
  const info = banks.data?.banks.find((b) => b.id === id);
  const s = series.data;
  const last = pts[pts.length - 1];
  const levels = pts.find((p) => p.period === period)?.minima;
  return (
    <div>
      <p><Link to="/bnm">← Moldova (BNM)</Link></p>
      <h1>{s?.bank.name ?? "Bank"}</h1>
      <BnmError error={series.error ?? quarter.error} />
      {series.loading && <Spinner />}
      {s && (
        <>
          <section>
            {info && <p><BankState bank={info} /></p>}
            {s.profiles.map((p) => (
              <p key={p.key}>{p.label}: <StatusBadge
                status={last?.status[p.key]?.status} /> (latest quarter)</p>
            ))}
            <SeriesChart points={pts} />
            <p className="muted">Dashed lines: regulatory levels of each
              quarter as supplied by the API (step where the regime
              changes); the source is in the tooltip and the table.</p>
            <LevelsTable level={levels} />
            <label>Quarter
              <select value={period}
                onChange={(e) => setChosen(e.target.value)}>
                {[...pts].reverse().map((p) => (
                  <option key={p.period}>{p.period}</option>))}
              </select>
            </label>
            {quarter.data && <QuarterDetail q={quarter.data} />}
          </section>
          <MlPanel bankId={id} />
          <RunNotes run={s.run} notes={s.notes} />
        </>
      )}
    </div>
  );
}
