import { useEffect, useState } from "react";
import { api } from "../../api/client";
import type { ReportQuarter, ReportType } from "../../api/types";
import { ErrorBox } from "../../components/Common";
import { useLoad } from "../../hooks/useAsync";

/** Report type -> year -> quarter; `onChange` gets the quarter's period. */
export function PeriodSelector(
  { onChange }: { onChange?: (period: string) => void },
) {
  const [types, setTypes] = useState<ReportType[]>([]);
  const [type, setType] = useState("");
  const [years, setYears] = useState<number[]>([]);
  const [year, setYear] = useState("");
  const [quarters, setQuarters] = useState<ReportQuarter[]>([]);
  const [period, setPeriod] = useState("");
  const [error, setError] = useState<unknown>(null);
  useLoad(() => api.reportTypes(), (items) => {
    setTypes(items); setType(items[0]?.name ?? "");
  }, setError, []);
  useEffect(() => {
    setYear(""); setPeriod(""); setYears([]); setQuarters([]);
  }, [type]);
  useLoad(() => api.reportYears(type),
    (items) => setYears(items.map((i) => i.year)),
    setError, [type], !!type);
  useEffect(() => { setPeriod(""); setQuarters([]); }, [type, year]);
  useLoad(() => api.reportQuarters(type, Number(year)), setQuarters,
    setError, [type, year], !!type && !!year);
  const choosePeriod = (value: string) => {
    setPeriod(value); onChange?.(value);
  };
  return (
    <section className="period-selector">
      <h2>Reporting period</h2>
      <ErrorBox error={error} />
      <div className="row gap">
        <label>Report type
          <select aria-label="Report type" value={type}
            onChange={(e) => setType(e.target.value)}
            disabled={!types.length}>
            <option value="">Select report type</option>
            {types.map((item) => (
              <option key={item.name} value={item.name}>{item.label}
              </option>))}
          </select></label>
        <label>Year
          <select aria-label="Year" value={year}
            onChange={(e) => setYear(e.target.value)}
            disabled={!type || !years.length}>
            <option value="">Select year</option>
            {years.map((item) => <option key={item}>{item}</option>)}
          </select></label>
        <label>Quarter
          <select aria-label="Quarter" value={period}
            onChange={(e) => choosePeriod(e.target.value)}
            disabled={!year || !quarters.length}>
            <option value="">Select quarter</option>
            {quarters.map((item) => (
              <option key={item.period} value={item.period}>
                {item.quarter} {year} ({item.reporting_date})</option>))}
          </select></label>
      </div>
    </section>
  );
}
