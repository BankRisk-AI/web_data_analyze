import type { BnmBank } from "../../api/bnm";
import { Badge } from "../../components/Common";
import { isoDate } from "../../lib/format";

/** Only http(s) links are rendered as links. */
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : undefined);

/** Active / failed / no longer reported; the last is never a failure. */
export function BankState({ bank }: { bank: BnmBank }) {
  if (bank.status === "failed") {
    const l = bank.licence_withdrawal;
    return (
      <span>
        <Badge kind="bad">failed</Badge>
        {l && <span className="muted">
          {" "}licence withdrawn {l.date ? isoDate(l.date) : l.year} ·{" "}
          {l.note}{" "}
          <a href={safeUrl(l.source_url)} target="_blank"
            rel="noopener noreferrer">source</a></span>}
      </span>
    );
  }
  if (bank.status === "no_longer_reported") {
    return (
      <Badge kind="info">
        no longer reported (last quarter {bank.last_reported_quarter ?? "—"})
      </Badge>
    );
  }
  return <Badge kind="ok">active</Badge>;
}

const KIND = { green: "ok", amber: "warn", red: "bad" } as const;
export function StatusBadge({ status }: { status?: string | null }) {
  const kind = KIND[status as keyof typeof KIND] ?? "info";
  return <Badge kind={kind}>{status ?? "not evaluated"}</Badge>;
}
