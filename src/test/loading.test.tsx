import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import App from "../App";
import { classifyName, extensionOf, formatBytes } from "../api/classify";
import { ImportReport } from "../components/ImportReport";
import { ImportPage, ImportsPage } from "../pages/ImportsPages";
import { UploadPage } from "../pages/UploadPage";
import { AuthProvider } from "../auth/AuthProvider";
import { fakeUpload, mockFetch as baseFetch, sampleReport } from "./helpers";

const admin = { "GET /auth/me": () => ({
  user_id: 1, username: "root", role: "admin", csrf_token: "t" }) };
const mockFetch = (routes: Parameters<typeof baseFetch>[0]) =>
  baseFetch({ ...admin, ...routes });
const withAuth = (ui: React.ReactNode) => <AuthProvider>{ui}</AuthProvider>;
import { Route, Routes } from "react-router-dom";

const config = { max_upload_mb: 100, accepted_extensions: [".csv", ".xlsx"], authentication: false };
const file = (name: string, size = 1000) => new File([new Uint8Array(size)], name);
const renderUpload = () => render(withAuth(<MemoryRouter><UploadPage /></MemoryRouter>));

describe("name hints", () => {
  it("mirrors the server rules", () => {
    expect(["tr_oth_2.csv", "TR_CRE.xlsx", "tr_mrk.csv", "tr_sov_x.csv", "SDD_2.xlsx", "TR_Metadata_2.xlsx", "notes.txt"].map(classifyName)).toEqual(["tr_oth", "tr_cre", "tr_mrk", "tr_sov", "SDD", "TR_Metadata", null]);
    expect(extensionOf("A.B.CSV")).toBe(".csv"); expect(formatBytes(64774616)).toBe("61.8 MB"); expect(formatBytes(2048)).toBe("2 KB");
  });
});

describe("import report", () => {
  it("shows files, rows, aggregate rows and the pairs of each data file", () => {
    render(<ImportReport report={sampleReport()} />);
    expect(screen.getByText("Import #5")).toBeInTheDocument(); expect(screen.getByText("396,232")).toBeInTheDocument(); expect(screen.getByText("3,954")).toBeInTheDocument();
    const pairs = screen.getByRole("table", { name: "Pairs of tr_cre_2.csv" });
    expect(within(pairs).getByText("Q1 2020 (31 Mar)")).toBeInTheDocument(); expect(within(pairs).getByText("182,195")).toBeInTheDocument(); expect(within(pairs).getByText("135")).toBeInTheDocument();
    expect(screen.getByText("not recognised")).toBeInTheDocument(); expect(screen.getByText(/the name does not start with/)).toBeInTheDocument();
  });
  it("shows the rejection and the warnings", () => {
    const r = sampleReport({ status: "rejected", error: "no recognised EBA data file (tr_oth, tr_cre, tr_mrk, tr_sov) was found" });
    r.files[0].warnings = ["3 rows have a Period that is not a quarter end"]; render(<ImportReport report={r} />);
    expect(screen.getAllByRole("alert").map((a) => a.textContent).join(" ")).toMatch(/no recognised EBA data file.*not a quarter end/s);
  });
});

