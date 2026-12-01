import type { MlModelScore } from "../../api/mlScores";
import { Badge } from "../../components/Common";
import { index01, pct } from "../../lib/format";
import { defaultAlert, eventsCaught } from "./helpers";

export function ComparisonTable({ models }: { models: MlModelScore[] }) {
  return (
    <div className="table-wrap">
      <table aria-label="Model comparison">
        <thead><tr>
          <th>Model</th><th>Risk score (0–1)</th><th>Top 10% status</th>
          <th>Test ROC-AUC</th><th>Events caught in top 10%</th>
        </tr></thead>
        <tbody>
          {models.map((m) => {
            const a = defaultAlert(m);
            return (
              <tr key={m.model_id}>
                <td>{m.name} <span className="muted">
                  {m.role === "champion" ? "champion" : "evaluation"}
                </span></td>
                <td className="num">{index01(m.score)}</td>
                <td>{m.score == null ? "no score" : a?.alert
                  ? <Badge kind="bad">alert</Badge>
                  : <Badge kind="ok">no alert</Badge>}</td>
                <td className="num">{index01(m.test_metrics.roc_auc, 2)}</td>
                <td className="num">{eventsCaught(m)}
                  <span className="muted"> (recall{" "}
                    {pct(m.test_metrics.recall_top10, 0)})</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
