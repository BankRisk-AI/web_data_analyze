import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { BnmBankPage } from "../pages/bnm/BnmBankPage";
import { BnmPage } from "../pages/bnm/BnmPage";
import { chartRows, levelKeys } from "../pages/bnm/levels";
import { newestFirst } from "../pages/bnm/quarters";
import type { BnmSeriesPoint } from "../api/bnm";
import { mockFetch } from "./helpers";



const run = { kind: "h4_record", label: "H4 record", directory: "d",
  run_date: "2026-05-01", source_sha256: "abcdef0123456789" };
const periods = { run, source: {}, notes: [], periods: [
  { period: "2022Q4", regime: "basel3" }, { period: "2024Q4",
    regime: "basel3" }, { period: "2023Q4", regime: "basel3" }] };
const bank = (id: string, name: string, over = {}) => ({
  id, name, status: "active", first_quarter: "2020Q1",
  last_quarter: "2024Q4", last_reported_quarter: null,
  licence_withdrawal: null, historical_names: [], ...over,
});
const banks = {
  run, source: {}, notes: ["BNM NPL per Reg. 231/2011"],
  benchmark: { name: "Sector", role: "benchmark" },
  banks: [
    bank("a", "Alpha"),
    bank("f", "Failed Bank", { status: "failed", last_quarter: "2023Q4",
      licence_withdrawal: { year: 2023, date: "2023-06-14",
        note: "withdrawn by BNM",
        source_url: "https://example.org/x" } }),
    bank("n", "Gone Bank", { status: "no_longer_reported",
      last_quarter: "2022Q4", last_reported_quarter: "2022Q4" }),
  ],
};
const status = (key: string, label: string, period: string) => ({
  run, source: {}, notes: ["ROE not available"], period, regime: "r",
  counts: {}, profile: { key, label, regulatory: key === "legal" },
  banks: [{ id: "a", name: "Alpha", status: key === "legal" ? "green"
    : "red", reason: "r", r0_alert: false, r1_alert: false,
  triggered_rules: [] }],
});
const statusRoute = (url: URL) => url.searchParams.get("profile") === "npl_eba"
  ? status("npl_eba", "sensitivity: EBA NPL thresholds, non-regulatory",
    "2024Q4")
  : status("legal", "BNM regulatory", "2024Q4");

