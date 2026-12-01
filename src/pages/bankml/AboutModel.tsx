import { useState } from "react";
import type { MlModelScore } from "../../api/mlScores";
import {
  index01, indexRange, pct, pctRange,
} from "../../lib/format";

export function AboutModel({ model }: { model: MlModelScore }) {
  const [open, setOpen] = useState(false);
  const t = model.test_metrics;
  const ci = t.ci_bank ?? {};
  return (
    <div>
      <button type="button" aria-expanded={open}
        onClick={() => setOpen(!open)}>About this model</button>
      {open && (
        <div role="region" aria-label="About this model">
          <p><strong>{model.name}</strong> ({model.algorithm}) · design:{" "}
            {model.design ?? "not recorded"}</p>
          <ul>
            <li>Test ROC-AUC {index01(t.roc_auc, 2)}
              {" "}(bank CI {indexRange(ci.roc_auc)})</li>
            <li>Test PR-AUC {index01(t.pr_auc, 2)}
              {" "}(bank CI {indexRange(ci.pr_auc)})</li>
            <li>Recall in top 10%: {pct(t.recall_top10, 1)}
              {" "}(bank CI {pctRange(ci.recall_top10)})</li>
            <li>Precision in top 10%: {pct(t.precision_top10, 1)}
              {" "}(bank CI {pctRange(ci.precision_top10)})</li>
            <li>Base rate {pct(t.base_rate, 1)} · events{" "}
              {t.n_events ?? "—"}</li>
          </ul>
          <p className="muted">
            Intervals are wide for this design; read them with the point
            estimates. The training period is not part of the scores
            answer.
          </p>
          <p>The rules engine and the model are complementary: rules
            show regulatory breaches, the model ranks banks by risk.</p>
        </div>
      )}
    </div>
  );
}
