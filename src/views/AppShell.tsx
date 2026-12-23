import type { ReactNode } from "react";
import type { PageName } from "../models/packaging";
import { PAGE_TITLES } from "../models/packaging";

const roleNavigation: Record<string, { page: PageName; icon: string; label: string }[]> = {
  SUPER_ADMIN: [
    { page: "super-admin", icon: "👑", label: "Super Administrateur" },
    { page: "create-user", icon: "➕", label: "Créer un utilisateur" },
    { page: "personnel", icon: "👥", label: "Personnel" },
  ],
  SUPER_CTI: [
    { page: "super-admin", icon: "👑", label: "Super Administrateur" },
    { page: "create-user", icon: "➕", label: "Créer un utilisateur" },
  ],
  DG: [
    { page: "dg-dashboard", icon: "▦", label: "Tableau de bord DG" },
    { page: "stock", icon: "▤", label: "Mes emballages" },
    { page: "movements", icon: "⇄", label: "Mouvements" },
    { page: "history", icon: "◷", label: "Historique" },
    { page: "depots", icon: "⌂", label: "Dépôts" },
    { page: "validation", icon: "✓", label: "Validations" },
    { page: "debts", icon: "♧", label: "Dettes" },
    { page: "closures", icon: "●", label: "Clôtures" },
    { page: "personnel", icon: "👥", label: "Personnel" },
  ],
  CHEF_DEPOT: [
    { page: "chef-depot", icon: "⌂", label: "Chef de Dépôt" },
    { page: "stock", icon: "▤", label: "Mes emballages" },
    { page: "movements", icon: "⇄", label: "Mouvements" },
    { page: "history", icon: "◷", label: "Historique" },
    { page: "depots", icon: "⌂", label: "Dépôts" },
  ],
  RESPONSABLE_DEPOT: [
    { page: "chef-depot", icon: "⌂", label: "Chef de Dépôt" },
    { page: "stock", icon: "▤", label: "Mes emballages" },
    { page: "movements", icon: "⇄", label: "Mouvements" },
    { page: "history", icon: "◷", label: "Historique" },
    { page: "depots", icon: "⌂", label: "Dépôts" },
  ],
  GESTIONNAIRE: [
    { page: "chef-depot", icon: "⌂", label: "Chef de Dépôt" },
    { page: "stock", icon: "▤", label: "Mes emballages" },
    { page: "movements", icon: "⇄", label: "Mouvements" },
    { page: "history", icon: "◷", label: "Historique" },
    { page: "depots", icon: "⌂", label: "Dépôts" },
  ],
  RESPONSABLE_EMBALLAGE: [
    { page: "responsable-emballage", icon: "📦", label: "Responsable Emballages" },
    { page: "stock", icon: "▤", label: "Mes emballages" },
    { page: "movements", icon: "⇄", label: "Mouvements" },
  ],
  CLIENT: [
    { page: "client-portail", icon: "👤", label: "Portail Client" },
  ],
  PARTENAIRE: [
    { page: "partenaire-portail", icon: "🤝", label: "Portail Partenaire" },
  ],
};

export function AppShell({
  page,
  email,
  dataError,
  children,
  onNavigate,
  onLogout,
  onDismissError,
  onRetry,
  userRole,
}: {
  page: PageName;
  email: string;
  dataError: string;
  children: ReactNode;
  onNavigate: (page: PageName) => void;
  onLogout: () => void;
  onDismissError: () => void;
  onRetry: () => void;
  userRole?: string | null;
}) {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">E</div>
          <div><div className="brand-name">Emballages</div><div className="brand-caption">Gestion de dépôt</div></div>
        </div>
        <div className="nav-label">Espace de travail</div>
        <nav className="nav" aria-label="Navigation principale">
          {roleNavigation[userRole ?? ""]?.map((item) => (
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
        <div className="connection-state"><span className="connection-dot" />Base Supabase connectée</div>
        <div className="sidebar-bottom">Suivi des consignes · Données synchronisées</div>
      </aside>
      <main className="main">
        <header className="topbar">
          <h2 className="page-title">{PAGE_TITLES[page]}</h2>
          <div className="top-actions">
            <div className="today">{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
            <div className="user-chip">
              <div className="avatar">{email.charAt(0).toUpperCase() || "D"}</div>
              <div><div className="user-name">{email}</div><div className="user-role">{userRole ? userRole.replace(/_/g, " ") : "Dépôt partagé"}</div></div>
              <button className="btn btn-light signout-btn" onClick={onLogout} type="button">Déconnexion</button>
            </div>
          </div>
        </header>
        <div className="content">
          {dataError && (
            <div className="auth-status show error data-error" role="alert">
              <span>{dataError}</span>
              <button className="text-link" onClick={onRetry} type="button">Réessayer</button>
              <button className="text-link" onClick={onDismissError} type="button" aria-label="Fermer">×</button>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
