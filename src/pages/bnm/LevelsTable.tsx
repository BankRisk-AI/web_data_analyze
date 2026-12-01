import type { BnmLevel } from "../../api/bnm";

/** Text alternative to the dashed lines: the selected quarter's levels. */
export function LevelsTable({ level }: { level?: BnmLevel[] }) {
  if (!level?.length) return null;
  return (
    <table aria-label="Regulatory levels of the quarter">
      <thead><tr><th>Indicator</th><th>Kind</th><th>Level</th>
        <th>Source</th></tr></thead>
      <tbody>
        {level.map((l) => (
          <tr key={`${l.rule_id}-${l.kind}`}>
            <td>{l.indicator}</td>
            <td>{l.kind === "minimum" ? "minimum" : "buffer level"}</td>
            <td className="num">{l.level}</td>
            <td>{l.source}{l.status === "to_verify" && " (to verify)"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
