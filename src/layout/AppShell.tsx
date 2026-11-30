import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useSidebarState } from "./useSidebarState";
import "./layout.css";

export function AppShell() {
  const side = useSidebarState();
  return (
    <div className={`shell${side.collapsed ? " shell-collapsed" : ""}`}>
      <Topbar menuOpen={side.open} onMenu={side.toggleOpen} />
      <Sidebar collapsed={side.collapsed} open={side.open}
        onToggleCollapsed={side.toggleCollapsed} />
      {side.open && (
        <div className="shell-backdrop" data-testid="sidebar-backdrop"
          onClick={side.close} />
      )}
      <main className="shell-main"><Outlet /></main>
    </div>
  );
}
