import type { MlCase } from "../../../api/bnmMl";

export function MlCases({ cases }: { cases: MlCase[] }) {
  if (!cases.length) return null;
  return (
    <section aria-label="Cazuri de referinta">
      <h3>Cazuri de referinta</h3>
      <ul>
        {cases.map((c) => (
          <li key={c.case_id}>
            <strong>{c.case_id}</strong> ({c.regime},{" "}
            {c.regime_start} - {c.regime_end ?? "deschis"}):{" "}
            <em>{c.label}</em>. {c.label_reason}{" "}
            <a href={c.source_url} target="_blank"
              rel="noopener noreferrer">Sursa BNM</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
