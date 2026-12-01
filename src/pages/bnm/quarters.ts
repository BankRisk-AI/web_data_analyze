import type { BnmBank } from "../../api/bnm";

/** "2024Q3" -> 2024*4+2, so quarters compare and step as numbers. */
export const qIndex = (q: string) =>
  Number(q.slice(0, 4)) * 4 + Number(q.slice(5)) - 1;

/** Quarters from /bnm/periods, newest first. */
export const newestFirst = (periods: { period: string }[]) =>
  periods.map((p) => p.period).sort((a, b) => qIndex(b) - qIndex(a));

/** A bank is shown only for the quarters it covers. */
export const coversQuarter = (b: BnmBank, q: string) =>
  qIndex(q) >= qIndex(b.first_quarter) && qIndex(q) <= qIndex(b.last_quarter);
