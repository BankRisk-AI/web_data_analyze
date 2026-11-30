import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../App";
import { AuthProvider } from "../auth/AuthProvider";
import { mockFetch } from "./helpers";

function setup(role: "admin" | "user", path = "/alerts") {
  const user = { user_id: 1, username: "ana", role, csrf_token: "t" };
  const { calls } = mockFetch({
    "GET /config": () => ({ authentication: true }),
    "GET /auth/me": () => user,
    "POST /auth/logout": () => ({ status: "logged_out" }),
  });
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider><AppRoutes /></AuthProvider>
    </MemoryRouter>,
  );
  return calls;
}
const nav = async () => within(await screen.findByRole(
  "navigation", { name: "Main navigation" }));

describe("application shell", () => {
  beforeEach(() => { vi.restoreAllMocks(); window.localStorage.clear(); });

  it("shows admin groups only for admin", async () => {
    setup("user");
    const n = await nav();
    expect(n.getByText("Overview")).toBeTruthy();
    expect(n.queryByText("Administration")).toBeNull();
    expect(n.queryByText("Data")).toBeNull();
  });

  it("shows admin groups for admin", async () => {
    setup("admin");
    const n = await nav();
    expect(n.getByText("Administration")).toBeTruthy();
    expect(n.getByText("Data")).toBeTruthy();
  });

  it("marks the active item with aria-current=page", async () => {
    setup("user", "/alerts");
    const n = await nav();
    expect(n.getByRole("link", { name: "Alerts" })
      .getAttribute("aria-current")).toBe("page");
    expect(n.getByRole("link", { name: "Heatmap" })
      .getAttribute("aria-current")).toBeNull();
  });

  it("logout calls the provider", async () => {
    const calls = setup("user");
    fireEvent.click(await screen.findByRole("button", { name: /log out/i }));
    await vi.waitFor(() =>
      expect(calls.some((c) => c.key === "POST /auth/logout")).toBe(true));
  });

  it("opens and closes the off-canvas sidebar", async () => {
    setup("user");
    const open = await screen.findByRole("button",
      { name: "Open navigation" });
    const side = () => document.getElementById("app-sidebar")!;
    expect(side().className).not.toContain("is-open");
    fireEvent.click(open);
    expect(side().className).toContain("is-open");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(side().className).not.toContain("is-open");
    fireEvent.click(open);
    fireEvent.click(screen.getByTestId("sidebar-backdrop"));
    expect(side().className).not.toContain("is-open");
    fireEvent.click(open);
    fireEvent.click((await nav()).getByRole("link", { name: "Models" }));
    expect(side().className).not.toContain("is-open");
  });

  it("redirects / to /banks", async () => {
    setup("user", "/");
    expect(await screen.findByRole("heading", { name: "Banks" }))
      .toBeTruthy();
  });
});
