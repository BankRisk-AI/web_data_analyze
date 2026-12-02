import { useId, useState } from "react";
import {
  AGGREGATES, publicData, type Aggregate, type Dataset,
} from "../../api/publicData";
import { useAsync } from "../../hooks/useAsync";
import { HistogramChart } from "../charts/HistogramChart";
import { ScatterPlot } from "../charts/ScatterPlot";
import { ErrorBox, Spinner } from "../Common";

interface Ctx {
  version: number; dataset: Dataset; period: string; items: string[];
}

function ItemField({ label, value, onChange, items }: {
  label: string; value: string; onChange: (v: string) => void;
  items: string[];
}) {
  const list = useId();
  return (
    <label>{label}
      <input list={list} value={value} placeholder="Indicator code"
        onChange={(e) => onChange(e.target.value.trim())} />
      <datalist id={list}>
        {items.map((c) => <option key={c} value={c} />)}
      </datalist>
    </label>
  );
}

export function HistogramView({ c }: { c: Ctx }) {
  const [item, setItem] = useState("");
  const [run, setRun] = useState("");
  const q = useAsync(() => publicData.histogram(c.version, c.dataset,
    { item: run, period: c.period }), [c.version, c.dataset, c.period, run],
  { enabled: run !== "" });
  return (
    <section aria-label="Histogram">
      <div className="row gap">
        <ItemField label="Item" value={item} onChange={setItem}
          items={c.items} />
        <button className="primary" disabled={!item || q.loading}
          onClick={() => setRun(item)}>Draw histogram</button>
      </div>
      <ErrorBox error={q.error} />
      {q.loading && <Spinner />}
      {q.data && <HistogramChart bins={q.data.bins} item={q.data.item}
        period={q.data.period} rows={q.data.rows} />}
      {!run && <p className="muted">Choose an item code to draw its
        distribution.</p>}
    </section>
  );
}

export function AggregateView({ c }: { c: Ctx }) {
  const [item, setItem] = useState("");
  const [fn, setFn] = useState<(typeof AGGREGATES)[number]>("sum");
  const [run, setRun] = useState<{ item: string; fn: string } | null>(null);
  const q = useAsync(() => publicData.aggregate(c.version, c.dataset, {
    item: run!.item, period: c.period,
    function: run!.fn as (typeof AGGREGATES)[number],
  }), [c.version, c.dataset, c.period, run], { enabled: run !== null });
  return (
    <section aria-label="Aggregate">
      <div className="row gap">
        <ItemField label="Item" value={item} onChange={setItem}
          items={c.items} />
        <label>Function
          <select value={fn} onChange={(e) =>
            setFn(e.target.value as typeof fn)}>
            {AGGREGATES.map((f) => <option key={f}>{f}</option>)}
          </select></label>
        <button className="primary" disabled={!item || q.loading}
          onClick={() => setRun({ item, fn })}>Calculate</button>
      </div>
      <ErrorBox error={q.error} />
      {q.loading && <Spinner />}
      {q.data && <ValueCard a={q.data} />}
      {!run && <p className="muted">Choose an item code and a
        function.</p>}
    </section>
  );
}

export function ValueCard({ a }: { a: Aggregate }) {
  return (
    <div className="status-card" role="group"
      aria-label="Aggregate result">
      <div className="muted">{a.function} of {a.item} · {a.period}</div>
      <strong style={{ fontSize: "1.6rem" }}>
        {a.value === null ? "No value"
          : a.value.toLocaleString(undefined,
            { maximumFractionDigits: 4 })}</strong>
    </div>
  );
}

export function ScatterView({ c }: { c: Ctx }) {
  const [x, setX] = useState("");
  const [y, setY] = useState("");
  const [run, setRun] = useState<[string, string] | null>(null);
  const q = useAsync(() => publicData.scatter(c.version, c.dataset,
    { item_x: run![0], item_y: run![1], period: c.period }),
  [c.version, c.dataset, c.period, run], { enabled: run !== null });
  return (
    <section aria-label="Scatter">
      <div className="row gap">
        <ItemField label="Item X" value={x} onChange={setX}
          items={c.items} />
        <ItemField label="Item Y" value={y} onChange={setY}
          items={c.items} />
        <button className="primary" disabled={!x || !y || q.loading}
          onClick={() => setRun([x, y])}>Draw scatter</button>
      </div>
      <ErrorBox error={q.error} />
      {q.loading && <Spinner />}
      {q.data && <ScatterPlot points={q.data.points} itemX={q.data.item_x}
        itemY={q.data.item_y} period={q.data.period} />}
      {!run && <p className="muted">Choose two item codes.</p>}
    </section>
  );
}
