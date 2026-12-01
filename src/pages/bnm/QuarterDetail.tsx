import type { BnmCheck, BnmQuarter, BnmRule } from "../../api/bnm";
import { StatusBadge } from "./BankState";

const num = (v: number | null | undefined) => (v == null ? "—" : String(v));
const thr = (v: unknown) => v == null ? "—"
  : typeof v === "object" ? JSON.stringify(v) : String(v);

function Rules({ rules }: { rules: BnmRule[] }) {
  if (!rules.length) return <p className="muted">No rule triggered.</p>;
  return (
    <table aria-label="Rules behind the status">
      <thead><tr><th>Rule</th><th>Value</th><th>Threshold</th>
        <th>Threshold source</th></tr></thead>
      <tbody>
        {rules.map((r) => (
          <tr key={r.rule_id}><td>{r.rule_id}</td>
            <td className="num">{num(r.value)}</td>
            <td className="num">{thr(r.threshold)}</td>
            <td>{r.threshold_source ?? "—"}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

function Checks({ checks }: { checks: BnmCheck[] }) {
  if (!checks.length) return <p className="muted">None reported.</p>;
  return (
    <table aria-label="Descriptive checks">
      <thead><tr><th>Check</th><th>Value</th><th>Limit</th>
        <th>Result</th></tr></thead>
      <tbody>
        {checks.map((c, i) => (
          <tr key={`${c.group}-${c.indicator}-${i}`}>
            <td>{c.group}: {c.indicator}</td>
            <td className="num">{num(c.value)}</td>
            <td className="num">{c.threshold_text ?? num(c.limit)}</td>
            <td>{c.breach == null ? "—" : c.breach ? "above limit"
              : "within limit"}</td>
          </tr>
        ))}
      </tbody>
    </table>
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
          for information and do not change the status above.
        </p>
        <Checks checks={q.descriptive_checks} />
      </section>
    </div>
  );
}
