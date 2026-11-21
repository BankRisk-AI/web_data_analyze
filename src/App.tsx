import { useEffect, useState } from "react";
import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import { api } from "./api/client";
import { ImportPage, ImportsPage } from "./pages/ImportsPages";
import { UploadPage } from "./pages/UploadPage";
import { ProcessingPage } from "./pages/ProcessingPage";
import { SystemPage } from "./pages/SystemPage";
import { BankDetailPage, BanksPage, CrossSectionPage, PublicExplorePage, RawIndicatorPage } from "./pages/PublicPages";
import { AlertDetailPage, AlertsHeatmapPage, AlertsOverviewPage } from "./pages/AlertsPages";
import { ExperimentDetailPage, ModelDetailPage, ModelsPage } from "./pages/ModelsPages";

export default function App() {
  const [auth, setAuth] = useState<boolean | null>(null);
  useEffect(() => { api.config().then((c) => setAuth(c.authentication)).catch(() => setAuth(null)); }, []);
  return (
    <BrowserRouter>
      <header className="topbar">
        <strong>EBA Data Explorer · Loading</strong>
        <nav aria-label="Main"><NavLink to="/" end>Load files</NavLink><NavLink to="/imports">Imports</NavLink><NavLink to="/processing">Processing</NavLink><NavLink to="/public">Public data</NavLink><NavLink to="/banks">Banks</NavLink><NavLink to="/alerts">Alerts</NavLink><NavLink to="/models">Models</NavLink><NavLink to="/alerts/heatmap">Alert heatmap</NavLink><NavLink to="/cross-section">Cross-section</NavLink><NavLink to="/system">Hist Data</NavLink></nav>
        {auth === false && <span className="muted" title="The loading module has no login yet">development mode: no authentication</span>}
      </header>
      <main>
        <Routes>
          <Route path="/" element={<UploadPage />} />
          <Route path="/imports" element={<ImportsPage />} />
          <Route path="/imports/:id" element={<ImportPage />} />
          <Route path="/processing" element={<ProcessingPage />} />
          <Route path="/system" element={<SystemPage />} />
          <Route path="/public" element={<PublicExplorePage />} />
          <Route path="/banks" element={<BanksPage />} />
          <Route path="/banks/:id" element={<BankDetailPage />} />
          <Route path="/alerts" element={<AlertsOverviewPage />} />
          <Route path="/alerts/heatmap" element={<AlertsHeatmapPage />} />
          <Route path="/alerts/:id" element={<AlertDetailPage />} />
          <Route path="/models" element={<ModelsPage />} />
          <Route path="/models/:id" element={<ModelDetailPage />} />
          <Route path="/experiments/:id" element={<ExperimentDetailPage />} />
          <Route path="/cross-section" element={<CrossSectionPage />} />
          <Route path="/indicators/:indicatorId/series" element={<RawIndicatorPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
