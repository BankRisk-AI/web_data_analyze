import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { matchPeriod, toYYYYMM } from "../lib/periodMatch";
import { HistogramChart } from "../components/charts/HistogramChart";
import { ScatterPlot } from "../components/charts/ScatterPlot";
import type { Histogram, Scatter } from "../api/publicData";
import { PublicExplorePage } from "../pages/public/PublicExplorePage";
import { mockFetch } from "./helpers";

const period = (over = {}) => ({
  version_id: 7, year: 2024, quarter: 3, period_end: "2024-09-30",
  import_id: 1, rows_oth: 1, rows_cre: 2, rows_mrk: 3, rows_sov: 4,
  ...over,
});
const V = "/public/versions/7/datasets/cre";
const routes = (over: Record<string, () => unknown> = {}) => ({
  "GET /public/report-types": () =>
    [{ name: "cre", label: "Credit", datasets: ["cre"] }],
  "GET /public/report-types/cre/years": () => [{ year: 2024 }],
  "GET /public/report-types/cre/years/2024/quarters": () =>
    [{ period: "202409", quarter: "Q3", reporting_date: "30 Sep" }],
  "GET /public/periods": () => [period()],
  [`GET ${V}/preview`]: () => ({
    version_id: 7, dataset: "cre", columns: ["bank", "item", "amount"],
    rows: [{ bank: "Alpha", item: "2521001", amount: 5 }],
    total: 1, page: 1, page_size: 10, pages: 1 }),
  ...over,
});

describe("period matching", () => {
  it("normalises every period spelling to YYYYMM", () => {
    expect(toYYYYMM("202409")).toBe("202409");
    expect(toYYYYMM("2024-09-30")).toBe("202409");
    expect(toYYYYMM("2024Q3")).toBe("202409");
    expect(toYYYYMM("x")).toBe("");
  });
  it("matches the selector value to a version on period_end", () => {
    const ps = [period(), period({ version_id: 8, period_end: "2024-12-31",
      quarter: 4 })];
    expect(matchPeriod(ps, "202412")?.version_id).toBe(8);
    expect(matchPeriod(ps, "202409")?.version_id).toBe(7);
    expect(matchPeriod(ps, "202406")).toBeUndefined();
    expect(matchPeriod(ps, "")).toBeUndefined();
  });
});

const stats = { min: 1, max: 1234.5678, mean: 0.123456 };
const hist = (over: Partial<Histogram> = {}): Histogram => ({
  version_id: 7, dataset: "cre", item: "2521001", period: "202409",
  rows: 9, stats, bins: [{ x0: 0, x1: 5, count: 4 },
    { x0: 5, x1: 10, count: 5 }], ...over });
const scatter = (points: Scatter["points"]): Scatter => ({
  version_id: 7, dataset: "cre", item_x: "A", item_y: "B",
  period: "202409", points });

describe("HistogramChart", () => {
  it("one row per bin, labelled x0 – x1, with 3-digit stats", () => {
    render(<HistogramChart data={hist()} />);
    const t = screen.getByRole("table", { hidden: true,
      name: "Histogram bins" });
    expect(t).toHaveTextContent("0 – 5");
    expect(t).toHaveTextContent("5 – 10");
    expect(screen.getByText(/9 rows/)).toBeInTheDocument();
    expect(screen.getByText(/min 1 \/ mean 0\.123 \/ max 1230/))
      .toBeInTheDocument();
  });
  it("shows n/a for null stats", () => {
    render(<HistogramChart data={hist({
      stats: { min: null, max: null, mean: null } })} />);
    expect(screen.getByText(/min n\/a \/ mean n\/a \/ max n\/a/))
      .toBeInTheDocument();
  });
  it("says so when there are no bins", () => {
    render(<HistogramChart data={hist({ bins: [], rows: 0 })} />);
    expect(screen.getByRole("status"))
      .toHaveTextContent("No histogram data");
    expect(screen.queryByTestId("histogram")).toBeNull();
  });
});

