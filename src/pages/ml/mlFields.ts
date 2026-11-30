import type { MlRecord } from "../../api/types";

export const str = (row: MlRecord, ...keys: string[]) => {
  for (const key of keys) if (row[key] != null) return String(row[key]);
  return "";
};
export const int = (row: MlRecord, ...keys: string[]) => {
  for (const key of keys) {
    const value = Number(row[key]);
    if (row[key] != null && Number.isFinite(value)) return value;
  }
  return null;
};
export const list = (row: MlRecord, key: string): string[] =>
  Array.isArray(row[key]) ? (row[key] as unknown[]).map(String) : [];

export const modelId = (m: MlRecord) => int(m, "model_id", "id") ?? 0;
export const modelName = (m: MlRecord) => str(m, "name", "model_name");
/** The registry marks the champion with status "champion". */
export const isChampion = (m: MlRecord) =>
  str(m, "status") === "champion" || m.champion === true
  || m.is_champion === true;
export const isProtected = (m: MlRecord) =>
  m.protected === true || m.is_protected === true;
export const ACTIVE_STATUS = ["queued", "running", "pending", "started"];
export const isActive = (row: MlRecord) =>
  ACTIVE_STATUS.includes(str(row, "status").toLowerCase());
