import { Link } from "react-router-dom";
import type { MlRecord } from "../../api/types";
import { AdminOnly } from "../../auth/AuthProvider";
import { Badge } from "../../components/Common";
import {
  isChampion, isProtected, modelId, modelName, str,
} from "./mlFields";

interface Props {
  rows: MlRecord[];
  onPromote: (m: MlRecord) => void;
  onArchive: (m: MlRecord) => void;
  onDelete: (m: MlRecord) => void;
}
export function ModelsAdmin({ rows, onPromote, onArchive, onDelete }: Props) {
  if (!rows.length) return <p className="muted">No models yet.</p>;
  return (
    <div className="table-wrap">
      <table aria-label="Models">
        <thead><tr><th>Name</th><th>Algorithm</th><th>Status</th>
          <th>Flags</th><th>Actions</th></tr></thead>
        <tbody>
          {rows.map((m) => {
            const id = modelId(m); const name = modelName(m) || `#${id}`;
            const champion = isChampion(m); const locked = isProtected(m);
            const status = str(m, "status");
            const canPromote = !champion
              && ["validated", "archived"].includes(status);
            return (
              <tr key={id}>
                <td><Link to={`/models/${id}`}>{name}</Link></td>
                <td>{str(m, "algorithm") || "—"}</td>
                <td>{status || "—"}</td>
                <td className="row gap compact">
                  {champion && <Badge kind="ok">Champion</Badge>}
                  {locked && <Badge kind="info">Protected</Badge>}
                </td>
                <td className="row gap">
                  <AdminOnly>
                    {canPromote && <button onClick={() => onPromote(m)}
                      aria-label={`Promote ${name}`}>Promote</button>}
                    {!champion && !locked && <>
                      {status !== "archived" && (
                        <button onClick={() => onArchive(m)}
                          aria-label={`Archive ${name}`}>Archive</button>)}
                      <button onClick={() => onDelete(m)}
                        aria-label={`Delete ${name}`}>Delete</button>
                    </>}
                  </AdminOnly>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
