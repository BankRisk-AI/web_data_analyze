import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { MlPanel } from "../pages/bnm/ml/MlPanel";
import {
  quarterEnd, regimeOf, regimeRuns, underRegime, withRegime,
} from "../pages/bnm/ml/regime";
import type { MlRow } from "../api/bnmMl";
import { mockFetch } from "./helpers";

const LABEL = "experimental, EU model, not validated on Moldova";
const row = (period: string, score: number, over = {}): MlRow => ({
  period, score, rank: 2, banks_in_period: 11, above_threshold: false,
  band_min: score - 0.05, band_max: score + 0.05, features_present: 7,
  regime: null, ...over,
});
const reg = { case_id: "c1", regime: "early_intervention",
  start: "2015-09-01", end: null };
const body = {
  label: LABEL, threshold: 0.17282, model: "t7", bank_id: "a",
  rows: [row("2015Q2", 0.1234), row("2015Q4", 0.5, {
    above_threshold: true, rank: 1, regime: reg })],
  cases: [{ case_id: "c1", regime: "early_intervention",
    regime_start: "2015-09-01", regime_end: null,
    source_url: "https://bnm.example/x", label: "consistent" as const,
    label_reason: "score above threshold before start",
    pre_start_rows: 1, rows: [] }],
  run: { model_sha256: "abc", git_head: "def" },
};
const KEY = "GET /bnm/banks/a/ml-explore";
const problem = (status: number, type: string, title: string) =>
  ({ status, body: { status, type, code: type, title, message: title,
    request_id: "r" } });

describe("quarterEnd and regimes", () => {
  it("maps a quarter to its last day", () => {
    expect(quarterEnd("2015Q1")).toBe("2015-03-31");
    expect(quarterEnd("2015Q2")).toBe("2015-06-30");
    expect(quarterEnd("2015Q3")).toBe("2015-09-30");
    expect(quarterEnd("2015Q4")).toBe("2015-12-31");
    expect(quarterEnd("2015-Q4")).toBeNull();
  });
  it("is under a regime when start <= period end <= end", () => {
    expect(underRegime("2015Q3", "2015-09-30", null)).toBe(true);
    expect(underRegime("2015Q3", "2015-10-01", null)).toBe(false);
    expect(underRegime("2015Q2", "2015-01-01", "2015-06-29")).toBe(false);
    expect(underRegime("2015Q2", "2015-01-01", "2015-06-30")).toBe(true);
    expect(regimeOf("2016Q1", [reg])?.case_id).toBe("c1");
    expect(regimeOf("2015Q2", [reg])).toBeUndefined();
  });
  it("fills the regime from the cases and groups runs", () => {
    const rows = withRegime(
      [row("2015Q2", 0.1), row("2015Q4", 0.2), row("2016Q2", 0.3)],
      body.cases);
    expect(rows.map((r) => r.regime?.case_id ?? null))
      .toEqual([null, "c1", "c1"]);
    expect(regimeRuns(rows)).toEqual([{ from: "2015Q4", to: "2016Q2" }]);
  });
});

describe("MlPanel", () => {
  it("renders banner, table, cases and footnote", async () => {
    mockFetch({ [KEY]: () => body });
    const user = userEvent.setup();
    render(<MlPanel bankId="a" />);
    expect(screen.getByRole("note")).toHaveTextContent(LABEL);
    await screen.findByLabelText("Scoruri ML pe perioade");
    await user.click(screen.getByRole("button",
      { name: "Model ML (experimental)" }));
    expect(screen.getByText("0.123")).toBeVisible();
    expect(screen.getByText("1 din 11")).toBeVisible();
    expect(screen.getAllByText("da").length).toBe(1);
    expect(screen.getByText("early_intervention")).toBeVisible();
    expect(screen.getByTestId("ml-chart")).toHaveAttribute("aria-label",
      expect.stringContaining("threshold 0.173"));
    const link = screen.getByRole("link", { name: "Sursa BNM" });
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText(/Scorul nu este o probabilitate/))
      .toBeVisible();
  });
  it("shows the plain no-data message on 404 bnm-no-data", async () => {
    mockFetch({ [KEY]: () => problem(404, "bnm-no-data", "No data") });
    render(<MlPanel bankId="a" />);
    expect(await screen.findByText("Fara scor pentru aceasta banca."))
      .toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(LABEL);
  });
  it("shows a short error with the title on 409", async () => {
    mockFetch({ [KEY]: () => problem(409, "bnm-ml-integrity",
      "Model integrity check failed") });
    render(<MlPanel bankId="a" />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Model integrity check failed");
    expect(alert.textContent).not.toContain("{");
  });
});
