import { PeriodSelector } from "./PeriodSelector";
import { useMemo, useState } from "react";
import { useLoad } from "../../hooks/useAsync";
import { api } from "../../api/client";
import type { CrossSection, PanelFeatures } from "../../api/types";
import { ErrorBox } from "../../components/Common";

export function CrossSectionPage() {
  const [features, setFeatures] = useState<PanelFeatures | null>(null);
  const [feature, setFeature] = useState("");
  const [period, setPeriod] = useState("");
  const [exclude, setExclude] = useState(false);
  const [data, setData] = useState<CrossSection | null>(null);
  const [error, setError] = useState<unknown>(null);
  useLoad(
    () => api.panelFeatures(),
    (value) => {
      setFeatures(value);
      setFeature(value.features[0]?.name ?? "");
    },
    setError,
    [],
  );
  useLoad(
    () => api.crossSection({ feature, period, exclude_specialist: exclude }),
    setData,
    setError,
    [feature, period, exclude],
    !!feature && !!period,
  );
  const sortedRows = useMemo(
    () =>
      [...(data?.values ?? [])].sort(
        (a, b) => Number(b.value) - Number(a.value),
      ),
    [data],
  );
  const values = useMemo(
    () => sortedRows.map((row) => Number(row.value)).filter(Number.isFinite),
    [sortedRows],
  );
  const max = Math.max(...values, 1);
  return (
    <div>
      <h1>Panel cross-section</h1>
      <ErrorBox error={error} />
      <PeriodSelector onChange={setPeriod} />
      <section>
        <div className="row gap">
          <label>
            Feature
            <select
              value={feature}
              onChange={(e) => setFeature(e.target.value)}
              disabled={!features}
            >
              {features?.features.map((item) => (
                <option key={item.name}>{item.name}</option>
              ))}
            </select>
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={exclude}
              onChange={(e) => setExclude(e.target.checked)}
            />{" "}
            Exclude specialist institutions
          </label>
        </div>
        {!data ? (
          <p className="muted">
            Select a feature and period to load the cross-section.
          </p>
        ) : !data.values.length ? (
          <p className="muted">No data for this selection.</p>
        ) : (
          <>
            {" "}
            <div className="histogram">
              {values.map((value, i) => (
                <div
                  key={i}
                  title={String(value)}
                  style={{ height: `${Math.max(3, (value / max) * 180)}px` }}
                />
              ))}
            </div>
            <div className="table-wrap">
              <table aria-label="Cross-section values">
                <thead>
                  <tr>
                    <th>Bank</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRows.map((row, i) => (
                    <tr key={i}>
                      <td>
                        {String(row.name ?? row.lei ?? row.bank_id ?? "")}
                      </td>
                      <td className="num">{String(row.value ?? "")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
