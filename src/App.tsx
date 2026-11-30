import { useState } from "react";
import { BrowserRouter, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, RequireAdmin, RequireAuth, useAuth } from "./auth/AuthProvider";
import { AdminAuditPage, AdminMlPage, AdminUsersPage } from "./pages/AdminPages";
import { ForbiddenPage, LoginPage } from "./pages/AuthPages";
import { ImportPage, ImportsPage } from "./pages/ImportsPages";
import { UploadPage } from "./pages/UploadPage";
import { ProcessingPage } from "./pages/ProcessingPage";
import { SystemPage } from "./pages/SystemPage";
import { BankDetailPage, BanksPage, CrossSectionPage, PublicExplorePage, RawIndicatorPage } from "./pages/PublicPages";
import { AlertDetailPage, AlertsHeatmapPage, AlertsOverviewPage } from "./pages/AlertsPages";
import { ExperimentDetailPage, ModelDetailPage, ModelsPage } from "./pages/ModelsPages";

type NavItem = { label: string; path: string; icon: string };
const navigation: NavItem[] = [
  { label: "Load files", path: "/", icon: "↓" }, { label: "Imports", path: "/imports", icon: "▣" },
  { label: "Processing", path: "/processing", icon: "◈" }, { label: "Public data", path: "/public", icon: "◉" },
  { label: "Banks", path: "/banks", icon: "♙" }, { label: "Alerts", path: "/alerts", icon: "⚠" },
  { label: "Models", path: "/models", icon: "◆" }, { label: "Alert heatmap", path: "/alerts/heatmap", icon: "▦" },
  { label: "Cross-section", path: "/cross-section", icon: "⊞" }, { label: "Hist Data", path: "/system", icon: "◌" },
];

function Header({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { user, authEnabled, logout } = useAuth();
  const items = user?.role === "admin" ? [...navigation,
    { label: "Users", path: "/admin/users", icon: "♟" }, { label: "Audit", path: "/admin/audit", icon: "≡" },
    { label: "ML admin", path: "/admin/ml", icon: "✦" }] : navigation;
  return <><aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`} aria-label="Application navigation">
    <div className="sidebar-brand"><div className="sidebar-logo">EBA</div>{!collapsed && <div><strong>EBA Data Explorer</strong><span>Loading</span></div>}</div>
    <button className="sidebar-toggle" onClick={onToggle} aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}>{collapsed ? "→" : "←"}<span>{!collapsed && "Collapse"}</span></button>
    <nav className="sidebar-nav">{items.map((item) => <NavLink key={item.path} to={item.path} end={item.path === "/"} title={collapsed ? item.label : undefined} className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}><span className="sidebar-icon" aria-hidden="true">{item.icon}</span>{!collapsed && <span>{item.label}</span>}</NavLink>)}</nav>
    <div className="sidebar-account">{!authEnabled && !collapsed && <span className="muted">development mode: no authentication</span>}</div>
  </aside><header className={`app-topbar ${collapsed ? "app-topbar-collapsed" : ""}`}><div className="app-topbar-brand"><div className="sidebar-logo">EBA</div><strong>EBA Data Explorer</strong></div><div className="app-topbar-account">{user && <><span className="topbar-user"><span className="sidebar-avatar">{user.username.slice(0, 1).toUpperCase()}</span><span>{user.username}<small>{user.role}</small></span></span><button className="topbar-logout" onClick={() => void logout()}>↪ Log out</button></>}</div></header></>;
}
function Protected({ children }: { children: React.ReactNode }) { return <RequireAuth>{children}</RequireAuth>; }

function AppContent() {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const isLogin = location.pathname === "/login";
  return <>{!isLogin && <Header collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((value) => !value)} />}<main className={isLogin ? "login-main" : sidebarCollapsed ? "app-main sidebar-main-collapsed" : "app-main"}><Routes><Route path="/login" element={<LoginPage />} /><Route path="/403" element={<ForbiddenPage />} />
    <Route path="*" element={<Protected><Routes><Route path="/" element={<UploadPage />} /><Route path="/imports" element={<ImportsPage />} /><Route path="/imports/:id" element={<ImportPage />} /><Route path="/processing" element={<ProcessingPage />} /><Route path="/system" element={<SystemPage />} /><Route path="/public" element={<PublicExplorePage />} /><Route path="/banks" element={<BanksPage />} /><Route path="/banks/:id" element={<BankDetailPage />} /><Route path="/alerts" element={<AlertsOverviewPage />} /><Route path="/alerts/heatmap" element={<AlertsHeatmapPage />} /><Route path="/alerts/:id" element={<AlertDetailPage />} /><Route path="/models" element={<ModelsPage />} /><Route path="/models/:id" element={<ModelDetailPage />} /><Route path="/experiments/:id" element={<ExperimentDetailPage />} /><Route path="/cross-section" element={<CrossSectionPage />} /><Route path="/indicators/:indicatorId/series" element={<RawIndicatorPage />} /><Route path="/admin/users" element={<RequireAdmin><AdminUsersPage /></RequireAdmin>} /><Route path="/admin/audit" element={<RequireAdmin><AdminAuditPage /></RequireAdmin>} /><Route path="/admin/ml" element={<RequireAdmin><AdminMlPage /></RequireAdmin>} /></Routes></Protected>} /></Routes></main></>;
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppContent /></AuthProvider></BrowserRouter>;
}
