import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BankMlPanel } from "../pages/bankml/BankMlPanel";
import { BnmPage } from "../pages/bnm/BnmPage";

type Resolver = (body: unknown) => void;
const run = { kind: "h4_record", label: "H", run_date: null,
  source_sha256: "abcdef0123456789" };

/** fetch whose answers for chosen URLs are released by hand. */
function manualFetch(
  fast: Record<string, unknown>, held: string[],
) {
  const pending: Record<string, Resolver[]> = {};
  vi.stubGlobal("fetch", vi.fn((input: string) => {
    const url = new URL(String(input), "http://x");
    const key = url.pathname.replace(/^\/api/, "") + url.search;
    const done = (b: unknown) => new Response(JSON.stringify(b),
      { status: 200 });
    if (held.includes(key)) {
      return new Promise<Response>((res) => {
        (pending[key] ??= []).push((b) => res(done(b)));
      });
    }
    const hit = Object.entries(fast).find(([k]) => key.startsWith(k));
    return Promise.resolve(done(hit ? hit[1] : {}));
  }));
  return pending;
}
afterEach(() => vi.unstubAllGlobals());

const status = (key: string, label: string, st: string) => ({
  run, notes: [], period: "2024Q4", regime: "r", counts: {},
  profile: { key, label, regulatory: key === "legal" },
  banks: [{ id: "a", name: "Alpha", status: st, reason: "",
    triggered_rules: [] }],
});
const bank = { id: "a", name: "Alpha", status: "active",
  first_quarter: "2020Q1", last_quarter: "2024Q4",
  last_reported_quarter: null, licence_withdrawal: null,
  historical_names: [] };

describe("stale responses never win", () => {
  it("BNM: the older profile answer resolving last is ignored", async () => {
    const pending = manualFetch({
      "/bnm/banks": { run, notes: [], banks: [bank],
        benchmark: { name: "S", role: "b" } },
      "/bnm/periods": { run, notes: [], periods: [
        { period: "2024Q4", regime: "r" }] },
      "/bnm/status?profile=npl_eba": status("npl_eba",
        "sensitivity: EBA NPL thresholds, non-regulatory", "red"),
    }, ["/bnm/status?profile=legal"]);
    render(<MemoryRouter><BnmPage /></MemoryRouter>);
    await userEvent.selectOptions(await screen.findByLabelText("Profile"),
      "npl_eba");
    expect(await screen.findByText("red")).toBeInTheDocument();
    await act(async () => {
      Object.values(pending).flat().forEach((r) => r(
        status("legal", "BNM regulatory", "green")));
    });
    expect(screen.queryByText("green")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("non-regulatory");
  });

  it("ML panel: the older period answer resolving last is ignored",
    async () => {
      const model = (period: string, score: number) => ({
        bank_id: 5, period_end: `${period}-28`, models: [{
          model_id: 1, name: "M", algorithm: "x", status: "champion",
          role: "champion", test_metrics: {}, score, rank: 1,
          n_scored: 2, percentile: 100, alerts: [], contributions: [] }] });
      const pending = manualFetch({
        "/ml/banks/5/history": { bank_id: 5, model: { model_id: 1,
          name: "M", algorithm: "x", status: "champion", role: "champion" },
        periods: ["2023-12", "2024-03"].map((p) => ({ period_end: `${p}-28`,
          score: 0.1, rank: 1, n_scored: 2, percentile: 100,
          alerts: [] })) },
        "/ml/banks/5/scores?period=2023-12": model("2023-12", 0.111),
      }, ["/ml/banks/5/scores"]);
      render(<BankMlPanel bankId={5} />);
      // default (latest) answer is held; user picks another period
      const sel = await screen.findByLabelText("Period");
      await userEvent.selectOptions(sel, "2023-12");
      expect((await screen.findAllByText(/0\.111/)).length).toBeGreaterThan(0);
      await act(async () => {
        Object.entries(pending).forEach(([k, rs]) => {
          if (!k.includes("period=")) rs.forEach((r) => r(
            model("2024-03", 0.999)));
        });
      });
      expect(screen.queryByText(/0\.999/)).toBeNull();
      expect(screen.getAllByText(/0\.111/).length).toBeGreaterThan(0);
    });
});
