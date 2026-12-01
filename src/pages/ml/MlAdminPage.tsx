import { useCallback, useEffect, useState } from "react";
import { useLoad } from "../../hooks/useAsync";
import { Link } from "react-router-dom";
import { api, ApiError } from "../../api/client";
import { problemCode } from "../../api/errors";
import type { MlOptions, MlRecord } from "../../api/types";
import { AdminOnly } from "../../auth/AuthProvider";
import { Badge, ErrorBox, Spinner, statusKind } from "../../components/Common";
import { useConfirm } from "../../components/ConfirmDialog";
import { useJob } from "../../hooks/useJob";
import { ChampionPanel, topAlertShare } from "./ChampionPanel";
import { ExperimentForm } from "./ExperimentForm";
import { ExperimentsList } from "./ExperimentsList";
import { ModelsAdmin } from "./ModelsAdmin";
import { int, isActive, modelId, modelName, str } from "./mlFields";

const DONE = ["completed", "failed", "cancelled"];

export function AdminMlPage() {
  const [options, setOptions] = useState<MlOptions | null>(null);
  const [experiments, setExperiments] = useState<MlRecord[]>([]);
  const [models, setModels] = useState<MlRecord[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [jobId, setJobId] = useState<number | null>(null);
  const { job } = useJob(jobId);
  const { ask, dialog } = useConfirm();

  const reload = useCallback(() => Promise.all([
    api.mlExperiments({ page: 1, page_size: 20 }),
    api.mlModels({ page: 1, page_size: 50 }),
  ]).then(([e, m]) => { setExperiments(e.rows); setModels(m.rows); })
    .catch(setError), []);
  useLoad(() => api.mlOptions(), setOptions, setError, []);
  useEffect(() => { void reload(); }, [reload]);
  const jobStatus = job?.status;
  useEffect(() => {
    if (jobStatus && DONE.includes(jobStatus)) void reload();
  }, [jobStatus, reload]);

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try { await action(); await reload(); } catch (e) { setError(e); }
  };
  const cancel = async (row: MlRecord) => {
    const id = int(row, "experiment_id", "id") ?? 0;
    const ok = await ask({ title: `Cancel experiment #${id}?`,
      message: "The running job is asked to stop.",
      confirmLabel: "Cancel experiment" });
    if (ok !== null) await run(() => api.cancelMlExperiment(id));
  };
  const promote = async (m: MlRecord) => {
    const ok = await ask({ title: "Promote to champion?",
      message: `${modelName(m)} becomes the champion for its target and grid.`,
      confirmLabel: "Promote" });
    if (ok !== null) await run(() => api.promoteMlModel(modelId(m)));
  };
  const archive = async (m: MlRecord) => {
    const id = String(modelId(m));
    const ok = await ask({ title: "Archive model",
      message: `Archive ${modelName(m)}. Type its id to confirm.`,
      expected: id, confirmLabel: "Archive" });
    if (ok !== null) await run(() => api.archiveMlModel(modelId(m)));
  };
  const remove = async (m: MlRecord) => {
    const name = modelName(m);
    const ok = await ask({ title: "Delete model",
      message: "This cannot be undone. Type the exact model name to confirm.",
      expected: name, confirmLabel: "Delete" });
    if (ok !== null) await run(() => api.deleteMlModel(modelId(m), name));
  };

  const running = experiments.find(isActive);
  const runningId = running ? int(running, "experiment_id", "id") : null;
  const busy = Boolean(running) || (jobId !== null && !!job
    && !DONE.includes(job.status));
  const targets = [...new Set([...models, ...experiments]
    .map((r) => str(r, "target")).filter(Boolean))];
  const inProgress = error instanceof ApiError
    && problemCode(error.problem) === "training-in-progress";
  return (
    <div>
      <h1>ML administration</h1>
      <ChampionPanel models={models}
        topShare={options ? topAlertShare(options) : null} />
      {!inProgress && <ErrorBox error={error} />}
      {inProgress && (
        <div className="warning" role="alert">
          Training is already in progress; only one experiment runs at a time.
          {running && <> <Link to={`/experiments/${runningId}`}>
            Show the running experiment</Link></>}
        </div>
      )}
      <AdminOnly>
        <section><h2>Start an experiment</h2>
          {!options ? <Spinner label="Loading options ..." /> : (
            <ExperimentForm options={options} targets={targets}
              disabled={busy} onError={setError}
              onStarted={(c) => {
                setJobId(int(c, "job_id")); void reload();
              }} />
          )}
          {job && (
            <p role="status">Job #{job.job_id}:{" "}
              <Badge kind={statusKind(job.status)}>{job.status}</Badge>{" "}
              {job.progress}% {job.message ?? ""}</p>
          )}
        </section>
      </AdminOnly>
      <section><h2>Experiments</h2>
        <ExperimentsList rows={experiments} onCancel={cancel} /></section>
      <section><h2>Models</h2>
        <ModelsAdmin rows={models} onPromote={promote} onArchive={archive}
          onDelete={remove} /></section>
      {dialog}
    </div>
  );
}
