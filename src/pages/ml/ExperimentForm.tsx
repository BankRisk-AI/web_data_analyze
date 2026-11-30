import { FormEvent, useState } from "react";
import { api } from "../../api/client";
import type { MlOptions, MlRecord } from "../../api/types";
import { int, list } from "./mlFields";

function Checks({ legend, values, chosen, onChange }: {
  legend: string; values: string[]; chosen: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const toggle = (v: string) => {
    const next = new Set(chosen);
    if (next.has(v)) next.delete(v); else next.add(v);
    onChange(next);
  };
  return (
    <fieldset><legend>{legend}</legend>
      <div className="row gap">
        {values.map((v) => (
          <label key={v}><input type="checkbox" checked={chosen.has(v)}
            onChange={() => toggle(v)} /> {v}</label>
        ))}
      </div>
    </fieldset>
  );
}
const Select = ({ label, value, values, onChange, blank }: {
  label: string; value: string; values: string[]; blank?: string;
  onChange: (v: string) => void;
}) => (
  <label>{label}
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {blank && <option value="">{blank}</option>}
      {values.map((v) => <option key={v} value={v}>{v}</option>)}
    </select>
  </label>
);

interface Props {
  options: MlOptions;
  targets: string[];
  disabled: boolean;
  onStarted: (created: MlRecord) => void;
  onError: (error: unknown) => void;
}
/** Every choice comes from GET /api/ml/options; nothing is hard-coded. */
export function ExperimentForm(
  { options, targets, disabled, onStarted, onError }: Props,
) {
  const grids = list(options, "grids");
  const algos = list(options, "algorithms");
  const featureSets = list(options, "feature_sets");
  const thresholds = list(options, "thresholds");
  const folds = list(options, "folds");
  const maxBudget = int(options, "max_budget") ?? 1;
  const [target, setTarget] = useState(targets[0] ?? "");
  const [grid, setGrid] = useState(grids[0] ?? "");
  const [featureSet, setFeatureSet] = useState(featureSets[0] ?? "");
  const [label, setLabel] = useState(list(options, "labels")[0] ?? "");
  const [tail, setTail] = useState("");
  const [algorithms, setAlgorithms] = useState(new Set(algos.slice(0, 1)));
  const [chosenThr, setChosenThr] = useState(new Set(thresholds.slice(0, 1)));
  const [chosenFolds, setChosenFolds] = useState(new Set(folds));
  const [budget, setBudget] = useState(maxBudget);
  const [seed, setSeed] = useState("");
  const [busy, setBusy] = useState(false);
  const ready = target.trim() !== "" && grid !== "" && algorithms.size > 0
    && chosenThr.size > 0 && chosenFolds.size > 0;
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    const body: Record<string, unknown> = {
      target: target.trim(), grid, feature_set: featureSet, label,
      algorithms: [...algorithms], thresholds: [...chosenThr],
      folds: [...chosenFolds].map(Number), budget,
    };
    if (tail) body.tail_quantile = Number(tail);
    if (seed.trim()) body.seed = Number(seed);
    try { onStarted(await api.createMlExperiment(body)); }
    catch (error) { onError(error); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} aria-label="Start experiment">
      <div className="row gap">
        <label>Target
          <input value={target} list="ml-targets" required
            onChange={(e) => setTarget(e.target.value)} />
          <datalist id="ml-targets">
            {targets.map((v) => <option key={v} value={v} />)}
          </datalist>
        </label>
        <Select label="Grid" value={grid} values={grids} onChange={setGrid} />
        <Select label="Feature set" value={featureSet}
          values={featureSets} onChange={setFeatureSet} />
        <Select label="Label" value={label} values={list(options, "labels")}
          onChange={setLabel} />
        <Select label="Tail quantile" value={tail} blank="none"
          values={list(options, "tail_quantiles")} onChange={setTail} />
      </div>
      <Checks legend="Algorithms" values={algos} chosen={algorithms}
        onChange={setAlgorithms} />
      <Checks legend="Threshold settings" values={thresholds}
        chosen={chosenThr} onChange={setChosenThr} />
      <Checks legend="Validation folds" values={folds} chosen={chosenFolds}
        onChange={setChosenFolds} />
      <div className="row gap">
        <label>Budget (max {maxBudget})
          <input type="number" min={1} max={maxBudget} value={budget}
            onChange={(e) => setBudget(Number(e.target.value))} />
        </label>
        <label>Seed (optional)
          <input type="number" value={seed}
            onChange={(e) => setSeed(e.target.value)} />
        </label>
      </div>
      <button className="primary" disabled={!ready || busy || disabled}>
        {busy ? "Starting ..." : "Start experiment"}
      </button>
      {disabled && (
        <p className="muted">
          Training is running; wait for it to finish.
        </p>
      )}
    </form>
  );
}
