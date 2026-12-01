import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { pageTitle } from "./pageTitle";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useSidebarState } from "./useSidebarState";
import "./layout.css";

export function AppShell() {
  const side = useSidebarState();
  const { connectionProblem } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => { document.title = pageTitle(pathname); }, [pathname]);
  // focus: into the opened off-canvas sidebar, back to its button on close
  useEffect(() => {
    if (!side.open) return;
    const button = document.activeElement as HTMLElement | null;
    document.querySelector<HTMLElement>("#app-sidebar a, #app-sidebar button")
      ?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const box = document.getElementById("app-sidebar");
      const items = box ? [...box.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled])")] : [];
      if (!items.length) return;
      const first = items[0]; const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      button?.focus?.();
    };
  }, [side.open]);
  return (
    <div className={`shell${side.collapsed ? " shell-collapsed" : ""}`}>
      <Topbar menuOpen={side.open} onMenu={side.toggleOpen} />
      <Sidebar collapsed={side.collapsed} open={side.open}
        onToggleCollapsed={side.toggleCollapsed} />
      {side.open && (
        <div className="shell-backdrop" data-testid="sidebar-backdrop"
          onClick={side.close} />
      )}
      <main className="shell-main">
        {connectionProblem && (
          <div className="error" role="alert">
            Connection problem: the session could not be renewed. You are
            still signed in; retrying.
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}
