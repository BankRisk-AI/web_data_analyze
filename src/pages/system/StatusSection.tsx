import { publicData } from "../../api/publicData";
import { Badge, ErrorBox, Spinner, statusKind } from "../../components/Common";
import { useAsync } from "../../hooks/useAsync";

export function StatusSection() {
  const q = useAsync(() => publicData.healthDetails(), []);
  const h = q.data;
  return (
    <section className="status-card" aria-label="Service status">
      <h2>Service status{h && <>{" "}
        <Badge kind={statusKind(h.status)}>{h.status}</Badge></>}</h2>
      <ErrorBox error={q.error} />
      {q.loading && <Spinner />}
      {h && (
        <p className="muted">Version {h.version} · database{" "}
          {h.database ? "available" : "unavailable"} · modules:{" "}
          {(h.modules ?? []).join(", ") || "none"}</p>)}
      {h?.worker_hint && <div className="warning">{h.worker_hint}</div>}
      {h?.queue && (
        <p className="muted">Queue: {h.queue.pending} pending,{" "}
          {h.queue.processing} processing, {h.queue.failed_last_24h}{" "}
          failed in 24h</p>)}
    </section>
  );
}
