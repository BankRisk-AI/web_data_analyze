import { Link, useParams } from "react-router-dom";
import { api } from "../../api/client";
import type { ModelRow } from "../../api/mlModels";
import { Badge, ErrorBox, Spinner, statusKind } from "../../components/Common";
import { useAsync } from "../../hooks/useAsync";
import {
  amount, index01, indexRange, isoDate, pct, pctRange,
} from "../../lib/format";

const dash = (v: unknown) => (v == null || v === "" ? "—" : String(v));

export function ModelDetailPage() {
  const { id } = useParams();
  const res = useAsync(() => api.mlModel(Number(id)) as unknown as
    Promise<ModelRow>, [id], { enabled: !!id });
  const m = res.data;
  if (!m) {
    return (
      <div><p><Link to="/models">← Models</Link></p>
        <h1>Model detail</h1><ErrorBox error={res.error} />
        {res.loading && <Spinner />}</div>
    );
  }
  const card = m.model_card;
  const t = card?.test_metrics;
  const ci = t?.ci_bank;
  return (
    <div>
      <p><Link to="/models">← Models</Link></p>
      <h1>{m.name}</h1>
      <section>
        <p><Badge kind={statusKind(m.status)}>{m.status}</Badge>
          {m.protected && <> <Badge kind="info">protected</Badge></>}
          {" "}{m.algorithm} · {m.target} / {m.grid} ·
          created {isoDate(m.created_at)}</p>
        <p className="muted">Design: {dash(card?.design)} · feature set:
          {" "}{dash(card?.feature_set)} · artefact SHA-256:
          {" "}{dash(m.artifact_sha256)}</p>
        <Link to={`/experiments/${m.experiment_id}`}>
          Open experiment and job</Link>
      </section>
      {card?.training && (
        <section aria-label="Training">
          <h2>Training</h2>
          <p>{amount(card.training.rows)} rows, {amount(card.training.events)}
            {" "}events · {dash(card.training.start)} to{" "}
            {dash(card.training.end)}
          </p>
        </section>
      )}
      {t && (
        <section aria-label="Test metrics">
          <h2>Test metrics</h2>
          <table aria-label="Test metrics table">
            <thead><tr><th>Metric</th><th>Value</th><th>Bank CI</th></tr>
            </thead>
            <tbody>
              <tr><td>ROC-AUC (0–1)</td><td>{index01(t.roc_auc)}</td>
                <td>{indexRange(ci?.roc_auc)}</td></tr>
              <tr><td>PR-AUC (0–1)</td><td>{index01(t.pr_auc)}</td>
                <td>{indexRange(ci?.pr_auc)}</td></tr>
              <tr><td>Brier (0–1)</td><td>{index01(t.brier)}</td>
                <td>{indexRange(ci?.brier)}</td></tr>
              <tr><td>Recall in top 10%</td><td>{pct(t.recall_top10)}</td>
                <td>{pctRange(ci?.recall_top10)}</td></tr>
              <tr><td>Precision in top 10%</td><td>{pct(t.precision_top10)}</td>
                <td>{pctRange(ci?.precision_top10)}</td></tr>
              <tr><td>Base rate</td><td>{pct(t.base_rate)}</td><td>—</td></tr>
            </tbody>
          </table>
          <p className="muted">{amount(t.n_rows)} rows · {amount(t.n_events)}
            {" "}events · {amount(t.n_banks)} banks · {amount(t.n_countries)}
            {" "}countries</p>
        </section>
      )}
      {card?.cv_scores?.mean_pr_auc != null && (
        <section aria-label="Cross-validation">
          <h2>Cross-validation</h2>
          <p>Mean PR-AUC (0–1): {index01(card.cv_scores.mean_pr_auc)}</p>
        </section>
      )}
      {m.hyperparameters && Object.keys(m.hyperparameters).length > 0 && (
        <section aria-label="Hyperparameters">
          <h2>Hyperparameters</h2>
          <table aria-label="Hyperparameter values"><tbody>
            {Object.entries(m.hyperparameters).map(([k, v]) => (
              <tr key={k}><td>{k}</td><td>{dash(v)}</td></tr>))}
          </tbody></table>
        </section>
      )}
    </div>
  );
}
