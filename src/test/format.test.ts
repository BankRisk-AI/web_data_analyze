import { describe, expect, it } from "vitest";
import {
  amount, byUnit, index01, isoDate, pct, pctPoints, pctRange,
  percentValue, periodLabel, quarterToMonth, settingLabel, signed,
} from "../lib/format";

describe("format", () => {
  it("shows fractions as percent with the unit", () => {
    expect(pct(0.2364, 2)).toBe("23.64 %");
    expect(pct(2.5, 0)).toBe("250 %");
    expect(pct(null)).toBe("—");
    expect(pctRange([0.1, 0.25])).toBe("10.0–25.0 %");
    expect(pctPoints(-0.0123)).toBe("-1.23 pp");
  });
  it("leaves 0-100 percents and indices alone", () => {
    expect(percentValue(92.4)).toBe("92 %");
    expect(index01(0.7)).toBe("0.700");
    expect(signed(0.4)).toBe("+0.400");
  });
  it("formats amounts, dates and periods without time zones", () => {
    expect(amount(1234567)).toBe("1,234,567");
    expect(isoDate("2023-06-14")).toBe("2023-06-14");
    expect(periodLabel("201809")).toBe("2018-09");
    expect(periodLabel("2018Q3")).toBe("2018Q3");
    expect(quarterToMonth("2018Q3")).toBe("201809");
  });
  it("formats panel values by unit text", () => {
    expect(byUnit(0.05, "ratio")).toBe("5.00 %");
    expect(byUnit(1.2, "z-score")).toBe("1.2 z-score");
  });
  it("names settings", () => {
    expect(settingLabel("operating_point_validation_f2"))
      .toBe("Validation threshold");
  });
});
