import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../App";
import { ApiError } from "../api/client";
import { AuthProvider } from "../auth/AuthProvider";
import { loginErrorKind, loginErrorMessage } from "../auth/loginError";
import { userMessage } from "../api/errors";
import {
  fakeBrowserApis, fakeServer, json, problem, USER,
} from "./authHelpers";

const Where = () => {
  const l = useLocation();
  return <output data-testid="where">{l.pathname + l.search}</output>;
};
function mount(path: string) {
  render(<MemoryRouter initialEntries={[path]}>
    <AuthProvider><AppRoutes /><Where /></AuthProvider></MemoryRouter>);
}
const where = () => screen.getByTestId("where").textContent;
const me = (role: string) => () => json({ ...USER, role, csrf_token: "t" });

beforeEach(() => { fakeBrowserApis(); vi.resetModules(); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("route guards", () => {
  it("anonymous goes to /login with the return path", async () => {
    fakeServer({ "GET /auth/me": () => problem(401, "unauthorized"),
      "GET /config": () => problem(401, "unauthorized") });
    mount("/imports?x=1");
    await screen.findByRole("heading", { name: "Sign in" });
    expect(where()).toBe("/login?return=%2Fimports%3Fx%3D1");
  });

  it("an expired session whose refresh fails goes to /login", async () => {
    fakeServer({ "POST /auth/refresh": () => problem(401, "token-revoked"),
      "GET /config": () => problem(401, "unauthorized") });
    mount("/models");
    await screen.findByRole("heading", { name: "Sign in" });
    expect(where()).toContain("return=%2Fmodels");
  });

  it.each(["/upload", "/imports", "/imports/3", "/processing",
    "/admin/users", "/admin/audit", "/admin/ml"])(
    "user gets the 403 page on %s", async (path) => {
      fakeServer({ "GET /auth/me": me("user") });
      mount(path);
      await screen.findByRole("heading", { name: "Not allowed" });
      expect(where()).toBe("/403");
    });

  it("admin may open /imports", async () => {
    fakeServer({ "GET /auth/me": me("admin"),
      "GET /imports": () => json([]) });
    mount("/imports");
    await screen.findByRole("navigation", { name: "Main navigation" });
    expect(where()).toBe("/imports");
    expect(screen.queryByText("Not allowed")).toBeNull();
  });
});

describe("login return path", () => {
  const signIn = async (ret: string) => {
    const s = fakeServer({
      "GET /auth/me": () => s.state.valid
        ? json({ ...USER, csrf_token: "t" }) : problem(401, "unauthorized"),
      "GET /config": () => problem(401, "unauthorized"),
      "POST /auth/login": () => { s.state.valid = true; return json({
        user: USER, csrf_token: "t", access_expires_in: 900 }); },
      "GET /public/banks": () => json({ rows: [], total: 0, page: 1,
        page_size: 25 }),
      "GET /ml/models": () => json({ items: [], page: 1, page_size: 25 }),
    });
    mount(`/login?return=${ret}`);
    await userEvent.type(await screen.findByLabelText(/username/i), "ana");
    await userEvent.type(screen.getByLabelText(/password/i), "secret");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));
  };
  it.each(["%2F%2Fevil.com", "%5Cevil.com", "https%3A%2F%2Fevil.com",
    "%2F%5Cevil.com"])("%s ends on the home page, in the app",
  async (ret) => {
    await signIn(ret);
    await screen.findByRole("navigation", { name: "Main navigation" },
      { timeout: 4000 });
    await vi.waitFor(() => expect(where()).toBe("/banks"),
      { timeout: 4000 });
  });
  it("follows a normal in-app return path", async () => {
    await signIn("%2Fmodels");
    await screen.findByRole("navigation", { name: "Main navigation" });
    expect(where()).toBe("/models");
  });
});

describe("session ended", () => {
  it("token-revoked mid-session shows the message on /login", async () => {
    fakeServer({ "GET /auth/me": me("admin"),
      "GET /imports": () => problem(401, "token-revoked") });
    mount("/imports");
    await screen.findByRole("heading", { name: "Imports" });
    await screen.findByRole("heading", { name: "Sign in" });
    expect(screen.getByRole("alert").textContent)
      .toContain("session ended");
    expect(where()).toContain("/login?return=");
  });
});

describe("login error kinds", () => {
  const err = (status: number, code?: string) =>
    new ApiError({ title: "t", status, code });
  it.each([
    [err(401, "invalid-credentials"), "credentials", /Wrong username/],
    [err(401, "account-locked"), "locked", /locked/],
    [err(423), "locked", /locked/],
    [err(503), "unavailable", /Server unavailable/],
    [err(500), "unavailable", /Server unavailable/],
    [err(0), "unavailable", /Server unavailable/],
    [new TypeError("x"), "unavailable", /Server unavailable/],
  ])("%#", (error, kind, text) => {
    expect(loginErrorKind(error)).toBe(kind);
    expect(loginErrorMessage(error)).toMatch(text);
    if (kind !== "credentials") {
      expect(loginErrorMessage(error)).not.toMatch(/Wrong/);
    }
  });

  it("the login form shows 'server unavailable' on a 503", async () => {
    fakeServer({ "GET /auth/me": () => problem(401, "unauthorized"),
      "POST /auth/login": () => problem(503, "unavailable") });
    mount("/login");
    await userEvent.type(await screen.findByLabelText("Username"), "ana");
    await userEvent.type(screen.getByLabelText("Password"), "pw");
    fireEvent.submit(screen.getByRole("button", { name: "Sign in" }));
    expect((await screen.findByRole("alert")).textContent)
      .toMatch(/Server unavailable/);
  });
});

describe("error messages", () => {
  it("maps bnm-unavailable", () => {
    expect(userMessage({ title: "x", status: 503, type: "bnm-unavailable" }))
      .toMatch(/Moldovan/);
  });
});

describe("development mode", () => {
  const noAuth = { "GET /auth/me": () => problem(401, "unauthorized"),
    "GET /config": () => json({ authentication: false, max_upload_mb: 1,
      accepted_extensions: [] }) };
  it("is shown in a dev build when the server says so", async () => {
    vi.stubEnv("DEV", true);
    fakeServer(noAuth); mount("/banks");
    expect(await screen.findByText(/development mode: no authentication/))
      .toBeTruthy();
  });
  it("is impossible in a production build", async () => {
    vi.stubEnv("DEV", false);
    const s = fakeServer(noAuth); mount("/banks");
    await screen.findByRole("heading", { name: "Sign in" });
    expect(screen.queryByText(/development mode/)).toBeNull();
    expect(s.count("/config")).toBe(0);
  });
});
