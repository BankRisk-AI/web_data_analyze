import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { buildFeatureSeries, PeriodSelector } from "../pages/PublicPages";
import { mockFetch } from "./helpers";

describe("public period selector", () => {
  it("keeps later controls disabled and resets dependent selections", async () => {
    mockFetch({
      "GET /public/report-types": () => [{ name: "cre", label: "Credit", datasets: ["cre"] }],
      "GET /public/report-types/cre/years": () => [{ year: 2024 }, { year: 2023 }],
      "GET /public/report-types/cre/years/2024/quarters": () => [{ period: "202409", quarter: "Q3", reporting_date: "30 Sep" }],
      "GET /public/report-types/cre/years/2023/quarters": () => [{ period: "202309", quarter: "Q3", reporting_date: "30 Sep" }],
    });
    const user = userEvent.setup(); render(<MemoryRouter><PeriodSelector /></MemoryRouter>);
    const type = await screen.findByLabelText("Report type"); const year = screen.getByLabelText("Year"); const quarter = screen.getByLabelText("Quarter");
    expect(year).toBeDisabled(); expect(quarter).toBeDisabled();
    await user.selectOptions(type, "cre"); await waitFor(() => expect(year).toBeEnabled());
    await user.selectOptions(year, "2024"); await waitFor(() => expect(quarter).toBeEnabled());
    await user.selectOptions(quarter, "202409"); expect(quarter).toHaveValue("202409");
    await user.selectOptions(year, "2023"); expect(quarter).toHaveValue("");
  });
});

describe("panel series", () => {
  it("preserves missing values as gaps instead of converting them to zero", () => {
    expect(buildFeatureSeries([{ period: "201809", capital: null }, { period: "201812", capital: 2 }], "capital")).toEqual([
      { period: "201809", value: null, flag: "", outlier: false, extremeGrowth: false },
      { period: "201812", value: 2, flag: "", outlier: false, extremeGrowth: false },
    ]);
  });
});
