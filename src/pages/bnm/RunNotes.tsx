import type { BnmRun } from "../../api/bnm";
import { ApiError } from "../../api/client";
import { problemCode, userMessage } from "../../api/errors";
import { ErrorBox } from "../../components/Common";

export function RunNotes({ run, notes }: { run: BnmRun; notes: string[] }) {
  return (
    <section aria-label="Run and notes">
      <p className="muted">
        Run: {run.kind === "h4_record" ? "H4 record" : "current"} ·{" "}
        {run.label} · run date {run.run_date ?? "not recorded"} · source{" "}
        {run.source_sha256.slice(0, 10)}
      </p>
      <ul className="muted">
        {notes.map((n) => <li key={n}>{n}</li>)}
      </ul>
    </section>
  );
}

/** 503 bnm-unavailable is a normal state, not an error screen. */
export function BnmError({ error }: { error: unknown }) {
  if (!error) return null;
  if (error instanceof ApiError
    && problemCode(error.problem) === "bnm-unavailable") {
    return <p role="status">{userMessage(error.problem)}</p>;
  }
  return <ErrorBox error={error} />;
}
