import { publicData, type Dataset } from "../../api/publicData";
import { useAsync } from "../../hooks/useAsync";

/**
 * Indicator codes seen in the `item` column of the first rows of the
 * dataset, for the item field. Failure only means no suggestions: the
 * preview section shows its own error.
 */
export function useItemSuggestions(
  version: number, dataset: Dataset, enabled = true,
) {
  const q = useAsync(
    () => publicData.preview(version, dataset, { page_size: 500 }),
    [version, dataset], { enabled });
  const codes = new Set<string>();
  q.data?.rows.forEach((r) => {
    const v = r["item"];
    if (typeof v === "string" || typeof v === "number") codes.add(String(v));
  });
  return [...codes].sort();
}
