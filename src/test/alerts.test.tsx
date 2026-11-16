import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AlertDetailPage, markerPeriod, sortHeatmapRows, summaryChartData } from "../pages/AlertsPages";
import { mockFetch } from "./helpers";

describe("alerts", () => {
  it("normalizes summary shares to a 100% stacked chart", () => {
    const data = summaryChartData([{ period: "202006", counts: {}, shares: { green: 40, amber: 30, red: 20, not_evaluated: 10 } }]);
    expect(Object.values(data[0]).slice(1).reduce((sum, value) => sum + Number(value), 0)).toBe(100);
  });

  it("sorts heatmap rows by red periods", () => {
    const rows = [
      { alert_id: 1, bank_id: 1, lei: "A", bank_name: "A", period: "202001", level: "green", reason: null, family_scores: null },
      { alert_id: 2, bank_id: 1, lei: "A", bank_name: "A", period: "202002", level: "red", reason: null, family_scores: null },
      { alert_id: 3, bank_id: 2, lei: "B", bank_name: "B", period: "202001", level: "red", reason: null, family_scores: null },
      { alert_id: 4, bank_id: 2, lei: "B", bank_name: "B", period: "202002", level: "red", reason: null, family_scores: null },
    ];
    expect(sortHeatmapRows(rows).map((group) => group[0].bank_id)).toEqual([2, 1]);
  });

  it("labels not evaluated detail family scores from older profiles", async () => {
    mockFetch({
      "GET /public/alerts/7": () => ({
        alert_id: 7, bank_id: 1, version_id: 1, period: "201806", level: "not_evaluated", score: null,
        reason: "Profile predates family scoring", family_scores: null, rules: [], profile_name: "eu_eba",
        profile_version: "1", profile_sha256: "old-sha",
      }),
    });
    render(<MemoryRouter initialEntries={["/alerts/7"]}><Routes><Route path="/alerts/:id" element={<AlertDetailPage />} /></Routes></MemoryRouter>);
    expect((await screen.findAllByText("not available for this profile version")).length).toBe(4);
    expect(screen.getByText("not evaluated")).toBeInTheDocument();
  });

  it("has both required time-axis markers", () => {
    expect(markerPeriod("201809")).toBe("Quarterly data from here");
    expect(markerPeriod("202006")).toBe("NPL definition change");
  });
});
