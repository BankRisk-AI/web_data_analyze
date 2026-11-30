import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

const KEY = "eba.sidebar.collapsed";

function readCollapsed(): boolean {
  try { return window.localStorage.getItem(KEY) === "1"; }
  catch { return false; }
}

/** Desktop collapse (remembered) and narrow-screen off-canvas state. */
export function useSidebarState() {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const toggleCollapsed = useCallback(() => {
    setCollapsed((value) => {
      try { window.localStorage.setItem(KEY, value ? "0" : "1"); }
      catch { /* preference only; ignore storage errors */ }
      return !value;
    });
  }, []);
  const close = useCallback(() => setOpen(false), []);
  const toggleOpen = useCallback(() => setOpen((value) => !value), []);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return { collapsed, toggleCollapsed, open, close, toggleOpen };
}
