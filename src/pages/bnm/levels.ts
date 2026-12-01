import type { BnmLevel, BnmSeriesPoint } from "../../api/bnm";

export interface ChartRow {
  period: string;
  [key: string]: number | string | null | Record<string, string>;
}

const label = (l: BnmLevel) =>
  `${l.source}${l.status === "to_verify" ? " (to verify)" : ""}`;

/**
 * One row per quarter: indicator values plus the regulatory level of that
 * quarter (`min_<indicator>`, `buf_<indicator>`), straight from the API.
 * `sources` carries the source text of each level for the tooltip.
 */
export function chartRows(points: BnmSeriesPoint[]): ChartRow[] {
  return points.map((p) => {
    const sources: Record<string, string> = {};
    const row: ChartRow = { period: p.period, ...p.indicators, sources };
    (p.minima ?? []).forEach((l) => {
      const key = `${l.kind === "minimum" ? "min" : "buf"}_${l.indicator}`;
      row[key] = l.level;
      sources[key] = label(l);
    });
    return row;
  });
}

/** Level keys (`min_x`/`buf_x`) present for a set of indicator keys. */
export function levelKeys(rows: ChartRow[], indicators: string[]) {
  const keys = new Set<string>();
  rows.forEach((r) => Object.keys(r).forEach((k) => {
    const m = /^(min|buf)_(.+)$/.exec(k);
    if (m && indicators.includes(m[2])) keys.add(k);
  }));
  return [...keys].sort();
}

export const levelName = (key: string) =>
  `${key.startsWith("min_") ? "Minimum" : "Buffer level"} ${key.slice(4)}`;
