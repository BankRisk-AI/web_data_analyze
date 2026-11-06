import { ApiError } from "../api/client";

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  const p = error instanceof ApiError ? error.problem : null;
  return (
    <div className="error" role="alert">
      <strong>{p ? p.title : (error as Error).message}</strong>
      {p?.detail && <div>{p.detail}</div>}
      {p && p.status > 0 && <div className="muted">status {p.status}{p.type && p.type !== "about:blank" ? `, ${p.type}` : ""}</div>}
    </div>
  );
}
export const Spinner = ({ label = "Loading ..." }: { label?: string }) => <div className="muted" role="status">{label}</div>;
export const Badge = ({ kind, children }: { kind: "ok" | "warn" | "info" | "bad"; children: React.ReactNode }) => <span className={`badge ${kind}`}>{children}</span>;
export const statusKind = (s: string) => (s === "uploaded" || s === "loaded" || s === "validated" ? "ok" : s === "rejected" || s === "failed" ? "bad" : s === "cancelled" ? "info" : "warn") as "ok" | "bad" | "info" | "warn";
