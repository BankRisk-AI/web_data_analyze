import type { MlModelScore } from "../../api/mlScores";
import { Badge } from "../../components/Common";
import { defaultAlert, eventsCaught, fmt } from "./helpers";

export function ComparisonTable({ models }: { models: MlModelScore[] }) {
  return (
    <div className="table-wrap">
      <table aria-label="Model comparison">
        <thead><tr>
          <th>Model</th><th>Risk score</th><th>Top 10% status</th>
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
                <td className="num">{fmt(m.score)}</td>
                <td>{m.score == null ? "no score" : a?.alert
                  ? <Badge kind="bad">alert</Badge>
                  : <Badge kind="ok">no alert</Badge>}</td>
                <td className="num">{fmt(m.test_metrics.roc_auc, 2)}</td>
                <td className="num">{eventsCaught(m)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
