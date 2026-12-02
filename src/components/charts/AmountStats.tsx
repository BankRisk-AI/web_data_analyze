import type { components } from "../../api/generated";
import { sig3 } from "../../lib/format";

type Stats = components["schemas"]["PublicAmountStats"];

/** "min a / mean b / max c", 3 significant digits, n/a for null. */
export const statsText = (s: Stats) =>
  `min ${sig3(s.min)} / mean ${sig3(s.mean)} / max ${sig3(s.max)}`;

export function AmountStats({ stats }: { stats: Stats }) {
  return <p className="muted">Amount: {statsText(stats)}</p>;
}
