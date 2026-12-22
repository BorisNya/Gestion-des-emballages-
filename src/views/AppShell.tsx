import type { ReactNode } from "react";
import type { PageName } from "../models/packaging";
import { PAGE_TITLES } from "../models/packaging";

const navigation: { page: PageName; icon: string; label: string }[] = [
  { page: "dashboard", icon: "â–¦", label: "Vue d'ensemble" },
  { page: "stock", icon: "â–¤", label: "Mes emballages" },
  { page: "movements", icon: "â‡„", label: "Mouvements" },
  { page: "history", icon: "â—·", label: "Historique" },
];

export function AppShell({
  page,
  email,
  dataError,
  children,
  onNavigate,
  onLogout,
  onDismissError,
  onRetry,
}: {
  page: PageName;
  email: string;
  dataError: string;
  children: ReactNode;
  onNavigate: (page: PageName) => void;
  onLogout: () => void;
  onDismissError: () => void;
  onRetry: () => void;
}) {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">E</div>
          <div><div className="brand-name">Emballages</div><div className="brand-caption">Gestion de dÃ©pÃ´t</div></div>
        </div>
        <div className="nav-label">Espace de travail</div>
        <nav className="nav" aria-label="Navigation principale">
          {navigation.map((item) => (
            <button
              className={page === item.page ? "active" : ""}
              data-page={item.page}
              key={item.page}
              onClick={() => onNavigate(item.page)}
              type="button"
              aria-label={item.label}
            >
              <span className="nav-icon">{item.icon}</span><span className="nav-text">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="connection-state"><span className="connection-dot" />Base Supabase connectÃ©e</div>
        <div className="sidebar-bottom">Suivi des consignes Â· DonnÃ©es synchronisÃ©es</div>
      </aside>
      <main className="main">
        <header className="topbar">
          <h2 className="page-title">{PAGE_TITLES[page]}</h2>
          <div className="top-actions">
            <div className="today">{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
            <div className="user-chip">
              <div className="avatar">{email.charAt(0).toUpperCase() || "D"}</div>
              <div><div className="user-name">{email}</div><div className="user-role">DÃ©pÃ´t partagÃ©</div></div>
              <button className="btn btn-light signout-btn" onClick={onLogout} type="button">DÃ©connexion</button>
            </div>
          </div>
        </header>
        <div className="content">
          {dataError && (
            <div className="auth-status show error data-error" role="alert">
              <span>{dataError}</span>
              <button className="text-link" onClick={onRetry} type="button">RÃ©essayer</button>
              <button className="text-link" onClick={onDismissError} type="button" aria-label="Fermer">Ã—</button>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
