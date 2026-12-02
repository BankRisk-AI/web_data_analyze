import { useEffect, useState } from "react";
import { DatasetViews } from "../../components/dataset/DatasetViews";
import { ErrorBox, Spinner } from "../../components/Common";
import { DATASETS, publicData, type Dataset } from "../../api/publicData";
import { useAsync } from "../../hooks/useAsync";
import { matchPeriod, toYYYYMM } from "../../lib/periodMatch";
import { PeriodSelector } from "./PeriodSelector";

export function PublicExplorePage() {
  const [chosen, setChosen] = useState("");
  const [dataset, setDataset] = useState<Dataset>("cre");
  const periods = useAsync(() => publicData.periods(), []);
  const list = periods.data ?? [];
  const selected = chosen ? matchPeriod(list, chosen) : undefined;
  useEffect(() => {
    if (chosen && periods.data && import.meta.env.DEV) {
      console.debug("[public] selector:", chosen, "periods:",
        periods.data.map((p) => p.period_end),
        "->", selected?.version_id ?? "no match");
    }
  }, [chosen, periods.data, selected]);
  return (
    <div>
      <h1>Public data explorer</h1>
      <p className="muted">Choose one reporting period, then inspect the
        public dataset views.</p>
      <PeriodSelector onChange={setChosen} />
      <ErrorBox error={periods.error} />
      <section>
        <label>Dataset
          <select value={dataset} onChange={(e) =>
            setDataset(e.target.value as Dataset)}>
            {DATASETS.map((d) => <option key={d}>{d}</option>)}
          </select></label>
        {!chosen && <p className="muted">Select a reporting period to
          load a view.</p>}
        {chosen && periods.loading && <Spinner />}
        {chosen && periods.data && !selected && (
          <p role="status">No public version exists for the period{" "}
            {chosen}. Available: {list.length
              ? list.map((p) => toYYYYMM(p.period_end)).join(", ")
              : "none"}.</p>)}
        {selected && (
          <DatasetViews key={`${selected.version_id}-${dataset}`}
            version={selected.version_id} dataset={dataset}
            period={toYYYYMM(selected.period_end)} />)}
      </section>
    </div>
  );
}
