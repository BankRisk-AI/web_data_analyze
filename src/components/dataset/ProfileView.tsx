import { publicData, type Dataset } from "../../api/publicData";
import { useAsync } from "../../hooks/useAsync";
import { ErrorBox, Spinner } from "../Common";

type Obj = Record<string, unknown>;

/** Scalars only: nested values are not dumped as JSON. */
const cell = (v: unknown): string =>
  typeof v === "number" ? v.toLocaleString(undefined,
    { maximumFractionDigits: 4 })
    : typeof v === "string" || typeof v === "boolean" ? String(v) : "-";
const head = (k: string) => k.replaceAll("_", " ");

/** Columns of the table = the keys the API sent, first seen first. */
export function keysOf(rows: Obj[]): string[] {
  const keys: string[] = [];
  rows.forEach((r) => Object.keys(r).forEach((k) => {
    if (!keys.includes(k)) keys.push(k);
  }));
  return keys;
}

export function ObjectTable({ rows, label }: { rows: Obj[]; label: string }) {
  const keys = keysOf(rows);
  return (
    <div className="table-wrap">
      <table aria-label={label}>
        <thead><tr>{keys.map((k) => <th key={k}>{head(k)}</th>)}</tr>
        </thead>
        <tbody>{rows.map((r, i) => (
          <tr key={i}>{keys.map((k) => <td key={k}>{cell(r[k])}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

export function ProfileView(
  { version, dataset }: { version: number; dataset: Dataset },
) {
  const q = useAsync(() => publicData.profile(version, dataset),
    [version, dataset]);
  const d = q.data;
  const amount = d && Object.keys(d.amount).length ? [d.amount] : [];
  return (
    <section aria-label="Profile">
      <ErrorBox error={q.error} />
      {q.loading && <Spinner label="Loading profile ..." />}
      {d && <p className="muted">{d.rows.toLocaleString()} rows</p>}
      {d && d.columns.length === 0 && (
        <p className="muted" role="status">No column profile.</p>)}
      {d && d.columns.length > 0 && (
        <ObjectTable rows={d.columns} label="Column profile" />)}
      {amount.length > 0 && (
        <><h3>Amount</h3><ObjectTable rows={amount} label="Amount" /></>)}
    </section>
  );
}