describe("upload page", () => {
  it("lists the chosen files with how they will be treated and blocks files the server would refuse", async () => {
    mockFetch({ "GET /config": () => config }); const user = userEvent.setup({ applyAccept: false }); renderUpload();   // the browser filter can be bypassed (All files, drag and drop)
    await user.upload(await screen.findByLabelText("Files to load"), [file("tr_oth_2.csv"), file("notes.csv"), file("budget.pdf")]);
    const t = screen.getByRole("table", { name: "Selected files" });
    expect(within(t).getByText("tr_oth")).toBeInTheDocument(); expect(within(t).getByText(/unrecognised name/)).toBeInTheDocument();
    expect(within(t).getByText(/only .csv and .xlsx files are accepted/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Load files" })).toBeDisabled();                 // the .pdf blocks the upload
    await user.click(screen.getByRole("button", { name: "Remove budget.pdf" }));
    expect(screen.getByRole("button", { name: "Load files" })).toBeEnabled();
  });
  it("uploads with progress and then shows the report", async () => {
    mockFetch({ "GET /config": () => config }); const X = fakeUpload(201, sampleReport()); const user = userEvent.setup(); renderUpload();
    await user.upload(await screen.findByLabelText("Files to load"), [file("tr_cre_2.csv", 5000)]);
    await user.type(screen.getByLabelText(/Edition label/), "2020"); await user.click(screen.getByRole("button", { name: "Load files" }));
    expect(await screen.findByText(/Processing on the server/)).toBeInTheDocument();
    expect(await screen.findByText("Import #5")).toBeInTheDocument();
    expect(X.sent[0].method).toBe("POST"); expect(X.sent[0].url).toBe("/api/imports");
    expect((X.sent[0].form.getAll("files")[0] as File).name).toBe("tr_cre_2.csv"); expect(X.sent[0].form.get("edition")).toBe("2020");
    expect(screen.getByRole("button", { name: "Load more files" })).toBeInTheDocument();
  });
  it("shows the problem details when the server refuses the file", async () => {
    mockFetch({ "GET /config": () => config }); fakeUpload(409, { type: "duplicate-file", title: "File already loaded", status: 409, detail: "tr_cre_2.csv was already loaded in import 5 (same sha256)" });
    const user = userEvent.setup(); renderUpload();
    await user.upload(await screen.findByLabelText("Files to load"), [file("tr_cre_2.csv")]); await user.click(screen.getByRole("button", { name: "Load files" }));
    const alert = await screen.findByRole("alert"); expect(alert).toHaveTextContent("File already loaded"); expect(alert).toHaveTextContent("already loaded in import 5"); expect(alert).toHaveTextContent("409");
    expect(screen.getByRole("button", { name: "Load files" })).toBeEnabled();                    // the user can fix the selection and retry
  });
  it("blocks files above the limit announced by the server", async () => {
    mockFetch({ "GET /config": () => ({ ...config, max_upload_mb: 0.001 }) }); const user = userEvent.setup(); renderUpload();
    await waitFor(() => expect(screen.getByText(/up to 0.001 MB per file/)).toBeInTheDocument());
    await user.upload(await screen.findByLabelText("Files to load"), [file("tr_cre_2.csv", 5000)]);
    expect(screen.getByText(/larger than 0.001 MB/)).toBeInTheDocument(); expect(screen.getByRole("button", { name: "Load files" })).toBeDisabled();
  });
});

describe("imports list and detail", () => {
  const summary = (id: number, has: boolean) => ({ import_id: id, status: "uploaded", edition_label: "2020", created_at: "2026-11-01T21:42:54", created_by: null, files: 3, file_names: ["tr_oth_2.csv", "tr_cre_2.csv", "tr_mrk_2.csv"], error: null, has_staging: has });
  it("drops the staging tables after confirmation and refreshes the list", async () => {
    let has = true; const { calls } = mockFetch({ "GET /imports": () => [summary(5, has)], "DELETE /imports/5/staging": () => { has = false; return { dropped: 3 }; } });
    const user = userEvent.setup(); render(withAuth(<MemoryRouter><ImportsPage /></MemoryRouter>));
    expect(await screen.findByText("present")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Drop staging of import 5" }));
    await user.type(screen.getByRole("dialog").querySelector("input")!, "5");
    await user.click(screen.getByRole("button", { name: "Drop staging" }));
    await waitFor(() => expect(screen.getByText("dropped")).toBeInTheDocument()); expect(calls.some((c) => c.key === "DELETE /imports/5/staging")).toBe(true);
    expect(screen.queryByRole("button", { name: /Drop staging/ })).toBeNull();
  });
  it("does not call a rejected import's missing staging 'dropped'", async () => {
    mockFetch({ "GET /imports": () => [{ ...summary(2, false), status: "rejected" }] }); render(withAuth(<MemoryRouter><ImportsPage /></MemoryRouter>));
    expect(await screen.findByText("none")).toBeInTheDocument(); expect(screen.queryByText("dropped")).toBeNull();
  });
  it("does nothing when the confirmation is refused", async () => {
    const { calls } = mockFetch({ "GET /imports": () => [summary(5, true)] }); const user = userEvent.setup(); render(withAuth(<MemoryRouter><ImportsPage /></MemoryRouter>));
    await user.click(await screen.findByRole("button", { name: "Drop staging of import 5" }));
    await user.click(screen.getByRole("button", { name: "Cancel" })); expect(calls.some((c) => c.key.startsWith("DELETE"))).toBe(false);
  });
  it("shows an import and a 404 problem for an unknown one", async () => {
    mockFetch({ "GET /imports/5": () => sampleReport(), "GET /imports/9": () => ({ status: 404, body: { type: "not-found", title: "Not found", status: 404, detail: "import 9 does not exist" } }) });
    const { unmount } = render(withAuth(<MemoryRouter initialEntries={["/imports/5"]}><Routes><Route path="/imports/:id" element={<ImportPage />} /></Routes></MemoryRouter>));
    expect(await screen.findByText("Import #5")).toBeInTheDocument(); unmount();
    render(withAuth(<MemoryRouter initialEntries={["/imports/9"]}><Routes><Route path="/imports/:id" element={<ImportPage />} /></Routes></MemoryRouter>));
    expect(await screen.findByRole("alert")).toHaveTextContent("import 9 does not exist");
  });
});

describe("shell", () => {
  it("says that there is no authentication yet", async () => {
    baseFetch({ "GET /config": () => config }); render(<App />);
    expect(await screen.findByText(/development mode: no authentication/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Imports" })).toBeInTheDocument();
  });
});
