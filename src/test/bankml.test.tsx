import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { BankMlPanel } from "../pages/bankml/BankMlPanel";
import { groupContributions } from "../pages/bankml/helpers";
import type { MlModelScore } from "../api/mlScores";
import { mockFetch } from "./helpers";

const c = (feature: string, base: string, contribution: number,
  miss = false) => ({
  feature, base_indicator: base, is_missing_indicator: miss,
  value: 1, contribution,
});
const model = (id: number, name: string, over: Partial<MlModelScore> = {})
: MlModelScore => ({
  model_id: id, name, algorithm: "x", status: "validated",
  role: id === 1 ? "champion" : "evaluation model", design: "T-7 final",
  test_metrics: {
    roc_auc: 0.7, recall_top10: 0.2, n_events: 50, base_rate: 0.02,
    ci_bank: { roc_auc: [0.6, 0.8] },
  },
  score: 0.1234, rank: 7, n_scored: 80, percentile: 92.4,
  alerts: [{ setting: "top_10pct_per_period", alert: true }],
  contributions: [
    c("npl_ratio:rank", "npl_ratio", 0.3), c("npl_ratio:vol", "npl_ratio", 0.1),
    c("cet1_ratio:raw", "cet1_ratio", -0.2),
    c("sov:raw:missing", "sov", 0.05, true),
  ], ...over,
});
const champion = model(1, "XGBoost champion", {
  alerts: [
    { setting: "top_10pct_per_period", alert: true },
    { setting: "operating_point_validation_f2", alert: false,
      threshold: 0.1728,
      note: "threshold chosen on validation; test recall 0.19" },
  ],
});
const history = { bank_id: 5, model: { model_id: 1, name: "XGBoost champion",
  algorithm: "xgboost", status: "champion", role: "champion" },
periods: [{ period_end: "2024-03-31", score: 0.1, rank: 3, n_scored: 80,
  percentile: 97,
  alerts: [{ setting: "top_10pct_per_period", alert: true }] }] };

describe("BankMlPanel", () => {
  it("shows score, rank, both modes, comparison and About", async () => {
    mockFetch({
      "GET /ml/banks/5/scores": () => ({
        bank_id: 5, period_end: "2024-03-31",
        models: [champion, model(2, "Logistic regression"),
          model(3, "Random forest", { alerts: [
            { setting: "top_10pct_per_period", alert: false }] })],
      }),
      "GET /ml/banks/5/history": () => history,
    });
    const { container } = render(<BankMlPanel bankId={5} />);
    expect(await screen.findByText(
      /risk score \(ranking, not a calibrated probability\)/))
      .toBeInTheDocument();
    expect(screen.getAllByText("0.123").length).toBeGreaterThan(0);
    expect(screen.getByText(/Rank 7 of 80/)).toBeInTheDocument();
    expect(screen.getByText(/Top 10% per period \(default\)/))
      .toBeInTheDocument();
    expect(screen.getByText(/Validation threshold \(score ≥ 0.173\)/))
      .toBeInTheDocument();
    expect(screen.getByText(/test recall 0.19/)).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Model comparison" });
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(4);
    expect(within(rows[1]).getByText(/≈ 10 of 50/)).toBeInTheDocument();
    const list = within(screen.getByLabelText("Contributions"));
    expect(list.getByText("NPL ratio: +0.400")).toBeInTheDocument();
    expect(list.getByText("CET1 ratio: -0.200")).toBeInTheDocument();
    expect(screen.getByText(/Missing-value effect: Sov \+0.050/))
      .toBeInTheDocument();
    await userEvent.click(screen.getByText("About this model"));
    expect(screen.getByText(/Recall in top 10%: 20.0 %/))
      .toBeInTheDocument();
    expect(screen.getByText(/Base rate 2.0 %/)).toBeInTheDocument();
    expect(screen.getByText(/complementary/)).toBeInTheDocument();
    const text = (container.textContent ?? "").replace(
      /not a calibrated probability/g, "");
    expect(text.toLowerCase()).not.toContain("probability");
  });

  it("selects another period via ?period=", async () => {
    const { calls } = mockFetch({
      "GET /ml/banks/5/scores": (u) => ({
        bank_id: 5, models: [champion],
        period_end: u.searchParams.get("period") === "2023-12"
          ? "2023-12-31" : "2024-03-31" }),
      "GET /ml/banks/5/history": () => ({ ...history, periods: [
        { ...history.periods[0], period_end: "2023-12-31" },
        history.periods[0]] }),
    });
    render(<BankMlPanel bankId={5} />);
    const sel = await screen.findByLabelText("Period");
    expect(sel).toHaveValue("2024-03");
    await userEvent.selectOptions(sel, "2023-12");
    expect(await screen.findByText(/· 2023-12$/)).toBeInTheDocument();
    expect(screen.getByLabelText("Period")).toHaveValue("2023-12");
    expect(screen.getByText(/Selected period: 2023-12/)).toBeInTheDocument();
    expect(calls.some((c) => c.key === "GET /ml/banks/5/scores")).toBe(true);
  });

  it("explains a bank without a score", async () => {
    mockFetch({
      "GET /ml/banks/6/scores": () => ({
        bank_id: 6, period_end: "2024-03-31",
        models: [model(1, "XGBoost champion", { score: null })],
        no_score_reason: { code: "specialist_institution",
          message: "Specialist institutions are not scored." },
      }),
      "GET /ml/banks/6/history": () => ({
        ...history, bank_id: 6, periods: [] }),
    });
    render(<BankMlPanel bankId={6} />);
    expect(await screen.findByText(/Specialist institutions are not scored/))
      .toBeInTheDocument();
    expect(screen.queryByText("Top contributions")).toBeNull();
  });

  it("shows a message when the bank is unknown", async () => {
    mockFetch({});
    render(<BankMlPanel bankId={9} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No ML scores exist for this bank.");
  });
});

describe("groupContributions", () => {
  it("sums variants and keeps :missing apart", () => {
    const g = groupContributions(champion.contributions);
    expect(g.groups.map((x) => [x.label, +x.value.toFixed(2)])).toEqual([
      ["NPL ratio", 0.4], ["CET1 ratio", -0.2]]);
    expect(g.missing.map((x) => x.base)).toEqual(["sov"]);
    expect(groupContributions([c("a:missing", "a", 0, true)]).missing)
      .toEqual([]);
  });
});
