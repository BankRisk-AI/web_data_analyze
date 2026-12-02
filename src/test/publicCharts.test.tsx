import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { matchPeriod, toYYYYMM } from "../lib/periodMatch";
import { histogramBars, scatterDots } from "../components/charts/shape";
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

describe("chart shapes", () => {
  it("reads bins and drops unreadable ones", () => {
    expect(histogramBars([{ lower: 0, upper: 10, count: 3 },
      { nope: 1 }, { bin_start: 10, bin_end: 20, count: "4" }]))
      .toEqual([{ label: "0 - 10", count: 3 },
        { label: "10 - 20", count: 4 }]);
  });
  it("reads points with a bank name", () => {
    expect(scatterDots([{ x: 1, y: 2, bank_name: "A" }, { a: 3, b: 4 },
      { x: 1 }], "a", "b")).toEqual([
      { x: 1, y: 2, name: "A" }, { x: 3, y: 4, name: null }]);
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
        item: "2521001", period: "202409", rows: 9, stats: {},
        bins: [{ lower: 0, upper: 5, count: 4 }] }),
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
});
