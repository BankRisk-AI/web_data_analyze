import { Link } from "react-router-dom";
import type { MlRecord } from "../../api/types";
import { AdminOnly } from "../../auth/AuthProvider";
import { Badge, statusKind } from "../../components/Common";
import { int, isActive, str } from "./mlFields";

export function ExperimentsList({ rows, onCancel }: {
  rows: MlRecord[]; onCancel: (row: MlRecord) => void;
}) {
  if (!rows.length) return <p className="muted">No experiments yet.</p>;
  return (
    <div className="table-wrap">
      <table aria-label="Experiments">
        <thead><tr><th>Experiment</th><th>Dataset</th><th>Status</th>
          <th>Actions</th></tr></thead>
        <tbody>
          {rows.map((row) => {
            const id = int(row, "experiment_id", "id") ?? 0;
            return (
              <tr key={id}>
                <td><Link to={`/experiments/${id}`}>#{id}</Link></td>
                <td>{str(row, "dataset_id") || "—"}</td>
                <td><Badge kind={statusKind(str(row, "status"))}>
                  {str(row, "status") || "unknown"}</Badge></td>
                <td>
                  <AdminOnly>
                    {isActive(row) && (
                      <button onClick={() => onCancel(row)}
                        aria-label={`Cancel experiment ${id}`}>Cancel</button>
                    )}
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
