import { useState } from "react";
import { useLoad } from "../../hooks/useAsync";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { BankSummary } from "../../api/types";
import { Badge, ErrorBox } from "../../components/Common";

export function BanksPage() {
  const [rows, setRows] = useState<BankSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const [error, setError] = useState<unknown>(null);
  useLoad(
    () =>
      api.banks({
        page,
        page_size: 25,
        search: search || undefined,
        country: country || undefined,
      }),
    (data) => {
      setRows(data.rows);
      setTotal(data.total);
      setError(null);
    },
    setError,
    [page, search, country],
  );
  return (
    <div>
      <h1>Banks</h1>
      <ErrorBox error={error} />
      <section>
        <div className="row gap">
          <label>
            Search name or LEI
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            Country
            <input
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setPage(1);
              }}
            />
          </label>
        </div>
        <div className="table-wrap">
          <table aria-label="Banks">
            <thead>
              <tr>
                <th>Name</th>
                <th>LEI</th>
                <th>Country</th>
                <th>First period</th>
                <th>Last period</th>
                <th>Periods</th>
                <th>Type</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((bank) => (
                <tr key={bank.bank_id}>
                  <td>
                    <Link to={`/banks/${bank.bank_id}`}>
                      {bank.name ?? "Unnamed bank"}
                    </Link>
                  </td>
                  <td>{bank.lei}</td>
                  <td>{bank.country ?? ""}</td>
                  <td>{bank.first_period ?? "—"}</td>
                  <td>{bank.last_period ?? "—"}</td>
                  <td className="num">{bank.periods}</td>
                  <td>
                    {bank.specialist_institution && (
                      <Badge kind="info">Specialist</Badge>
                    )}
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={7} className="muted">
                    No banks found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="row gap">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span className="muted">
            Page {page} · {total.toLocaleString()} banks
          </span>
          <button
            disabled={page * 25 >= total}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
}
