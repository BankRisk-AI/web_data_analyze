import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, RequireAdmin, RequireAuth } from "./auth/AuthProvider";
import { AdminAuditPage, AdminUsersPage } from "./pages/AdminPages";
import { AdminMlPage } from "./pages/ml/MlAdminPage";
import { ForbiddenPage, LoginPage } from "./pages/AuthPages";
import { ImportPage, ImportsPage } from "./pages/ImportsPages";
import { UploadPage } from "./pages/UploadPage";
import { ProcessingPage } from "./pages/ProcessingPage";
import { SystemPage } from "./pages/SystemPage";
import { BankDetailPage, BanksPage, CrossSectionPage, PublicExplorePage, RawIndicatorPage } from "./pages/PublicPages";
import { AlertDetailPage, AlertsHeatmapPage, AlertsOverviewPage } from "./pages/AlertsPages";
import { ExperimentDetailPage, ModelDetailPage, ModelsPage } from "./pages/ModelsPages";

import { BnmPage } from "./pages/bnm/BnmPage";
import { BnmBankPage } from "./pages/bnm/BnmBankPage";
import { AppShell } from "./layout/AppShell";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<main className="login-main"><LoginPage /></main>} />
      <Route path="/403" element={<main className="login-main"><ForbiddenPage /></main>} />
      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route path="/" element={<Navigate to="/banks" replace />} />
        <Route path="/upload" element={<RequireAdmin><UploadPage /></RequireAdmin>} />
        <Route path="/imports" element={<RequireAdmin><ImportsPage /></RequireAdmin>} />
        <Route path="/imports/:id" element={<RequireAdmin><ImportPage /></RequireAdmin>} />
        <Route path="/processing" element={<RequireAdmin><ProcessingPage /></RequireAdmin>} />
        <Route path="/system" element={<SystemPage />} />
        <Route path="/public" element={<PublicExplorePage />} />
        <Route path="/banks" element={<BanksPage />} />
        <Route path="/banks/:id" element={<BankDetailPage />} />
        <Route path="/bnm" element={<BnmPage />} />
        <Route path="/bnm/:id" element={<BnmBankPage />} />
        <Route path="/alerts" element={<AlertsOverviewPage />} />
        <Route path="/alerts/heatmap" element={<AlertsHeatmapPage />} />
        <Route path="/alerts/:id" element={<AlertDetailPage />} />
        <Route path="/models" element={<ModelsPage />} />
        <Route path="/models/:id" element={<ModelDetailPage />} />
        <Route path="/experiments/:id" element={<ExperimentDetailPage />} />
        <Route path="/cross-section" element={<CrossSectionPage />} />
        <Route path="/indicators/:indicatorId/series" element={<RawIndicatorPage />} />
        <Route path="/admin/users" element={<RequireAdmin><AdminUsersPage /></RequireAdmin>} />
        <Route path="/admin/audit" element={<RequireAdmin><AdminAuditPage /></RequireAdmin>} />
        <Route path="/admin/ml" element={<RequireAdmin><AdminMlPage /></RequireAdmin>} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>;
}
