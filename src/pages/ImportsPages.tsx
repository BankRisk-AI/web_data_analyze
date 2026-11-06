import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { ImportDetail, ImportSummary } from "../api/types";
import { Badge, ErrorBox, Spinner, statusKind } from "../components/Common";
import { ImportReport } from "../components/ImportReport";

export function ImportsPage() {
  const [list, setList] = useState<ImportSummary[] | null>(null); const [error, setError] = useState<unknown>(null);
  const refresh = useCallback(() => api.imports().then((l) => { setList(l); setError(null); }).catch(setError), []);
  useEffect(() => { refresh(); }, [refresh]);
  const drop = async (i: ImportSummary) => {
    if (!window.confirm(`Drop the staging tables of import #${i.import_id}? The stored original files stay untouched.`)) return;
    try { await api.dropStaging(i.import_id); refresh(); } catch (e) { setError(e); }
  };
  return (
    <div>
      <h1>Imports</h1>
      <div className="row gap"><button onClick={refresh}>Refresh</button><Link to="/">Load files</Link></div>
      <ErrorBox error={error} />
      {!list && !error && <Spinner />}
      {list && (
        <table aria-label="Imports">
          <thead><tr><th>Import</th><th>Status</th><th>Edition</th><th>Files</th><th>Created</th><th>Staging</th><th></th></tr></thead>
          <tbody>
            {list.map((i) => (
              <tr key={i.import_id}>
                <td>#{i.import_id}</td><td><Badge kind={statusKind(i.status)}>{i.status}</Badge></td><td>{i.edition_label ?? ""}</td>
                <td title={i.file_names.join(", ")}>{i.files} file{i.files === 1 ? "" : "s"}: {i.file_names.slice(0, 3).join(", ")}{i.file_names.length > 3 ? " ..." : ""}</td>
                <td>{i.created_at.slice(0, 19).replace("T", " ")} {i.created_by ?? ""}</td>
                <td>{i.has_staging ? <Badge kind="info">present</Badge> : <span className="muted">{i.status === "rejected" ? "none" : "dropped"}</span>}</td>
                <td className="row gap"><Link to={`/imports/${i.import_id}`}>Open</Link>{i.has_staging && <button onClick={() => drop(i)} aria-label={`Drop staging of import ${i.import_id}`}>Drop staging</button>}</td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={7} className="muted">No imports yet</td></tr>}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function ImportPage() {
  const { id } = useParams(); const n = Number(id);
  const [rep, setRep] = useState<ImportDetail | null>(null); const [error, setError] = useState<unknown>(null);
  useEffect(() => { api.importOne(n).then(setRep).catch(setError); }, [n]);
  const drop = async () => {
    if (!window.confirm(`Drop the staging tables of import #${n}? The stored original files stay untouched.`)) return;
    try { await api.dropStaging(n); setRep(await api.importOne(n)); } catch (e) { setError(e); }
  };
  return (
    <div>
      <p><Link to="/imports">← All imports</Link></p>
      <ErrorBox error={error} />
      {!rep && !error && <Spinner />}
      {rep && (<><ImportReport report={rep} />{rep.has_staging && <button onClick={drop}>Drop staging tables</button>}</>)}
    </div>
  );
}
