/**
 * The one place that turns API numbers and dates into text.
 *
 * Units follow openapi.yaml: every ratio and rate is a FRACTION (0.2364 =
 * 23.64%; LCR 2.5 = 250%), shown here as a percent with its unit.
 * Exceptions, also from the contract: `percentile` and job `progress`
 * are already percent (0-100); AUC, PR-AUC and Brier are 0-1 indices; the
 * risk score and its thresholds are 0-1 scores (not rates), shown as a
 * decimal and labelled with their scale.
 */
const NONE = "—";
const nb = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

/** Fraction -> "23.64 %". */
export function pct(v: number | null | undefined, digits = 1): string {
  return nb(v) ? `${(v * 100).toFixed(digits)} %` : NONE;
}
/** Signed percentage points, for contributions in ratio units. */
export function pctPoints(v: number | null | undefined, d = 2): string {
  return nb(v) ? `${v > 0 ? "+" : ""}${(v * 100).toFixed(d)} pp` : NONE;
}
/** A percent that is already 0-100 (percentile, progress). */
export function percentValue(v: number | null | undefined, d = 0): string {
  return nb(v) ? `${v.toFixed(d)} %` : NONE;
}
/** Interval of fractions -> "12.0–30.0 %". */
export function pctRange(r: number[] | null | undefined, d = 1): string {
  return r && r.length === 2
    ? `${(r[0] * 100).toFixed(d)}–${(r[1] * 100).toFixed(d)} %` : NONE;
}
/** 0-1 index (AUC, PR-AUC, Brier) and 0-1 scores: plain decimals. */
export function index01(v: number | null | undefined, d = 3): string {
  return nb(v) ? v.toFixed(d) : NONE;
}
export function indexRange(r: number[] | null | undefined, d = 2): string {
  return r && r.length === 2
    ? `${r[0].toFixed(d)}–${r[1].toFixed(d)}` : NONE;
}
/** Signed contribution to the score (score units). */
export function signed(v: number | null | undefined, d = 3): string {
  return nb(v) ? `${v > 0 ? "+" : ""}${v.toFixed(d)}` : NONE;
}
/** Counts and amounts, grouped, locale independent. */
export function amount(v: number | null | undefined, d = 0): string {
  if (!nb(v)) return NONE;
  return v.toLocaleString("en-US",
    { minimumFractionDigits: d, maximumFractionDigits: d });
}
/** Value of a panel feature, by the unit text the API sends. */
export function byUnit(v: unknown, unit: string): string {
  if (!nb(v)) return NONE;
  return /fraction|ratio|share|rate/i.test(unit) ? pct(v, 2)
    : `${v}${unit ? ` ${unit}` : ""}`;
}

/** ISO date (YYYY-MM-DD) kept as text: no time-zone shift. */
export function isoDate(d: string | null | undefined): string {
  return d ? d.slice(0, 10) : NONE;
}
/** "2024-03-31" or "2024-03" -> "2024-03". */
export const monthOf = (d: string) => d.slice(0, 7);

/** Period formats of the API: alerts YYYYMM, ML YYYY-MM, BNM YYYYQn. */
export function periodLabel(p: string): string {
  if (/^\d{6}$/.test(p)) return `${p.slice(0, 4)}-${p.slice(4)}`;
  return p;
}
/** Quarter-end YYYYMM of a YYYYQn quarter, to compare formats. */
export function quarterToMonth(q: string): string {
  const m = /^(\d{4})Q([1-4])$/.exec(q);
  return m ? `${m[1]}${String(Number(m[2]) * 3).padStart(2, "0")}` : q;
}
/** Chart x-values of the alerts API that mark known events. */
export const ALERT_MARKERS = {
  quarterlyFrom: "201809", nplDefinitionChange: "202006",
} as const;

/** Friendly name of a threshold setting of the ML scores. */
export function settingLabel(setting: string): string {
  if (setting === "top_10pct_per_period") return "Top 10% per period";
  if (setting.startsWith("operating_point")) {
    return "Validation threshold";
  }
  return setting.replace(/_/g, " ");
}

/** `n/a` for null, otherwise 3 significant digits (min/mean/max). */
export function sig3(v: number | null | undefined): string {
  return nb(v) ? String(Number(v.toPrecision(3))) : "n/a";
}
