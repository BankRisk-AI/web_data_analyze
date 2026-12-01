import type { BnmBank } from "../../api/bnm";

/** "2024Q3" -> 2024*4+2, so quarters compare and step as numbers. */
export const qIndex = (q: string) =>
  Number(q.slice(0, 4)) * 4 + Number(q.slice(5)) - 1;
export const qName = (i: number) =>
  `${Math.floor(i / 4)}Q${(i % 4) + 1}`;

/** All quarters covered by any bank, newest first. */
export function quarterRange(banks: BnmBank[]): string[] {
  if (!banks.length) return [];
  const lo = Math.min(...banks.map((b) => qIndex(b.first_quarter)));
  const hi = Math.max(...banks.map((b) => qIndex(b.last_quarter)));
  const out: string[] = [];
  for (let i = hi; i >= lo; i--) out.push(qName(i));
  return out;
}

/** A bank is shown only for the quarters it covers. */
export const coversQuarter = (b: BnmBank, q: string) =>
  qIndex(q) >= qIndex(b.first_quarter) && qIndex(q) <= qIndex(b.last_quarter);
