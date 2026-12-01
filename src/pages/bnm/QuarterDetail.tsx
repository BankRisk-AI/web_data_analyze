import type { BnmCheck, BnmQuarter, BnmRule } from "../../api/bnm";
import { pct } from "../../lib/format";
import { StatusBadge } from "./BankState";

/** Ratios are fractions; anything else the API sends stays text. */
const ratio = (v: unknown) => typeof v === "number" ? pct(v, 2)
  : v == null ? "—" : JSON.stringify(v);

function Rules({ rules }: { rules: BnmRule[] }) {
  if (!rules.length) return <p className="muted">No rule triggered.</p>;
  return (
    <table aria-label="Rules behind the status">
      <thead><tr><th>Rule</th><th>Value</th><th>Threshold</th>
        <th>Threshold source</th></tr></thead>
      <tbody>
        {rules.map((r) => (
          <tr key={r.rule_id}><td>{r.rule_id}</td>
            <td className="num">{ratio(r.value)}</td>
            <td className="num">{ratio(r.threshold)}</td>
            <td>{r.threshold_source ?? "—"}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

function Checks({ checks }: { checks: BnmCheck[] }) {
  if (!checks.length) return <p className="muted">None reported.</p>;
  const live = checks.filter((c) => c.counted);
  const old = checks.length - live.length;
  const above = live.filter((c) => c.breach).length;
  return (
    <>
      <p role="status">
        {live.length} checks counted, {above} above limit
        {old > 0 && `; ${old} superseded definition${old > 1 ? "s" : ""}
          not counted`}.
      </p>
      <table aria-label="Descriptive checks">
        <thead><tr><th>Check</th><th>Value</th><th>Limit</th>
          <th>Result</th><th>Source</th></tr></thead>
        <tbody>
          {checks.map((c, i) => (
            <tr key={`${c.group}-${c.indicator}-${i}`}
              style={c.counted ? undefined
                : { color: "#607080", fontStyle: "italic" }}>
              <td>{c.group}: {c.indicator}
                {!c.counted && <> <strong>(superseded definition)</strong>
                </>}</td>
              <td className="num">{pct(c.value, 2)}</td>
              <td className="num">{c.threshold_text ?? pct(c.limit, 2)}</td>
              <td>{!c.counted ? "not counted" : c.breach == null ? "—"
                : c.breach ? "above limit" : "within limit"}</td>
              <td>{c.limit_source}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function QuarterDetail({ q }: { q: BnmQuarter }) {
  return (
    <div>
      <h3>Quarter {q.period}</h3>
      {Object.values(q.profiles).map((p) => (
        <section key={p.key} aria-label={`Rules ${p.label}`}>
          <h4>{p.label} <StatusBadge status={p.status} /></h4>
          {p.status !== "green" && <Rules rules={p.rules} />}
        </section>
      ))}
      <section aria-label="Descriptive checks outside the engine">
        <h4>Descriptive checks (outside the rules engine)</h4>
        <p className="muted">
          LCR, large exposure, top ten and affiliated parties are shown
          for information and do not change the status above. Values are
          percent of the indicator (LCR 250 % = ratio 2.5).
        </p>
        <Checks checks={q.descriptive_checks} />
      </section>
    </div>
  );
}
