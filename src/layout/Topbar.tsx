import { LogOut, Menu, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import logo from "../assets/logo.svg";

interface Props { menuOpen: boolean; onMenu: () => void }

export function Topbar({ menuOpen, onMenu }: Props) {
  const { user, logout } = useAuth();
  return (
    <header className="shell-topbar">
      <button type="button" className="shell-menu-button"
        aria-label="Open navigation" aria-expanded={menuOpen}
        aria-controls="app-sidebar" onClick={onMenu}>
        <Menu size={20} aria-hidden="true" />
      </button>
      <Link to="/banks" className="shell-brand">
        <img src={logo} alt="" width={32} height={32} />
        <strong>EBA Data Explorer</strong>
      </Link>
      {user && (
        <div className="shell-account">
          <span className="shell-user">
            <UserRound size={18} aria-hidden="true" />
            <span className="shell-username">{user.username}</span>
            <span className={`shell-role role-${user.role}`}>
              {user.role}
            </span>
          </span>
          <button type="button" className="shell-logout"
            onClick={() => void logout()}>
            <LogOut size={16} aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      )}
    </header>
  );
}
