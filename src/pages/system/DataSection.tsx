import { useState } from "react";
import { DATASETS, type Dataset, type PublicPeriod }
  from "../../api/publicData";
import { DatasetViews } from "../../components/dataset/DatasetViews";
import { toYYYYMM } from "../../lib/periodMatch";

export function DataSection({ periods }: { periods: PublicPeriod[] }) {
  const [version, setVersion] = useState<number | null>(null);
  const [dataset, setDataset] = useState<Dataset | "">("");
  const current = periods.find((p) => p.version_id === version)
    ?? periods[0];
  return (
    <section aria-label="Public data">
      <h2>Public dataset</h2>
      <div className="row gap">
        <label>Version
          <select value={current?.version_id ?? ""} onChange={(e) =>
            setVersion(Number(e.target.value))}>
            {periods.map((p) => (
              <option key={p.version_id} value={p.version_id}>
                Q{p.quarter} {p.year} (v{p.version_id})</option>))}
          </select></label>
        <label>Dataset
          <select value={dataset} onChange={(e) =>
            setDataset(e.target.value as Dataset | "")}>
            <option value="">Choose dataset</option>
            {DATASETS.map((d) => <option key={d}>{d}</option>)}
          </select></label>
      </div>
      {current && dataset && (
        <DatasetViews key={`${current.version_id}-${dataset}`}
          version={current.version_id} dataset={dataset}
          period={toYYYYMM(current.period_end)} />)}
    </section>
  );
}
