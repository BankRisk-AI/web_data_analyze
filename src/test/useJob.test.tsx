import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useJob } from "../hooks/useJob";
import { mockFetch } from "./helpers";

function Probe() {
  const { job, error } = useJob(9);
  return <div>{job ? `${job.status} ${job.progress}` : error ? "error"
    : "waiting"}</div>;
}
afterEach(() => vi.useRealTimers());

describe("useJob", () => {
  it("keeps polling after a transient error and stops when done",
    async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      let n = 0;
      const f = mockFetch({ "GET /jobs/9": () => {
        n += 1;
        if (n === 1) return { status: 503, body: { title: "x", status: 503 } };
        return { job_id: 9, status: n < 3 ? "running" : "completed",
          progress: n < 3 ? 40 : 100 };
      } });
      render(<Probe />);
      expect(await screen.findByText("error")).toBeInTheDocument();
      await vi.advanceTimersByTimeAsync(600);
      expect(await screen.findByText("running 40")).toBeInTheDocument();
      await vi.advanceTimersByTimeAsync(1100);
      expect(await screen.findByText("completed 100")).toBeInTheDocument();
      const calls = f.calls.length;
      await vi.advanceTimersByTimeAsync(30000);
      expect(f.calls.length).toBe(calls);
    });
});
