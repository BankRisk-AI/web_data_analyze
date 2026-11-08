import { useEffect, useState } from "react";
import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import { api } from "./api/client";
import { ImportPage, ImportsPage } from "./pages/ImportsPages";
import { UploadPage } from "./pages/UploadPage";
import { ProcessingPage } from "./pages/ProcessingPage";
import { SystemPage } from "./pages/SystemPage";

export default function App() {
  const [auth, setAuth] = useState<boolean | null>(null);
  useEffect(() => { api.config().then((c) => setAuth(c.authentication)).catch(() => setAuth(null)); }, []);
  return (
    <BrowserRouter>
      <header className="topbar">
        <strong>EBA Data Explorer · Loading</strong>
        <nav aria-label="Main"><NavLink to="/" end>Load files</NavLink><NavLink to="/imports">Imports</NavLink><NavLink to="/processing">Processing</NavLink><NavLink to="/system">Hist Data</NavLink></nav>
        {auth === false && <span className="muted" title="The loading module has no login yet">development mode: no authentication</span>}
      </header>
      <main>
        <Routes>
          <Route path="/" element={<UploadPage />} />
          <Route path="/imports" element={<ImportsPage />} />
          <Route path="/imports/:id" element={<ImportPage />} />
          <Route path="/processing" element={<ProcessingPage />} />
          <Route path="/system" element={<SystemPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
