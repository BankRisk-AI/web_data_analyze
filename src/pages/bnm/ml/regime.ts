import type {
  MlCase, MlRegime, MlRow,
} from "../../../api/bnmMl";

/** Last day of a quarter "2015Q2" as ISO date; null if malformed. */
export function quarterEnd(period: string): string | null {
  const m = /^(\d{4})Q([1-4])$/.exec(period);
  if (!m) return null;
  const month = Number(m[2]) * 3;
  const day = month === 6 || month === 9 ? 30 : 31;
  const mm = String(month).padStart(2, "0");
  return `${m[1]}-${mm}-${day}`;
}

/** start <= period end <= end (end null = open); ISO dates compare. */
export function underRegime(
  period: string, start: string, end: string | null,
): boolean {
  const day = quarterEnd(period);
  if (!day) return false;
  return start <= day && (end === null || day <= end);
}

/** The listed regime a period falls under, if any. */
export function regimeOf<
  T extends { start: string; end: string | null },
>(period: string, regimes: T[]): T | undefined {
  return regimes.find((r) => underRegime(period, r.start, r.end));
}

/** Runs of consecutive periods under a regime, for shading. */
export function regimeRuns(
  rows: { period: string; regime: MlRegime | null }[],
): { from: string; to: string }[] {
  const runs: { from: string; to: string }[] = [];
  let open = false;
  rows.forEach((r) => {
    if (!r.regime) { open = false; return; }
    if (open) runs[runs.length - 1].to = r.period;
    else runs.push({ from: r.period, to: r.period });
    open = true;
  });
  return runs;
}

/** Rows with the regime the API sent, else the one the cases give. */
export function withRegime(
  rows: MlRow[], cases: MlCase[],
): MlRow[] {
  const listed = cases.map((c) => ({
    case_id: c.case_id, regime: c.regime,
    start: c.regime_start, end: c.regime_end,
  }));
  return rows.map((r) => ({
    ...r, regime: r.regime ?? regimeOf(r.period, listed) ?? null,
  }));
}
