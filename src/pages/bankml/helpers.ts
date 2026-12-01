import type {
  MlAlertSetting, MlContribution, MlModelScore,
} from "../../api/mlScores";

export const DEFAULT_MODE = "top_10pct_per_period";
const ACRONYMS = new Set([
  "npl", "cet1", "roa", "roe", "lcr", "nsfr", "hhi", "rwa", "cre", "eba",
]);

/** "npl_ratio" -> "NPL ratio". */
export function indicatorLabel(base: string): string {
  const words = base.split("_").filter(Boolean).map((w) =>
    ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w.toLowerCase());
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export interface GroupedContribution {
  base: string; label: string; value: number;
}
export interface GroupedContributions {
  groups: GroupedContribution[];
  missing: GroupedContribution[];
}

/** Sum variants per base indicator; ":missing" columns stay apart. */
export function groupContributions(
  items: MlContribution[],
): GroupedContributions {
  const sums = new Map<string, number>();
  const gaps = new Map<string, number>();
  items.forEach((c) => {
    const target = c.is_missing_indicator ? gaps : sums;
    target.set(c.base_indicator,
      (target.get(c.base_indicator) ?? 0) + c.contribution);
  });
  const build = (m: Map<string, number>, keepZero: boolean) =>
    [...m.entries()]
      .filter(([, value]) => keepZero || value !== 0)
      .map(([base, value]) => ({ base, label: indicatorLabel(base), value }))
      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  return { groups: build(sums, true), missing: build(gaps, false) };
}

export const defaultAlert = (m: MlModelScore): MlAlertSetting | undefined =>
  m.alerts.find((a) => a.setting === DEFAULT_MODE);
export const thresholdAlert = (m: MlModelScore) =>
  m.alerts.find((a) => a.setting !== DEFAULT_MODE
    && a.threshold != null);

export const fmt = (v: number | null | undefined, digits = 3) =>
  v == null ? "—" : v.toFixed(digits);
export const monthOf = (d: string) => d.slice(0, 7);

/** Events caught in the top 10%: recall x events (the card has no count). */
export function eventsCaught(m: MlModelScore): string {
  const { recall_top10: r, n_events: n } = m.test_metrics;
  if (r == null || n == null) return "—";
  return `${Math.round(r * n)} of ${n}`;
}
export const ciText = (ci?: number[] | null) =>
  ci && ci.length === 2 ? `${ci[0].toFixed(2)}–${ci[1].toFixed(2)}` : "—";
