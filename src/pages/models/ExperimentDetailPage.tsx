import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api/client";
import type { ExperimentRow } from "../../api/mlModels";
import { ErrorBox, Spinner } from "../../components/Common";
import { useAsync } from "../../hooks/useAsync";
import { ACTIVE, JobProgress } from "./JobProgress";

const POLL_MS = 5000;

export function ExperimentDetailPage() {
  const { id } = useParams();
  const res = useAsync(() => api.mlExperiment(Number(id)) as unknown as
    Promise<ExperimentRow>, [id], { enabled: !!id });
  const e = res.data;
  const active = !!e && ACTIVE.includes(e.status);
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(res.reload, POLL_MS);
    return () => window.clearInterval(timer);
  }, [active, res.reload]);
  const c = e?.config;
  return (
    <div>
      <p><Link to="/models">← Models</Link></p>
      <h1>Experiment</h1>
      <ErrorBox error={res.error} />
      {!e ? (res.loading && <Spinner />) : (
        <>
          <section>
            <p>{c?.target ?? "—"} / {c?.grid ?? "—"} · feature set{" "}
              {c?.feature_set ?? "—"} · algorithms{" "}
              {c?.algorithms?.join(", ") ?? "—"}</p>
            <p className="muted">Seed {e.seed} · budget {e.budget} ·
              dataset #{e.dataset_id}</p>
          </section>
          <JobProgress experiment={e} />
        </>
      )}
    </div>
  );
}
