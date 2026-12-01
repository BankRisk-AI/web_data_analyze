import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api/client";
import type { BnmBanks, BnmQuarter, BnmSeries } from "../../api/bnm";
import { Spinner } from "../../components/Common";
import { BankState, StatusBadge } from "./BankState";
import { QuarterDetail } from "./QuarterDetail";
import { BnmError, RunNotes } from "./RunNotes";
import { LevelsTable } from "./LevelsTable";
import { SeriesChart } from "./SeriesChart";

export function BnmBankPage() {
  const { id = "" } = useParams();
  const [series, setSeries] = useState<BnmSeries | null>(null);
  const [banks, setBanks] = useState<BnmBanks | null>(null);
  const [period, setPeriod] = useState("");
  const [quarter, setQuarter] = useState<BnmQuarter | null>(null);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    api.bnmSeries(id).then((s) => {
      setSeries(s);
      setPeriod(s.series[s.series.length - 1]?.period ?? "");
    }).catch(setError);
    api.bnmBanks().then(setBanks).catch(() => undefined);
  }, [id]);
  useEffect(() => {
    if (!period) return;
    setQuarter(null);
    api.bnmQuarter(id, period).then(setQuarter).catch(setError);
  }, [id, period]);
  const info = banks?.banks.find((b) => b.id === id);
  const levels = series?.series.find((p) => p.period === period)?.minima;
  const last = series?.series[series.series.length - 1];
  return (
    <div>
      <p><Link to="/bnm">← Moldova (BNM)</Link></p>
      <h1>{series?.bank.name ?? "Bank"}</h1>
      <BnmError error={error} />
      {!series && !error && <Spinner />}
      {series && (
        <>
          <section>
            {info && <p><BankState bank={info} /></p>}
            {series.profiles.map((p) => (
              <p key={p.key}>{p.label}: <StatusBadge
                status={last?.status[p.key]?.status} /> (latest quarter)</p>
            ))}
            <SeriesChart points={series.series} />
            <p className="muted">Dashed lines: regulatory levels of each
              quarter as supplied by the API (step where the regime
              changes); the source is in the tooltip and the table.</p>
            <LevelsTable level={levels} />
            <label>Quarter
              <select value={period}
                onChange={(e) => setPeriod(e.target.value)}>
                {[...series.series].reverse().map((p) => (
                  <option key={p.period}>{p.period}</option>))}
              </select>
            </label>
            {quarter && <QuarterDetail q={quarter} />}
          </section>
          <RunNotes run={series.run} notes={series.notes} />
        </>
      )}
    </div>
  );
}
