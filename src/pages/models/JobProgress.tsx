import { Badge, statusKind } from "../../components/Common";
import type { ExperimentRow } from "../../api/mlModels";

/** Status and progress (percent, 0-100) of one experiment. */
export function JobProgress({ experiment }: { experiment: ExperimentRow }) {
  const p = Math.max(0, Math.min(100, experiment.progress ?? 0));
  return (
    <section aria-label="Job progress">
      <h2>Job progress</h2>
      <p><Badge kind={statusKind(experiment.status)}>{experiment.status}
      </Badge> · {p} %</p>
      <progress max={100} value={p} aria-label="Experiment progress" />
    </section>
  );
}
export const ACTIVE = ["queued", "running"];
