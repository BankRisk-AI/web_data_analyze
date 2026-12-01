import { AdminOnly } from "../auth/AuthProvider";
import { useLoad } from "../hooks/useAsync";
import { useRef, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { classifyName, extensionOf, formatBytes } from "../api/classify";
import type { AppConfig, ImportDetail } from "../api/types";
import { ErrorBox } from "../components/Common";
import { ImportReport } from "../components/ImportReport";

type Phase = "idle" | "uploading" | "processing" | "done";
const FALLBACK: AppConfig = { max_upload_mb: 100, accepted_extensions: [".csv", ".xlsx"], authentication: false };

function UploadForm() {
  const [config, setConfig] = useState<AppConfig>(FALLBACK);
  const [files, setFiles] = useState<File[]>([]);
  const [edition, setEdition] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ImportDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useLoad(() => api.config(), setConfig, undefined, []);
  const maxBytes = config.max_upload_mb * 1024 * 1024;
  const problemOf = (f: File): string | null =>
    !config.accepted_extensions.includes(extensionOf(f.name)) ? `only ${config.accepted_extensions.join(" and ")} files are accepted`
      : f.size > maxBytes ? `larger than ${config.max_upload_mb} MB` : f.size === 0 ? "the file is empty" : null;
  const add = (list: FileList | File[]) => {
    const incoming = [...list]; setError(null);
    setFiles((cur) => [...cur, ...incoming.filter((f) => !cur.some((c) => c.name === f.name && c.size === f.size))]);
  };
  const remove = (i: number) => setFiles((cur) => cur.filter((_, k) => k !== i));
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files.length) add(e.dataTransfer.files); };
  const invalid = files.some((f) => problemOf(f) !== null);
  const busy = phase === "uploading" || phase === "processing";

  const submit = async () => {
    setError(null); setResult(null); setPhase("uploading"); setProgress(0);
    try {
      const r = await api.upload(files, edition, (l, t) => { setProgress(l / t); if (l >= t) setPhase("processing"); });
      setResult(r); setPhase("done"); setFiles([]);
    } catch (e) { setError(e); setPhase("idle"); }
  };
  const reset = () => { setResult(null); setPhase("idle"); setError(null); setEdition(""); if (input.current) input.current.value = ""; };

  return (
    <div>
      {phase !== "idle" && <div className="muted" role="status">Processing on the server</div>}
      <h1>Load files</h1>
      <p>Choose the ORIGINAL EBA files exactly as downloaded (.csv or .xlsx): the data files <code>tr_oth</code>, <code>tr_cre</code>, <code>tr_mrk</code>, <code>tr_sov</code> and, with them, <code>SDD</code> and <code>TR_Metadata</code>. They are stored unchanged and the data files are loaded into staging tables; nothing is edited here.</p>
      {phase !== "done" && (
        <>
          <div className={`drop ${dragging ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
            <label className="upload">Choose files
              <input ref={input} type="file" multiple accept={config.accepted_extensions.join(",")} aria-label="Files to load" disabled={busy} onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ""; }} />
            </label>
            <span className="muted"> or drop them here · up to {config.max_upload_mb} MB per file</span>
          </div>
          {files.length > 0 && (
            <table aria-label="Selected files">
              <thead><tr><th>File</th><th>Treated as</th><th className="num">Size</th><th></th></tr></thead>
              <tbody>
                {files.map((f, i) => {
                  const p = problemOf(f); const t = classifyName(f.name);
                  return (
                    <tr key={f.name + f.size}>
                      <td>{f.name}</td>
                      <td>{p ? <span className="bad-text" role="alert">{p}</span> : t ? t : <span className="warn-text">unrecognised name: the server will not use it</span>}</td>
                      <td className="num">{formatBytes(f.size)}</td>
                      <td><button onClick={() => remove(i)} disabled={busy} aria-label={`Remove ${f.name}`}>Remove</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <div className="row gap">
            <label>Edition label (optional) <input value={edition} onChange={(e) => setEdition(e.target.value)} placeholder="e.g. 2020" disabled={busy} /></label>
            <button className="primary" onClick={submit} disabled={files.length === 0 || invalid || busy}>Load files</button>
          </div>
          {phase === "uploading" && <div><progress value={progress} max={1} aria-label="Upload progress" /> {Math.round(progress * 100)}% uploaded</div>}
          {phase !== "idle" && !result && <div className="muted">Upload complete. Processing on the server: storing, loading into staging tables, checking periods ...</div>}
        </>
      )}
      <ErrorBox error={error} />
      {result && (
        <>
          <ImportReport report={result} />
          <div className="row gap"><button onClick={reset}>Load more files</button><Link to="/imports">See all imports</Link></div>
        </>
      )}
    </div>
  );
}

/** Uploading is admin-only: nothing is rendered for role user. */
export function UploadPage() {
  return <AdminOnly><UploadForm /></AdminOnly>;
}
