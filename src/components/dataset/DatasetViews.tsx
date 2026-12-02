import { useState } from "react";
import type { Dataset } from "../../api/publicData";
import { AggregateView, HistogramView, ScatterView } from "./AnalysisViews";
import { PreviewTable } from "./PreviewTable";
import { ProfileView } from "./ProfileView";
import { useItemSuggestions } from "./useItemSuggestions";

const TABS = [
  "preview", "profile", "histogram", "aggregate", "scatter",
] as const;
type Tab = (typeof TABS)[number];

/** Shared by /public and /system: every view loads on its own. */
export function DatasetViews({ version, dataset, period }: {
  version: number; dataset: Dataset; period: string;
}) {
  const [tab, setTab] = useState<Tab>("preview");
  const items = useItemSuggestions(
    version, dataset, tab !== "preview" && tab !== "profile");
  const c = { version, dataset, period, items };
  return (
    <div>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}>{t}</button>))}
      </div>
      {tab === "preview" &&
        <PreviewTable version={version} dataset={dataset} />}
      {tab === "profile" &&
        <ProfileView version={version} dataset={dataset} />}
      {tab === "histogram" && <HistogramView c={c} />}
      {tab === "aggregate" && <AggregateView c={c} />}
      {tab === "scatter" && <ScatterView c={c} />}
    </div>
  );
}
