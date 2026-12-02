import { useState } from "react";
import { ApiError } from "../../../api/client";
import { problemCode } from "../../../api/errors";
import { bnmMlExplore } from "../../../api/bnmMl";
import { useAsync } from "../../../hooks/useAsync";
import { Spinner } from "../../../components/Common";
import { MlCases } from "./MlCases";
import { MlChart } from "./MlChart";
import { MlTable } from "./MlTable";
import { withRegime } from "./regime";

/** Same text as the `label` const of the API; shown until it loads. */
const LABEL = "experimental, EU model, not validated on Moldova";

export function MlError({ error }: { error: unknown }) {
  if (error instanceof ApiError
    && problemCode(error.problem) === "bnm-no-data") {
    return <p role="status">Fara scor pentru aceasta banca.</p>;
  }
  const title = error instanceof ApiError ? error.problem.title
    : "Request failed";
  return <p role="alert">Modelul ML nu este disponibil: {title}</p>;
}

export function MlPanel({ bankId }: { bankId: string }) {
  const [open, setOpen] = useState(false);
  const ml = useAsync(() => bnmMlExplore(bankId), [bankId]);
  const d = ml.data;
  const rows = d ? withRegime(d.rows, d.cases) : [];
  return (
    <section aria-label="Model ML (experimental)">
      <h2>
        <button type="button" aria-expanded={open}
          aria-controls="ml-body" onClick={() => setOpen(!open)}>
          Model ML (experimental)
        </button>
      </h2>
      <div className="warning" role="note">{d?.label ?? LABEL}</div>
      {ml.loading && <Spinner />}
      {ml.error != null && <MlError error={ml.error} />}
      <div id="ml-body" hidden={!open}>
        {d && (rows.length === 0
          ? <p role="status">Fara scor pentru aceasta banca.</p> : <>
            <MlChart rows={rows} threshold={d.threshold} />
            <MlTable rows={rows} />
            <MlCases cases={d.cases} />
            <p className="muted">Model {d.model} · run {d.run.git_head}
              {" "}· prag {d.threshold.toFixed(3)}</p>
          </>)}
        <p className="muted">Scorul nu este o probabilitate pentru
          Moldova; banda arata cat variaza scorul cu aproximarile
          variabilelor lipsa.</p>
      </div>
    </section>
  );
}
