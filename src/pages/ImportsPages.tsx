import { useCallback, useEffect, useState } from "react";
import { useLoad } from "../hooks/useAsync";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { ImportDetail, ImportSummary, JobInfo } from "../api/types";
import { AdminOnly } from "../auth/AuthProvider";
import { useConfirm } from "../components/ConfirmDialog";
import type { AskOptions } from "../components/ConfirmDialog";
import { Badge, ErrorBox, Spinner, statusKind } from "../components/Common";
import { ImportReport } from "../components/ImportReport";

const activeJobStatuses = new Set(["pending", "processing"]);

function canDropStaging(status: string, jobStatus?: string | null) {
  return status !== "loading" && !activeJobStatuses.has(jobStatus ?? "");
}

function latestFailedLoad(jobs: JobInfo[]) {
  const latest = jobs[0];
  return latest?.kind === "load" && latest.status === "failed";
}

function jobLabel(kind: string) {
  if (kind === "stage") return "stage";
  if (kind === "validate_data") return "validate data";
  return kind;
}

const confirmDrop = (
  ask: (o: AskOptions) => Promise<string | null>, id: number,
) => ask({
  title: "Drop staging tables",
  message: `Drop the staging tables of import #${id}? The stored `
    + "original files stay untouched. Type the import id to confirm.",
  expected: String(id), confirmLabel: "Drop staging",
}).then((v) => v !== null);

export function ImportsPage() {
  const { ask, dialog } = useConfirm();
  const [list, setList] = useState<ImportSummary[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const refresh = useCallback(() => api.imports().then((l) => { setList(l); setError(null); }).catch(setError), []);
  useEffect(() => { refresh(); }, [refresh]);
  const drop = async (i: ImportSummary) => {
    if (!(await confirmDrop(ask, i.import_id))) return;
    try { await api.dropStaging(i.import_id); refresh(); } catch (e) { setError(e); }
  };
  return (
    <div>
      <h1>Imports</h1>
      <div className="row gap"><button onClick={refresh}>Refresh</button><AdminOnly><Link to="/upload">Load files</Link></AdminOnly></div>
      <ErrorBox error={error} />
      {!list && !error && <Spinner />}
      {list && (
        <table aria-label="Imports">
          <thead><tr><th>Import</th><th>Status</th><th>Edition</th><th>Files</th><th>Created</th><th>Staging</th><th></th></tr></thead>
          <tbody>
            {list.map((i) => {
              const droppable = canDropStaging(i.status, i.job_status);
              return <tr key={i.import_id}>
                <td>#{i.import_id}</td><td><Badge kind={statusKind(i.status)}>{i.status}</Badge></td><td>{i.edition_label ?? ""}</td>
                <td title={i.file_names.join(", ")}>{i.files} file{i.files === 1 ? "" : "s"}: {i.file_names.slice(0, 3).join(", ")}{i.file_names.length > 3 ? " ..." : ""}</td>
                <td>{i.created_at.slice(0, 19).replace("T", " ")} {i.created_by ?? ""}</td>
                <td>{i.has_staging ? <Badge kind="info">present</Badge> : <span className="muted">{i.status === "rejected" ? "none" : "dropped"}</span>}</td>
                <td className="row gap"><Link to={`/imports/${i.import_id}`}>Open</Link><AdminOnly>{i.has_staging && <button onClick={() => drop(i)} disabled={!droppable} aria-label={`Drop staging of import ${i.import_id}`}>Drop staging</button>}</AdminOnly></td>
              </tr>;
            })}
            {list.length === 0 && <tr><td colSpan={7} className="muted">No imports yet</td></tr>}
          </tbody>
        </table>
      )}
      {dialog}
    </div>
  );
}

export function ImportPage() {
  const { ask, dialog } = useConfirm();
  const { id } = useParams(); const n = Number(id);
  const [rep, setRep] = useState<ImportDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [jobs, setJobs] = useState<JobInfo[]>([]);
  const [currentJob, setCurrentJob] = useState<JobInfo | null>(null);
  const [loading, setLoading] = useState(false);
  useLoad(() => api.importOne(n), setRep, setError, [n]);
  useLoad(() => api.importJobs(n), setJobs, setError, [n, rep], !!rep);
  useEffect(() => {
    if (rep?.job_id == null) { setCurrentJob(null); return; }
    api.job(rep.job_id).then(setCurrentJob).catch(setError);
  }, [rep?.job_id]);
  const drop = async () => {
    if (!rep || !canDropStaging(rep.status, rep.job_status)) return;
    if (!(await confirmDrop(ask, n))) return;
    try { await api.dropStaging(n); setRep(await api.importOne(n)); } catch (e) { setError(e); }
  };
  const retryLoad = rep?.status === "failed" && latestFailedLoad(jobs);
  const canLoad = rep?.status === "validated" || rep?.status === "approved" || retryLoad;
  const load = async () => {
    setLoading(true);
    try { await api.queueLoad(n); setRep(await api.importOne(n)); setJobs(await api.importJobs(n)); } catch (e) { setError(e); } finally { setLoading(false); }
  };
  return (
    <div>
      <p><Link to="/imports">← All imports</Link></p>
      <ErrorBox error={error} />
      {!rep && !error && <Spinner />}
      {rep && (<><ImportReport report={rep} />
        <div className="row gap">
          {canLoad && <AdminOnly><button className="primary" onClick={load} disabled={loading}>{loading ? "Queueing load ..." : retryLoad ? "Retry load" : "Promote to public tables"}</button></AdminOnly>}
          {rep.has_staging && <AdminOnly><button onClick={drop} disabled={!canDropStaging(rep.status, rep.job_status)}>Drop staging tables</button></AdminOnly>}
        </div>
        {currentJob && <p className="muted">Current job #{currentJob.job_id}: {jobLabel(currentJob.kind)}, {currentJob.progress}% ({currentJob.status}), attempts {currentJob.attempts} {currentJob.error ?? currentJob.message ?? ""}</p>}
        {jobs.length > 0 && <section><h2>Jobs</h2><table aria-label="Import jobs"><thead><tr><th>Kind</th><th>Status</th><th>Progress</th><th>Attempts</th><th>Message</th></tr></thead><tbody>{jobs.map((j) => <tr key={j.job_id}><td>{jobLabel(j.kind)}</td><td><Badge kind={statusKind(j.status)}>{j.status}</Badge></td><td>{j.progress}%</td><td>{j.attempts}</td><td>{j.error ?? j.message ?? ""}</td></tr>)}</tbody></table></section>}
      </>)}
      {dialog}
    </div>
  );
}
