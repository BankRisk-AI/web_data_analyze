import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../auth/AuthProvider";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { AdminUsersPage } from "../pages/AdminPages";
import { ImportPage, ImportsPage } from "../pages/ImportsPages";
import { UploadPage } from "../pages/UploadPage";
import { AdminMlPage } from "../pages/ml/MlAdminPage";
import { mockFetch, sampleReport } from "./helpers";

const as = (role: string) => ({ "GET /auth/me": () => ({
  user_id: 1, username: "u", role, csrf_token: "t" }) });
const show = (ui: React.ReactNode) => render(
  <MemoryRouter><AuthProvider>{ui}</AuthProvider></MemoryRouter>);

const OPTIONS = { grids: ["g-one", "g-two"], feature_sets: ["fs-a"],
  algorithms: ["ALG1", "ALG2"], thresholds: ["thr-x", "thr-y"],
  max_budget: 7, folds: [2020, 2021], labels: ["L1", "L2"],
  tail_quantiles: [0.9], top_alert_share: 0.1 };
const MODELS = [
  { model_id: 1, name: "T-7", algorithm: "XGB", status: "champion",
    protected: true, target: "far", grid: "g-one" },
  { model_id: 2, name: "cand-2", algorithm: "LR", status: "validated",
    protected: false },
  { model_id: 3, name: "old-3", algorithm: "RF", status: "archived",
    protected: false },
];
const EXPERIMENTS = [{ experiment_id: 9, dataset_id: 4, status: "running" }];
const mlRoutes = (role: string, extra = {}) => ({
  ...as(role),
  "GET /ml/options": () => OPTIONS,
  "GET /ml/models": () => ({ items: MODELS, page: 1, page_size: 50, total: 3 }),
  "GET /ml/experiments": () => ({ items: EXPERIMENTS, page: 1,
    page_size: 20, total: 1 }),
  "GET /ml/models/1": () => ({ ...MODELS[0], threshold_setting:
    "top_10pct_per_period", feature_set: "fs-a" }),
  ...extra,
});

describe("ConfirmDialog", () => {
  const open = (props = {}) => {
    const onResult = vi.fn();
    render(<ConfirmDialog onResult={onResult} options={{
      title: "Delete", message: "m", expected: "exact", ...props }} />);
    return onResult;
  };
  it("needs the exact text and Escape cancels", async () => {
    const onResult = open();
    const confirm = screen.getByRole("button", { name: "Confirm" });
    expect(confirm).toBeDisabled();
    await userEvent.type(screen.getByRole("textbox"), "exac");
    expect(confirm).toBeDisabled();
    await userEvent.type(screen.getByRole("textbox"), "t");
    expect(confirm).toBeEnabled();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onResult).toHaveBeenCalledWith(null);
  });
  it("traps Tab inside the dialog", async () => {
    open();
    const input = screen.getByRole("textbox");
    expect(document.activeElement).toBe(input);
    const confirm = screen.getByRole("button", { name: "Confirm" });
    const cancel = screen.getByRole("button", { name: "Cancel" });
    cancel.focus();
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(input);
    await userEvent.type(input, "exact");
    confirm.focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(input);
  });
});

