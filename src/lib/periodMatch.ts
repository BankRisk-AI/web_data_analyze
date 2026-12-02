import type { PublicPeriod } from "../api/publicData";

/**
 * The one period key of the public pages: YYYYMM of the quarter end.
 * Accepts "202409" (PeriodSelector), "2024-09", "2024-09-30" and
 * "2024Q3" / "2024q3". Returns "" for anything else.
 */
export function toYYYYMM(value: string | null | undefined): string {
  const v = (value ?? "").trim();
  const q = /^(\d{4})[Qq]([1-4])$/.exec(v);
  if (q) return `${q[1]}${String(Number(q[2]) * 3).padStart(2, "0")}`;
  const iso = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(v);
  if (iso) return `${iso[1]}${iso[2]}`;
  return /^\d{6}$/.test(v) ? v : "";
}

/**
 * The version of /public/periods that belongs to the value
 * PeriodSelector returned: both sides are compared as the YYYYMM of
 * `period_end` (the selector's `period` is the quarter-end month).
 */
export function matchPeriod(
  periods: PublicPeriod[], selected: string,
): PublicPeriod | undefined {
  const key = toYYYYMM(selected);
  if (!key) return undefined;
  return periods.find((p) => toYYYYMM(p.period_end) === key);
}
