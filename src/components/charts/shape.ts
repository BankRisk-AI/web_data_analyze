/**
 * The histogram/scatter bodies are free-form objects in openapi.yaml
 * (`bins: object[]`, `points: object[]`), so the field names are read
 * tolerantly and in one place. Unreadable entries are dropped.
 */
type Obj = Record<string, unknown>;

const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v
    : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))
      ? Number(v) : null;
const first = (o: Obj, keys: string[]): number | null => {
  for (const k of keys) { const v = num(o[k]); if (v !== null) return v; }
  return null;
};
const text = (o: Obj, keys: string[]): string | null => {
  for (const k of keys) {
    const v = o[k]; if (typeof v === "string" && v) return v;
  }
  return null;
};

export interface Bar { label: string; count: number }
export function histogramBars(bins: Obj[]): Bar[] {
  const out: Bar[] = [];
  bins.forEach((b) => {
    const count = first(b, ["count", "n", "freq", "frequency", "value"]);
    if (count === null) return;
    const lo = first(b, ["lower", "bin_start", "start", "x0", "min", "from"]);
    const hi = first(b, ["upper", "bin_end", "end", "x1", "max", "to"]);
    const label = text(b, ["label", "bin"])
      ?? (lo !== null && hi !== null ? `${lo} - ${hi}`
        : lo !== null ? String(lo) : String(out.length + 1));
    out.push({ label, count });
  });
  return out;
}

export interface Dot { x: number; y: number; name: string | null }
export function scatterDots(
  points: Obj[], itemX: string, itemY: string,
): Dot[] {
  const out: Dot[] = [];
  points.forEach((p) => {
    const x = first(p, ["x", itemX]);
    const y = first(p, ["y", itemY]);
    if (x === null || y === null) return;
    out.push({ x, y, name: text(p, [
      "bank_name", "bank", "name", "institution", "lei", "bank_id",
    ]) ?? (num(p.bank_id) !== null ? `#${p.bank_id}` : null) });
  });
  return out;
}