describe("role user sees no admin controls", () => {
  beforeEach(() => vi.restoreAllMocks());
  const summary = { import_id: 5, status: "uploaded", edition_label: "",
    created_at: "2026-11-01T21:42:54", created_by: null, files: 1,
    file_names: ["tr_oth_2.csv"], error: null, has_staging: true };
  it("imports list", async () => {
    mockFetch({ ...as("user"), "GET /imports": () => [summary] });
    show(<ImportsPage />);
    await screen.findByText("present");
    expect(screen.queryByRole("button", { name: /Drop staging/ })).toBeNull();
    expect(screen.queryByRole("link", { name: "Load files" })).toBeNull();
  });
  it.each([["user", false], ["admin", true]])(
    "import detail (%s)", async (role, visible) => {
    mockFetch({ ...as(role), "GET /imports/5": () => ({
      ...sampleReport(), status: "validated", has_staging: true }),
    "GET /imports/5/jobs": () => [] });
    render(<MemoryRouter initialEntries={["/imports/5"]}><AuthProvider>
      <Routes><Route path="/imports/:id" element={<ImportPage />} /></Routes>
      </AuthProvider></MemoryRouter>);
    await screen.findAllByText(/Import #|tr_/);
    const btns = screen.queryAllByRole("button",
      { name: /Promote|Drop|Retry/ });
    expect(btns.length > 0).toBe(visible);
  });
  it("upload page", async () => {
    mockFetch({ ...as("user"), "GET /config": () => ({
      max_upload_mb: 1, accepted_extensions: [".csv"],
      authentication: true }) });
    show(<UploadPage />);
    await waitFor(() => expect(screen.queryByText("Checking your session ..."))
      .toBeNull());
    expect(screen.queryByLabelText("Files to load")).toBeNull();
    expect(screen.queryByRole("button", { name: "Load files" })).toBeNull();
  });
  it("users page", async () => {
    mockFetch({ ...as("user"), "GET /admin/users": () => [
      { user_id: 2, username: "bo", role: "user", is_active: true,
        locked: false }] });
    show(<AdminUsersPage />);
    await screen.findByText("bo");
    expect(screen.queryByRole("button", { name: "Create" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Reset password|Disable/ }))
      .toBeNull();
  });
  it("ML page", async () => {
    mockFetch(mlRoutes("user"));
    show(<AdminMlPage />);
    await screen.findByText("cand-2");
    for (const name of [/Start experiment/, /Promote/, /Archive/,
      /Delete/, /Cancel experiment/]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });
});

describe("users page for admin", () => {
  it("shows the password policy before submit", async () => {
    mockFetch({ ...as("admin"), "GET /admin/users": () => [] });
    show(<AdminUsersPage />);
    expect((await screen.findByText(/at least 12 characters/)).textContent)
      .toMatch(/12/);
  });
});

describe("ML administration (admin)", () => {
  it("explains the pipeline and shows the champion card", async () => {
    mockFetch(mlRoutes("admin")); show(<AdminMlPage />);
    expect(await screen.findByText(/generic training pipeline/)).toBeTruthy();
    expect(await screen.findByText("top_10pct_per_period", { exact: false }))
      .toBeTruthy();
    expect(screen.getAllByText("T-7").length).toBeGreaterThan(0);
  });

  it("builds the form from /ml/options and posts the choices", async () => {
    mockFetch(mlRoutes("admin"));
    show(<AdminMlPage />);
    const grid = await screen.findByLabelText("Grid");
    expect([...(grid as HTMLSelectElement).options].map((o) => o.value))
      .toEqual(["g-one", "g-two"]);
    expect(screen.getByLabelText(/Budget \(max 7\)/)).toBeTruthy();
    // a running experiment disables the form
    expect(screen.getByRole("button", { name: "Start experiment" }))
      .toBeDisabled();
  });

  it("starts an experiment and polls the job", async () => {
    let body: Record<string, unknown> = {};
    mockFetch(mlRoutes("admin", {
      "GET /ml/experiments": () => ({ items: [], page: 1, page_size: 20,
        total: 0 }),
      "POST /ml/experiments": (_u: URL, i?: RequestInit) => {
        body = JSON.parse(String(i?.body));
        return { experiment_id: 10, job_id: 77 };
      },
      "GET /jobs/77": () => ({ job_id: 77, status: "running", progress: 40,
        kind: "x", import_id: 1 }) }));
    show(<AdminMlPage />);
    await userEvent.type(await screen.findByLabelText("Target"), "far");
    await userEvent.selectOptions(screen.getByLabelText("Grid"), "g-two");
    await userEvent.click(screen.getByRole("button",
      { name: "Start experiment" }));
    await screen.findByText(/40%/);
    expect(body).toMatchObject({ target: "far", grid: "g-two",
      algorithms: ["ALG1"], thresholds: ["thr-x"], folds: [2020, 2021],
      budget: 7, label: "L1", feature_set: "fs-a" });
  });

  it("shows 409 training-in-progress clearly", async () => {
    mockFetch(mlRoutes("admin", {
      "GET /ml/experiments": () => ({ items: [], total: 0, page: 1,
        page_size: 20 }),
      "POST /ml/experiments": () => ({ status: 409, body: {
        type: "training-in-progress", title: "Busy", status: 409 } }) }));
    show(<AdminMlPage />);
    await userEvent.type(await screen.findByLabelText("Target"), "far");
    await userEvent.click(screen.getByRole("button",
      { name: "Start experiment" }));
    expect((await screen.findByRole("alert")).textContent)
      .toMatch(/already in progress/);
  });

  it("cancels a running experiment after confirmation", async () => {
    const { calls } = mockFetch(mlRoutes("admin", {
      "POST /ml/experiments/9/cancel": () => ({ status: "cancelled" }) }));
    show(<AdminMlPage />);
    await userEvent.click(await screen.findByRole("button",
      { name: "Cancel experiment 9" }));
    await userEvent.click(screen.getByRole("button",
      { name: "Cancel experiment" }));
    await waitFor(() => expect(calls.some(
      (c) => c.key === "POST /ml/experiments/9/cancel")).toBe(true));
  });

  it("hides archive and delete for champion and protected models", async () => {
    mockFetch(mlRoutes("admin")); show(<AdminMlPage />);
    await screen.findByText("cand-2");
    expect(screen.queryByRole("button", { name: "Delete T-7" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Archive T-7" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Promote T-7" })).toBeNull();
    expect(screen.getByRole("button", { name: "Promote cand-2" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Archive cand-2" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Archive old-3" })).toBeNull();
  });

  it("deletes by exact name and archives with confirm=id", async () => {
    let deleteBody = ""; let archiveUrl = "";
    mockFetch(mlRoutes("admin", {
      "DELETE /ml/models/2": (_u: URL, i?: RequestInit) => {
        deleteBody = String(i?.body); return { deleted: true };
      },
      "POST /ml/models/2/archive": (u: URL) => {
        archiveUrl = u.search; return { status: "archived" };
      } }));
    show(<AdminMlPage />);
    await userEvent.click(await screen.findByRole("button",
      { name: "Delete cand-2" }));
    const ok = screen.getByRole("button", { name: "Delete" });
    expect(ok).toBeDisabled();
    await userEvent.type(screen.getByRole("textbox"), "cand-2");
    await userEvent.click(ok);
    await waitFor(() => expect(deleteBody).toBe('{"model_name":"cand-2"}'));
    await userEvent.click(await screen.findByRole("button",
      { name: "Archive cand-2" }));
    await userEvent.type(screen.getByRole("textbox"), "2");
    await userEvent.click(screen.getByRole("button", { name: "Archive" }));
    await waitFor(() => expect(archiveUrl).toBe("?confirm=2"));
  });
});
