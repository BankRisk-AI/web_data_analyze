import { render, screen, act } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useAsync } from "../hooks/useAsync";

function Probe({ q, calls }: {
  q: string; calls: Record<string, (v: string) => void>;
}) {
  const { data, error, loading } = useAsync(
    () => new Promise<string>((res, rej) => {
      calls[q] = res; calls[`${q}!`] = rej as never;
    }), [q]);
  return <div>{loading ? "loading" : error ? "error" : data}</div>;
}

describe("useAsync", () => {
  it("drops an older response that resolves last", async () => {
    const calls: Record<string, (v: string) => void> = {};
    const { rerender } = render(<Probe q="a" calls={calls} />);
    rerender(<Probe q="b" calls={calls} />);
    await act(async () => { calls.b("answer B"); });
    expect(screen.getByText("answer B")).toBeInTheDocument();
    await act(async () => { calls.a("answer A"); });
    expect(screen.queryByText("answer A")).toBeNull();
    expect(screen.getByText("answer B")).toBeInTheDocument();
  });

  it("drops an older error that arrives after a newer answer", async () => {
    const calls: Record<string, (v: string) => void> = {};
    const { rerender } = render(<Probe q="a" calls={calls} />);
    rerender(<Probe q="b" calls={calls} />);
    await act(async () => { calls.b("B"); });
    await act(async () => { calls["a!"]("x"); });
    expect(screen.getByText("B")).toBeInTheDocument();
  });

  it("aborts the fetch of the superseded request", async () => {
    const signals: AbortSignal[] = [];
    vi.stubGlobal("fetch", vi.fn((_: unknown, init?: RequestInit) => {
      signals.push(init!.signal as AbortSignal);
      return new Promise(() => undefined);
    }));
    const { api } = await import("../api/client");
    function P({ id }: { id: number }) {
      useAsync(() => api.job(id), [id]); return null;
    }
    const { rerender, unmount } = render(<P id={1} />);
    rerender(<P id={2} />);
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);
    unmount();
    expect(signals[1].aborted).toBe(true);
    vi.unstubAllGlobals();
  });
});
