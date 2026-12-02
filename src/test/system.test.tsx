import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { SystemPage } from "../pages/SystemPage";
import { mockFetch } from "./helpers";

const health = { status: "ok", version: "1.2", database: true,
  modules: ["ingest", "bnm"], queue: { pending: 1, processing: 2,
    failed_last_24h: 3 }, worker_hint: null };
const periods = [{ version_id: 7, year: 2024, quarter: 3,
  period_end: "2024-09-30", import_id: 4, rows_oth: 10, rows_cre: 20,
  rows_mrk: 30, rows_sov: 40 }];
const ok = {
  "GET /health/details": () => health,
  "GET /public/periods": () => periods,
};
const fail = (status: number, title: string) => () => ({ status, body: {
  status, type: "x", title, message: title, request_id: "r" } });
const page = () => render(<MemoryRouter><SystemPage /></MemoryRouter>);

describe("SystemPage", () => {
  it("renders status and periods from /health/details", async () => {
    const { calls } = mockFetch(ok);
    page();
    expect(await screen.findByText(/modules: ingest, bnm/))
      .toBeInTheDocument();
    expect(screen.getByText(/1 pending, 2 processing, 3 failed/))
      .toBeInTheDocument();
    expect(await screen.findByRole("table", { name: "Public periods" }))
      .toHaveTextContent("Q3 2024");
    expect(calls.map((c) => c.key)).not.toContain("GET /health");
  });
  it("does not crash when health lacks the detail fields", async () => {
    mockFetch({ ...ok, "GET /health/details": () => ({ status: "ok",
      version: "1", database: true }) });
    page();
    expect(await screen.findByText(/modules: none/)).toBeInTheDocument();
  });
  it("a failing section shows its error, the others render", async () => {
    mockFetch({ ...ok, "GET /health/details": fail(500, "Health broke") });
    page();
    expect(await screen.findByRole("alert")).toHaveTextContent("Health broke");
    expect(await screen.findByRole("table", { name: "Public periods" }))
      .toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Public dataset" }))
      .toBeInTheDocument();
  });
  it("a failing periods call leaves the status visible", async () => {
    mockFetch({ ...ok, "GET /public/periods": fail(500, "Periods broke") });
    page();
    expect(await screen.findByRole("alert")).toHaveTextContent("Periods broke");
    expect(await screen.findByText(/modules: ingest, bnm/))
      .toBeInTheDocument();
  });
  it("shows preview and profile, each with its own error", async () => {
    mockFetch({ ...ok,
      "GET /public/versions/7/datasets/oth/preview": () => ({
        version_id: 7, dataset: "oth", columns: ["bank", "amount"],
        rows: [{ bank: "Alpha", amount: 5 }], total: 1, page: 1,
        page_size: 10, pages: 1 }),
      "GET /public/versions/7/datasets/oth/profile": fail(404, "No profile"),
    });
    const user = userEvent.setup(); page();
    await user.selectOptions(await screen.findByLabelText("Dataset"), "oth");
    expect(await screen.findByRole("table", { name: "Preview rows" }))
      .toHaveTextContent("Alpha");
    await user.click(screen.getByRole("tab", { name: "profile" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No profile");
  });
  it("shows a typed profile with null amount stats", async () => {
    mockFetch({ ...ok,
      "GET /public/versions/7/datasets/oth/preview": () => ({
        version_id: 7, dataset: "oth", columns: ["bank"], rows: [],
        total: 0, page: 1, page_size: 10, pages: 0 }),
      "GET /public/versions/7/datasets/oth/profile": () => ({
        version_id: 7, dataset: "oth", rows: 0, columns: [],
        amount: { min: null, max: null, mean: null } }),
    });
    const user = userEvent.setup(); page();
    await user.selectOptions(await screen.findByLabelText("Dataset"), "oth");
    await user.click(screen.getByRole("tab", { name: "profile" }));
    expect(await screen.findByText("No column profile."))
      .toBeInTheDocument();
    expect(screen.getByText(/min n\/a \/ mean n\/a \/ max n\/a/))
      .toBeInTheDocument();
  });
});
