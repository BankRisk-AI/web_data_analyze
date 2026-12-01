import { useState } from "react";
import { api } from "../../api/client";
import type { MlModelScore } from "../../api/mlScores";
import { Badge, Spinner } from "../../components/Common";
import { useAsync } from "../../hooks/useAsync";
import {
  index01, monthOf, pct, percentValue, settingLabel,
} from "../../lib/format";
import { AboutModel } from "./AboutModel";
import { ComparisonTable } from "./ComparisonTable";
import { ContributionBars } from "./ContributionBars";
import { ScoreHistory } from "./ScoreHistory";
import { defaultAlert, thresholdAlert } from "./helpers";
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
  const share = top?.top_share != null ? pct(top.top_share, 0) : "10%";
  return (
    <div>
      <p className="muted">{SCORE_LABEL} · {monthOf(period)}</p>
      <p><strong style={{ fontSize: "1.8rem" }}>{index01(m.score)}</strong>
        {" "}<span className="muted">on a 0–1 scale · {m.name}</span></p>
      <p>Rank {m.rank} of {m.n_scored} scored banks · percentile{" "}
        {percentValue(m.percentile, 0)}</p>
      <ModeLine label={`Top ${share} per period (default)`}
        on={top?.alert} />
      {fixed && <ModeLine
        label={`${settingLabel(fixed.setting)} (score ≥ ${
          index01(fixed.threshold)})`}
        on={fixed.alert} note={note} />}
    </div>
  );
}

export function BankMlPanel({ bankId }: { bankId: number }) {
  const [sel, setSel] = useState<{ bank: number; period: string }>();
  const period = sel?.bank === bankId ? sel.period : undefined;
  const history = useAsync(() => api.mlBankHistory(bankId), [bankId]);
  const scores = useAsync(() => api.mlBankScores(bankId, period),
    [bankId, period]);
  const s = scores.data;
  const champion = s?.models.find((m) => m.role === "champion");
  const scored = champion?.score != null;
  const periods = history.data?.periods ?? [];
  const selected = s ? monthOf(s.period_end) : undefined;
  return (
    <section aria-label="ML panel">
      <h2>ML model (experimental)</h2>
      {scores.error != null && <div className="error" role="alert">
        {mlErrorText(scores.error)}</div>}
      {scores.loading && <Spinner />}
      {history.error != null && (
        <p className="muted" role="status">
          Score history is not available: {mlErrorText(history.error)}
        </p>
      )}
      {periods.length > 1 && (
        <label>Period
          <select value={selected ?? ""}
            onChange={(e) => setSel({ bank: bankId, period: e.target.value })}>
            {[...periods].reverse().map((p) => (
              <option key={p.period_end} value={monthOf(p.period_end)}>
                {monthOf(p.period_end)}</option>))}
          </select>
        </label>
      )}
      {s && !scored && (
        <p role="status">
          This bank has no ML score for {monthOf(s.period_end)}:{" "}
          {s.no_score_reason?.message ?? "no model scored it."}
        </p>
      )}
      {s && champion && scored && (
        <>
          <Champion m={champion} period={s.period_end} />
          <ContributionBars items={champion.contributions} />
          {periods.length > 0 && (
            <ScoreHistory periods={periods} selected={selected} />)}
          <h3>Model comparison</h3>
          <ComparisonTable models={s.models} />
          <AboutModel model={champion} />
        </>
      )}
    </section>
  );
}
