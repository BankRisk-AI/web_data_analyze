import { useEffect, useState } from "react";
import { api } from "../../api/client";
import type {
  MlBankHistory, MlBankScores, MlModelScore,
} from "../../api/mlScores";
import { Badge, Spinner } from "../../components/Common";
import { AboutModel } from "./AboutModel";
import { ComparisonTable } from "./ComparisonTable";
import { ContributionBars } from "./ContributionBars";
import { ScoreHistory } from "./ScoreHistory";
import {
  defaultAlert, fmt, monthOf, thresholdAlert,
} from "./helpers";
import { mlErrorText } from "./mlError";

export const SCORE_LABEL =
  "risk score (ranking, not a calibrated probability)";

function ModeLine({ label, on, note }: {
  label: string; on?: boolean; note?: string | null;
}) {
  return (
    <p>{label}:{" "}
      {on == null ? <span className="muted">not available</span>
        : on ? <Badge kind="bad">alert</Badge>
          : <Badge kind="ok">no alert</Badge>}
      {note && <span className="muted"> · {note}</span>}
    </p>
  );
}

function Champion({ m, period }: { m: MlModelScore; period: string }) {
  const top = defaultAlert(m);
  const fixed = thresholdAlert(m);
  const note = fixed?.note ?? "threshold chosen on validation";
  return (
    <div>
      <p className="muted">{SCORE_LABEL} · {monthOf(period)}</p>
      <p><strong style={{ fontSize: "1.8rem" }}>{fmt(m.score)}</strong>
        {" "}<span className="muted">{m.name}</span></p>
      <p>Rank {m.rank} of {m.n_scored} scored banks · percentile{" "}
        {fmt(m.percentile, 0)}</p>
      <ModeLine label="Top 10% per period (default)" on={top?.alert} />
      {fixed && <ModeLine label={`Validation threshold ${fmt(fixed.threshold)}`}
        on={fixed.alert} note={note} />}
    </div>
  );
}

export function BankMlPanel({ bankId }: { bankId: number }) {
  const [scores, setScores] = useState<MlBankScores | null>(null);
  const [history, setHistory] = useState<MlBankHistory | null>(null);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    setScores(null); setHistory(null); setError(null);
    api.mlBankScores(bankId).then(setScores).catch(setError);
    api.mlBankHistory(bankId).then(setHistory).catch(() => undefined);
  }, [bankId]);
  const champion = scores?.models.find((m) => m.role === "champion");
  const scored = champion?.score != null;
  return (
    <section aria-label="ML panel">
      <h2>ML model (experimental)</h2>
      {error != null && <div className="error" role="alert">
        {mlErrorText(error)}</div>}
      {!scores && error == null && <Spinner />}
      {scores && !scored && (
        <p role="status">
          This bank has no ML score for {monthOf(scores.period_end)}:{" "}
          {scores.no_score_reason?.message ?? "no model scored it."}
        </p>
      )}
      {scores && champion && scored && (
        <>
          <Champion m={champion} period={scores.period_end} />
          <ContributionBars items={champion.contributions} />
          {history && <ScoreHistory periods={history.periods} />}
          <h3>Model comparison</h3>
          <ComparisonTable models={scores.models} />
          <AboutModel model={champion} />
        </>
      )}
    </section>
  );
}
