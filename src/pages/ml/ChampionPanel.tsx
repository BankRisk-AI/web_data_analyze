import { useEffect, useState } from "react";
import { api } from "../../api/client";
import type { MlRecord } from "../../api/types";
import { useLoad } from "../../hooks/useAsync";
import { pct } from "../../lib/format";
import { int, isChampion, modelId, modelName, str } from "./mlFields";

const ALERT_KEYS = ["default_alert_mode", "alert_mode", "threshold_setting"];

export function ChampionPanel({ models, topShare }: {
  models: MlRecord[]; topShare: number | null;
}) {
  const champion = models.find(isChampion);
  const id = champion ? modelId(champion) : null;
  const [card, setCard] = useState<MlRecord | null>(null);
  useEffect(() => { setCard(null); }, [id]);
  useLoad(() => api.mlModel(id!), setCard,
    () => setCard(champion ?? null), [id], !!id);
  const row = card ?? champion;
  const design = row ? ["target", "grid", "feature_set", "label"]
    .map((k) => str(row, k)).filter(Boolean).join(" · ") : "";
  const mode = row ? str(row, ...ALERT_KEYS) : "";
  return (
    <section aria-label="Training pipeline">
      <p className="notice">
        Models trained here use the platform's generic training pipeline
        (label and features of the initial design). The current champion
        (T-7) was trained by the thesis pipeline and is protected;
        candidates trained here do not replace it automatically.
      </p>
      {!champion ? <p className="muted">No champion model is registered.</p> : (
        <dl className="facts">
          <dt>Champion</dt><dd>{modelName(champion) || `#${id}`}</dd>
          <dt>Design</dt><dd>{design || "not recorded on the card"}</dd>
          <dt>Default alert mode</dt>
          <dd>{mode || "not recorded on the card"}
            {topShare != null && ` (platform top share ${pct(topShare, 0)})`}
          </dd>
        </dl>
      )}
    </section>
  );
}
export const topAlertShare = (options: MlRecord) =>
  int(options, "top_alert_share");
