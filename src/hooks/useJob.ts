import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { JobInfo } from "../api/types";

export function useJob(jobId: number | null) {
  const [job, setJob] = useState<JobInfo | null>(null);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    if (jobId == null) { setJob(null); return; }
    let stopped = false;
    let timer: number | undefined;
    let delay = 500;
    const poll = () => api.job(jobId).then((value) => {
      if (stopped) return;
      setJob(value); setError(null);
      if (!["completed", "failed", "cancelled"].includes(value.status)) {
        timer = window.setTimeout(poll, delay);
        delay = Math.min(delay * 2, 10000);
      }
    }).catch((value) => {
      if (stopped) return;
      setError(value);
      // a transient failure must not freeze the progress: keep trying
      timer = window.setTimeout(poll, delay);
        delay = Math.min(delay * 2, 10000);
    });
    void poll();
    return () => {
      stopped = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [jobId]);
  return { job, error };
}
