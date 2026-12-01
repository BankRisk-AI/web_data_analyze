import { useState } from "react";
import type { MlModelScore } from "../../api/mlScores";
import { ciText, fmt } from "./helpers";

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
            <li>Test ROC-AUC {fmt(t.roc_auc, 2)}
              {" "}(bank CI {ciText(ci.roc_auc)})</li>
            <li>Test PR-AUC {fmt(t.pr_auc, 2)}
              {" "}(bank CI {ciText(ci.pr_auc)})</li>
            <li>Recall in top 10%: {fmt(t.recall_top10, 2)}
              {" "}(bank CI {ciText(ci.recall_top10)})</li>
            <li>Precision in top 10%: {fmt(t.precision_top10, 2)}
              {" "}(bank CI {ciText(ci.precision_top10)})</li>
            <li>Base rate {fmt(t.base_rate, 3)} · events {t.n_events ?? "—"}
            </li>
          </ul>
          <p className="muted">
            Intervals are wide for this design; read them with the point
            estimates. The training period is not exposed by the API.
          </p>
          <p>The rules engine and the model are complementary: rules
            show regulatory breaches, the model ranks banks by risk.</p>
        </div>
      )}
    </div>
  );
}
