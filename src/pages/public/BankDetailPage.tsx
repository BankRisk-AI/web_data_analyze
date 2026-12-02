import { useState } from "react";
import { ALERT_MARKERS, byUnit } from "../../lib/format";
import { useLoad } from "../../hooks/useAsync";
import { Link, useParams } from "react-router-dom";
import {
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../../api/client";
import type {
  FeatureDefinition,
  PanelFeatures,
  PanelSeries,
} from "../../api/types";
import { ErrorBox, Spinner } from "../../components/Common";
import { BankAlertsTab } from "../AlertsPages";
import { BankMlPanel } from "../bankml/BankMlPanel";

function periodValue(row: Record<string, unknown>, feature: string) {
  const value = row[feature];
  return typeof value === "number"
    ? value
    : value == null
      ? null
      : Number(value);
}
function periodLabel(value: unknown) {
  return String(value ?? "");
}
export function buildFeatureSeries(
  rows: Record<string, unknown>[],
  feature: string,
) {
  return rows.map((row) => ({
    period: periodLabel(row.period),
    value: periodValue(row, feature),
    flag: String(row[`${feature}_flag`] ?? row.flag ?? ""),
    outlier: Boolean(row[`${feature}_outlier`] ?? row.outlier),
    extremeGrowth: Boolean(
      row[`${feature}_extreme_growth`] ?? row.extreme_growth,
    ),
  }));
}

export function BankDetailPage() {
  const { id } = useParams();
  const bankId = Number(id);
  const [panel, setPanel] = useState<PanelSeries | null>(null);
  const [features, setFeatures] = useState<PanelFeatures | null>(null);
  const [tab, setTab] = useState<"panel" | "alerts">("panel");
  const [error, setError] = useState<unknown>(null);
  useLoad(
    () => Promise.all([api.bankPanel(bankId), api.panelFeatures()]),
    ([p, f]) => {
      setPanel(p);
      setFeatures(f);
    },
    setError,
    [bankId],
    Number.isInteger(bankId) && bankId > 0,
  );
  return (
    <div>
      <p>
        <Link to="/banks">← Banks</Link>
      </p>
      <h1>Bank panel</h1>
      <ErrorBox error={error} />
      {!panel || !features ? (
        <Spinner />
      ) : (
        <>
          <div className="tabs">
            <button
              className={tab === "panel" ? "active" : ""}
              onClick={() => setTab("panel")}
            >
              Panel
            </button>
            <button
              className={tab === "alerts" ? "active" : ""}
              onClick={() => setTab("alerts")}
            >
              Alerts
            </button>
          </div>
          {tab === "alerts" ? (
            <>
              <BankAlertsTab bankId={bankId} />
              <BankMlPanel bankId={bankId} />
            </>
          ) : !panel.periods.length ? (
            <p className="muted">No panel data for this bank.</p>
          ) : (
            <div className="feature-grid">
              {features.features.map((feature) => (
                <FeatureChart
                  key={feature.name}
                  feature={feature}
                  rows={panel.periods}
                  flags={features.flags}
                  bankId={bankId}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function FeatureChart({
  feature,
  rows,
  flags,
  bankId,
}: {
  feature: FeatureDefinition;
  rows: Record<string, unknown>[];
  flags: Record<string, string>;
  bankId: number;
}) {
  const data = buildFeatureSeries(rows, feature.name);
  return (
    <section className="feature-chart">
      <h2 title={`Formula: ${feature.formula}`}>
        {feature.label}{" "}
        <small>
          {feature.unit} · risk: {feature.risk_direction} · hover for formula
        </small>
      </h2>
      <ResponsiveContainer width="100%" height={190}>
        <LineChart data={data}>
          <XAxis dataKey="period" />
          <YAxis />
          <ReferenceLine
            x={ALERT_MARKERS.quarterlyFrom}
            stroke="#b9682c"
            strokeDasharray="4 4"
            label="Frequency change"
          />
          <ReferenceLine
            x="201900"
            stroke="#607080"
            strokeDasharray="4 4"
            label={
              feature.name === "sovereign_hhi"
                ? "Sovereign template"
                : undefined
            }
          />
          <Tooltip
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const item = payload[0].payload as (typeof data)[number];
              return (
                <div className="chart-tooltip">
                  <strong>{label}</strong>
                  <br />
                  {item.value == null
                    ? (flags[item.flag] ?? item.flag ?? "Missing value")
                    : byUnit(item.value, feature.unit)}
                  <br />
                  <span className="muted">Formula: {feature.formula}</span>
                </div>
              );
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#2463a5"
            dot={(props) => {
              const item = props.payload as (typeof data)[number];
              return (
                <circle
                  cx={props.cx}
                  cy={props.cy}
                  r={
                    item.value == null
                      ? 3
                      : item.outlier || item.extremeGrowth
                        ? 5
                        : 2
                  }
                  fill={
                    item.value == null
                      ? "#b9682c"
                      : item.extremeGrowth
                        ? "#a33b3b"
                        : item.outlier
                          ? "#b9682c"
                          : "#2463a5"
                  }
                  aria-label={
                    item.value == null
                      ? (flags[item.flag] ?? item.flag ?? "Missing value")
                      : undefined
                  }
                />
              );
            }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
      {["capital", "cet1", "tier1", "total"].some((part) =>
        feature.name.toLowerCase().includes(part),
      ) && (
        <Link
          to={`/indicators/${encodeURIComponent(feature.name)}/series`
            + `?bank_id=${bankId}`}
        >
          Open raw indicator series
        </Link>
      )}
    </section>
  );
}
