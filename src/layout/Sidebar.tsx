import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { visibleGroups } from "./navItems";

interface Props {
  collapsed: boolean;
  open: boolean;
  onToggleCollapsed: () => void;
}

export function Sidebar({ collapsed, open, onToggleCollapsed }: Props) {
  const { authEnabled, isAdmin } = useAuth();
  const groups = visibleGroups(!authEnabled || isAdmin);
  const cls = ["shell-sidebar", collapsed ? "is-collapsed" : "",
    open ? "is-open" : ""].join(" ").trim();
  return (
    <aside id="app-sidebar" className={cls}>
      <nav aria-label="Main navigation">
        {groups.map(([group, items]) => (
          <section key={group} aria-label={group}>
            <h2 className="shell-group">{group}</h2>
            <ul>
              {items.map((item) => (
                <li key={item.path}>
                  <NavLink to={item.path} end={item.end}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `shell-link${isActive ? " active" : ""}`}>
                    <item.icon size={18} aria-hidden="true" />
                    <span className="shell-label">{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      {!authEnabled && (
        <p className="muted shell-label shell-devnote">
          development mode: no authentication
        </p>
      )}
      <button type="button" className="shell-collapse"
        aria-pressed={collapsed} onClick={onToggleCollapsed}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
        {collapsed ? <PanelLeftOpen size={18} aria-hidden="true" />
          : <PanelLeftClose size={18} aria-hidden="true" />}
        <span className="shell-label">Collapse</span>
      </button>
    </aside>
  );
}
