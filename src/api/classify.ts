// Hint shown BEFORE the upload; the server decides (it also checks the content). Mirrors eba_ingest/detect.py.
export const DATA_TYPES = ["tr_oth", "tr_cre", "tr_mrk", "tr_sov"] as const;
export function classifyName(filename: string): string | null {
  const n = filename.toLowerCase();
  for (const t of DATA_TYPES) if (n.startsWith(t)) return t;
  if (n.startsWith("sdd")) return "SDD";
  if (n.startsWith("tr_metadata")) return "TR_Metadata";
  return null;
}
export const extensionOf = (name: string) => { const i = name.lastIndexOf("."); return i < 0 ? "" : name.slice(i).toLowerCase(); };
export const formatBytes = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : b >= 1024 ? `${Math.round(b / 1024)} KB` : `${b} B`);
export const formatNumber = (n: number | null | undefined) => (n === null || n === undefined ? "" : n.toLocaleString("en-US"));