describe("ScatterPlot", () => {
  it("plots complete points only and counts the others", () => {
    render(<ScatterPlot data={scatter([
      { lei_code: "LEI1", x: 1, y: 2 },
      { lei_code: "LEI2", x: null, y: 3 },
      { lei_code: "LEI3", x: 4, y: null }])} />);
    const t = screen.getByRole("table", { hidden: true,
      name: "Scatter points" });
    expect(t).toHaveTextContent("LEI1");
    expect(t).not.toHaveTextContent("LEI2");
    expect(t).not.toHaveTextContent("LEI3");
    expect(screen.getByText("2 points without values"))
      .toBeInTheDocument();
    expect(screen.getByText(/· 1 points/)).toBeInTheDocument();
  });
  it("handles no points and all-null points", () => {
    const { rerender } = render(<ScatterPlot data={scatter([])} />);
    expect(screen.getByRole("status")).toHaveTextContent("No points");
    expect(screen.queryByText(/without values/)).toBeNull();
    rerender(<ScatterPlot data={scatter([
      { lei_code: "L", x: null, y: null }])} />);
    expect(screen.getByRole("status")).toHaveTextContent("No points");
    expect(screen.getByText("1 points without values"))
      .toBeInTheDocument();
  });
});

describe("PublicExplorePage", () => {
  const open = async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><PublicExplorePage /></MemoryRouter>);
    await user.selectOptions(await screen.findByLabelText("Year")
      .then(() => screen.getByLabelText("Report type")), "cre");
    await user.selectOptions(await waitFor(() => {
      const y = screen.getByLabelText("Year");
      expect(y).toBeEnabled(); return y;
    }), "2024");
    await user.selectOptions(await waitFor(() => {
      const q = screen.getByLabelText("Quarter");
      expect(q).toBeEnabled(); return q;
    }), "202409");
    return user;
  };
  it("shows the preview as a table, not JSON", async () => {
    mockFetch(routes());
    await open();
    const t = await screen.findByRole("table", { name: "Preview rows" });
    expect(t).toHaveTextContent("Alpha");
    expect(document.querySelector("pre")).toBeNull();
  });
  it("says so when no version exists for the period", async () => {
    mockFetch(routes({ "GET /public/periods": () => [period({
      period_end: "2023-03-31" })] }));
    await open();
    expect(await screen.findByText(/No public version exists/))
      .toBeInTheDocument();
  });
  it("sends a real item and the function, and shows a card", async () => {
    const { calls } = mockFetch(routes({
      [`GET ${V}/aggregate`]: () => ({ version_id: 7, dataset: "cre",
        item: "2521001", period: "202409", function: "avg", value: 12.5 }),
    }));
    const user = await open();
    await screen.findByRole("table", { name: "Preview rows" });
    await user.click(screen.getByRole("tab", { name: "aggregate" }));
    await user.type(screen.getByLabelText("Item"), "2521001");
    await user.selectOptions(screen.getByLabelText("Function"), "avg");
    await user.click(screen.getByRole("button", { name: "Calculate" }));
    const card = await screen.findByRole("group",
      { name: "Aggregate result" });
    expect(card).toHaveTextContent("12.5");
    const call = calls.find((c) => c.key.endsWith("/aggregate"));
    expect(call).toBeTruthy();
  });
  it("shows a histogram chart and an error state", async () => {
    mockFetch(routes({
      [`GET ${V}/histogram`]: () => ({ version_id: 7, dataset: "cre",
        item: "2521001", period: "202409", rows: 9, stats,
        bins: [{ x0: 0, x1: 5, count: 4 }] }),
      [`GET ${V}/profile`]: () => ({ status: 422, body: {
        status: 422, type: "invalid", title: "Invalid", message: "bad",
        request_id: "r" } }),
    }));
    const user = await open();
    await user.click(screen.getByRole("tab", { name: "profile" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "histogram" }));
    await user.type(screen.getByLabelText("Item"), "2521001");
    await user.click(screen.getByRole("button",
      { name: "Draw histogram" }));
    expect(await screen.findByTestId("histogram")).toBeInTheDocument();
    expect(screen.getByText(/Item 2521001 · period 202409/))
      .toBeInTheDocument();
  });
  it("shows the profile as a table with an amount line", async () => {
    mockFetch(routes({ [`GET ${V}/profile`]: () => ({
      version_id: 7, dataset: "cre", rows: 3,
      columns: [{ name: "bank", nulls: 0, distinct: 2 },
        { name: "amount", nulls: 1, distinct: 5 }],
      amount: { min: null, max: null, mean: null } }) }));
    const user = await open();
    await user.click(screen.getByRole("tab", { name: "profile" }));
    const t = await screen.findByRole("table", { name: "Column profile" });
    expect(t).toHaveTextContent("Nulls");
    expect(t).toHaveTextContent("amount");
    expect(screen.getByText(/min n\/a \/ mean n\/a/))
      .toBeInTheDocument();
    expect(document.querySelector("pre")).toBeNull();
  });
});