describe("BnmPage", () => {
  it("shows table, profile label, switch and bank states", async () => {
    mockFetch({ "GET /bnm/banks": () => banks,
      "GET /bnm/periods": () => periods,
      "GET /bnm/status": statusRoute });
    render(<MemoryRouter><BnmPage /></MemoryRouter>);
    expect(await screen.findByText("Alpha")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("BNM regulatory");
    const opts = within(screen.getByLabelText("Quarter"))
      .getAllByRole("option").map((o) => o.textContent);
    expect(opts).toEqual(["2024Q4", "2023Q4", "2022Q4"]);
    expect(screen.getByText("green")).toBeInTheDocument();
    expect(screen.getByText(/Sector benchmark/)).toBeInTheDocument();
    // failed / no-longer-reported banks end before 2024Q4: not listed
    expect(screen.queryByText("Failed Bank")).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText("Profile"),
      "npl_eba");
    expect(await screen.findByText("red")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "sensitivity: EBA NPL thresholds, non-regulatory");
  });

  it("shows failed and no-longer-reported banks in their quarter",
    async () => {
      mockFetch({ "GET /bnm/banks": () => banks,
        "GET /bnm/periods": () => periods,
        "GET /bnm/status": () => status("legal", "BNM regulatory",
          "2022Q4") });
      render(<MemoryRouter><BnmPage /></MemoryRouter>);
      expect(await screen.findByText("Failed Bank"))
        .toBeInTheDocument();
      expect(screen.getByText(/licence withdrawn 2023-06-14/))
        .toBeInTheDocument();
      expect(screen.getByRole("link", { name: "source" }))
        .toHaveAttribute("href", "https://example.org/x");
      expect(screen.getByText(/no longer reported \(last quarter 2022Q4\)/))
        .toBeInTheDocument();
      expect(screen.queryByText(/^failed$/i)).not.toBeNull();
      const gone = screen.getByText(/no longer reported/);
      expect(gone.textContent).not.toMatch(/failed/);
    });

  it("shows bnm-no-data as a plain message", async () => {
    const none = { status: 404, body: { type: "bnm-no-data",
      title: "No data", status: 404 } };
    mockFetch({ "GET /bnm/banks": () => banks,
      "GET /bnm/periods": () => periods, "GET /bnm/status": () => none });
    render(<MemoryRouter><BnmPage /></MemoryRouter>);
    expect(await screen.findByText(/no data for this quarter/))
      .toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows a clear message for 503 bnm-unavailable", async () => {
    const down = { status: 503, body: { type: "bnm-unavailable",
      title: "Unavailable", status: 503 } };
    mockFetch({ "GET /bnm/banks": () => down, "GET /bnm/status": () => down,
      "GET /bnm/periods": () => down });
    render(<MemoryRouter><BnmPage /></MemoryRouter>);
    expect(await screen.findByText(/not available on this server/))
      .toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("BnmBankPage", () => {
  it("separates engine rules from descriptive checks", async () => {
    const ind = { total_capital_ratio: 20, tier1_ratio: 18, cet1_ratio: 18,
      npl_ratio: 9, leverage_ratio: null, lcr: 150, lcr_definition: null };
    mockFetch({
      "GET /bnm/banks": () => banks,
      "GET /bnm/banks/a/series": () => ({ run, source: {}, notes: [],
        bank: { id: "a", name: "Alpha", status: "active" },
        profiles: [{ key: "legal", label: "BNM regulatory",
          regulatory: true }],
        series: [{ period: "2024Q4", regime: "r", indicators: ind,
          minima_profile: "p", minima: [{ rule_id: "R", indicator:
            "total_capital_ratio", kind: "minimum", level: 0.1,
          source: "Reg. 111 art. 5", status: "verified" }],
          status: { legal: { status: "red" } } }] }),
      "GET /bnm/banks/a/quarters/2024Q4": () => ({ run, source: {},
        notes: [], bank: { id: "a", name: "Alpha", status: "active" },
        period: "2024Q4", regime: "r", indicators: ind,
        profiles: { legal: { key: "legal", label: "BNM regulatory",
          regulatory: true, status: "red", rules: [{ rule_id: "R-CAP",
            family: "capital", severity: 3, value: 0.075, threshold: 0.1,
            threshold_source: "Reg. 111", threshold_status: "ok" }] } },
        descriptive_checks: [{ group: "LCR", indicator: "lcr", value: 0.8,
          limit: 1, limit_kind: "min", threshold_text: ">= 100",
          breach: true, counted: true, note: null, limit_source: "x" },
        { group: "LCR", indicator: "lcr_old", value: 1.2, limit: 1,
          limit_kind: "min", threshold_text: null, breach: false,
          counted: false, note: null, limit_source: "old def" }] }),
    });
    render(<MemoryRouter initialEntries={["/bnm/a"]}><Routes>
      <Route path="/bnm/:id" element={<BnmBankPage />} /></Routes>
    </MemoryRouter>);
    const rules = await screen.findByRole("table",
      { name: "Rules behind the status" });
    expect(within(rules).getByText("R-CAP")).toBeInTheDocument();
    expect(within(rules).getByText("Reg. 111")).toBeInTheDocument();
    const checks = screen.getByRole("table", { name: "Descriptive checks" });
    expect(within(checks).getByText(">= 100")).toBeInTheDocument();
    expect(within(checks).getByText("80.00 %")).toBeInTheDocument();
    expect(within(checks).getByText(/superseded definition/))
      .toBeInTheDocument();
    expect(screen.getByText(/1 checks counted, 1 above limit; 1 superseded/))
      .toBeInTheDocument();
    expect(within(rules).getByText("7.50 %")).toBeInTheDocument();
    expect(within(rules).getByText("10.00 %")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Indicator values" }))
      .toBeInTheDocument();
    expect(screen.getByText(/outside the rules engine/)).toBeInTheDocument();
    const lv = screen.getByRole("table",
      { name: "Regulatory levels of the quarter" });
    expect(within(lv).getByText("Reg. 111 art. 5")).toBeInTheDocument();
  });
});

describe("regulatory levels", () => {
  const ind = { total_capital_ratio: 0.2, tier1_ratio: 0.18,
    cet1_ratio: null, npl_ratio: 0.05, leverage_ratio: null, lcr: null,
    lcr_definition: null };
  const pt = (period: string, level: number, src: string,
    status: string | null): BnmSeriesPoint => ({
    period, regime: "r", indicators: ind, minima_profile: "p",
    minima: [{ rule_id: "R", indicator: "total_capital_ratio",
      kind: "minimum", level, source: src, status },
    { rule_id: "B", indicator: "tier1_ratio", kind: "buffer_band",
      level: 0.1, source: "buf", status: null }],
    status: {} });
  const points = [pt("2018Q2", 0.12, "Reg. old", "verified"),
    pt("2018Q3", 0.1, "Reg. new", "to_verify")];

  it("derives step levels and sources from the API", () => {
    const rows = chartRows(points);
    expect(rows.map((r) => r.min_total_capital_ratio)).toEqual([0.12, 0.1]);
    expect((rows[1].sources as Record<string, string>)
      .min_total_capital_ratio).toBe("Reg. new (to verify)");
    expect(levelKeys(rows, ["total_capital_ratio"]))
      .toEqual(["min_total_capital_ratio"]);
    expect(levelKeys(rows, ["tier1_ratio"])).toEqual(["buf_tier1_ratio"]);
  });
  it("sorts periods newest first", () => {
    expect(newestFirst(periods.periods)).toEqual(
      ["2024Q4", "2023Q4", "2022Q4"]);
  });
});
