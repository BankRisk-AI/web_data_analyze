import type { ImportDetail } from "../api/types";
import { formatBytes, formatNumber } from "../api/classify";
import { Badge, statusKind } from "./Common";

const MONTH_END: Record<number, string> = { 1: "31 Mar", 2: "30 Jun", 3: "30 Sep", 4: "31 Dec" };
export const quarterLabel = (year: number, quarter: number) => `Q${quarter} ${year} (${MONTH_END[quarter]})`;

/** The report of one import: files, recognised types, rows, aggregate rows and the (year, quarter) pairs found in each data file. */
export function ImportReport({ report }: { report: ImportDetail }) {
  const dataFiles = report.files.filter((f) => f.recognised && f.staging_table);
  return (
    <section aria-label={`Report of import ${report.import_id}`}>
      <h2>Import #{report.import_id} <Badge kind={statusKind(report.status)}>{report.status}</Badge></h2>
      <p className="muted">
        {report.edition_label ? `Edition ${report.edition_label} · ` : ""}{report.created_at ? `${report.created_at.slice(0, 19).replace("T", " ")} · ` : ""}
        {report.created_by ? `${report.created_by} · ` : ""}{report.seconds ? `${report.seconds} s on the server · ` : ""}
        {report.has_staging ? "staging tables present" : "no staging tables"}
      </p>
      {report.error && <div className="error" role="alert"><strong>Rejected</strong> {report.error}</div>}
      <h3>Files</h3>
      <div className="table-wrap">
        <table aria-label="Files of the import">
          <thead><tr><th>File</th><th>Type</th><th>Encoding</th><th className="num">Size</th><th className="num">Rows</th><th className="num">Aggregate rows</th><th className="num">Seconds</th><th>Staging table</th></tr></thead>
          <tbody>
            {report.files.map((f) => (
              <tr key={f.sha256 + f.name}>
                <td title={f.sha256}>{f.name}</td>
                <td>{f.recognised ? <Badge kind="ok">{f.file_type}</Badge> : <><Badge kind="bad">not recognised</Badge> <span className="muted">{f.reason}</span></>}</td>
                <td>{f.encoding}</td><td className="num">{formatBytes(f.size_bytes)}</td>
                <td className="num">{formatNumber(f.rows)}</td><td className="num">{formatNumber(f.aggregate_rows)}</td><td className="num">{f.seconds ?? ""}</td><td><code>{f.staging_table ?? ""}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {dataFiles.map((f) => (
        <div key={f.sha256}>
          <h3>{f.name}: (year, quarter) pairs found in the Period column</h3>
          <table aria-label={`Pairs of ${f.name}`}>
            <thead><tr><th>Quarter</th><th className="num">Banks</th><th className="num">Rows (aggregate excluded)</th></tr></thead>
            <tbody>
              {f.pairs.map((p) => <tr key={`${p.year}-${p.quarter}`}><td>{quarterLabel(p.year, p.quarter)}</td><td className="num">{formatNumber(p.banks)}</td><td className="num">{formatNumber(p.rows)}</td></tr>)}
              {f.pairs.length === 0 && <tr><td colSpan={3} className="muted">no valid period found</td></tr>}
            </tbody>
          </table>
          {f.warnings.map((w) => <div key={w} className="warning" role="alert">{w}</div>)}
        </div>
      ))}
      {report.status === "uploaded" && <p className="muted">The data are staged and ready for validation. Aggregate rows are retained in staging and can be excluded by processing queries.</p>}
    </section>
  );
}
