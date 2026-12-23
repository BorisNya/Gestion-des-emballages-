import { useCallback, useEffect, useState } from "react";
import { usePackagingController } from "./controllers/usePackagingController";
import {
  fetchCurrentCompanyId,
  fetchCurrentRole,
  fetchMemberships,
} from "./services/packagingService";
import type { PageName } from "./models/packaging";
import { exportMovementsCsv } from "./views/Shared";
import { AppShell } from "./views/AppShell";
import { DashboardView } from "./views/DashboardView";
import { InventoryView } from "./views/InventoryView";
import { LoginView } from "./views/LoginView";
import { MovementDialog } from "./views/MovementDialog";
import { MovementsView } from "./views/MovementsView";
import { PackageDialog } from "./views/PackageDialog";
import { ClosuresView, DebtsView, DepotsView, ValidationView } from "./views/BusinessViews";
import { SuperAdminView } from "./views/SuperAdminView";
import { CreateUserView } from "./views/CreateUserView";
import { PersonnelView } from "./views/PersonnelView";
import { DgDashboardView } from "./views/DgDashboardView";
import { ChefDepotView } from "./views/ChefDepotView";
import { ResponsableEmballageView } from "./views/ResponsableEmballageView";
import { ClientPortailView } from "./views/ClientPortailView";
import { PartenairePortailView } from "./views/PartenairePortailView";

type UserRole = "SUPER_ADMIN" | "SUPER_CTI" | "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE";

export default function App() {
  const controller = usePackagingController();
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [userCompanyId, setUserCompanyId] = useState<string | null>(null);

  const loadRole = useCallback(async () => {
    if (!controller.user) return;
    try {
      const [role, companyId] = await Promise.all([
        fetchCurrentRole(),
        fetchCurrentCompanyId(),
      ]);
      if (role) {
        setUserRole(role);
        setUserCompanyId(companyId);
        return;
      }
      const memberships = await fetchMemberships();
      const me = memberships.find((u) => u.user_id === controller.user?.id);
      setUserRole(me ? me.role : null);
      setUserCompanyId(me ? me.company_id : null);
    } catch {
      setUserRole(null);
      setUserCompanyId(null);
    }
  }, [controller.user]);

  useEffect(() => {
    if (controller.user && userRole && controller.page === "dashboard") {
      const defaultPage: Record<UserRole, PageName> = {
        SUPER_ADMIN: "super-admin",
        SUPER_CTI: "super-admin",
        DG: "dg-dashboard",
        CHEF_DEPOT: "chef-depot",
        RESPONSABLE_DEPOT: "chef-depot",
        GESTIONNAIRE: "chef-depot",
        RESPONSABLE_EMBALLAGE: "responsable-emballage",
        CLIENT: "client-portail",
        PARTENAIRE: "partenaire-portail",
      };
      void controller.setPage(defaultPage[userRole]);
    }
  }, [controller.user, userRole, controller.page]);

  useEffect(() => {
    void loadRole();
  }, [loadRole]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        controller.setMovementOpen(false);
        controller.setPackageOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [controller.setMovementOpen, controller.setPackageOpen]);

  if (controller.authLoading) {
    return (
      <section className="auth-screen" role="status" aria-label="Authentification en cours">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="brand-mark">E</div>
            <div><div className="brand-name auth-brand-name">Emballages</div><div className="brand-caption">Gestion de dépôt</div></div>
          </div>
          <div className="eyebrow">Accès sécurisé</div>
          <h1>Connexion au dépôt</h1>
          <p className="subtitle">Vérification de votre session…</p>
          <div className="skeleton" style={{ height: "10px", marginTop: "20px", width: "70%" }} />
          <div className="skeleton" style={{ height: "10px", marginTop: "12px", width: "55%" }} />
          <div className="skeleton" style={{ height: "40px", marginTop: "16px", width: "100%", borderRadius: "8px" }} />
          <div className="skeleton" style={{ height: "40px", marginTop: "12px", width: "100%", borderRadius: "8px" }} />
        </div>
      </section>
    );
  }

  if (!controller.user) {
    return (
      <LoginView
        configured={controller.configured}
        error={controller.authError}
        loading={controller.authLoading}
        onLogin={controller.login}
      />
    );
  }

  return (
    <>
      <AppShell
        page={controller.page}
        email={controller.user.email ?? "Gestionnaire"}
        dataError={controller.dataError}
        onNavigate={controller.setPage}
        onLogout={() => void controller.logout()}
        onDismissError={controller.clearDataError}
        onRetry={() => void controller.refresh()}
        userRole={userRole ?? undefined}
      >
        {controller.page === "dashboard" && (
          <DashboardView
            data={controller.data}
            onNavigate={controller.setPage}
            onNewMovement={() => controller.setMovementOpen(true)}
          />
        )}
        {controller.page === "stock" && (
          <InventoryView
            packages={controller.data.packages}
            query={controller.stockSearch}
            onQueryChange={controller.setStockSearch}
            onAddPackage={() => controller.setPackageOpen(true)}
            onNewMovement={() => controller.setMovementOpen(true)}
          />
        )}
        {controller.page === "movements" && (
          <MovementsView
            data={controller.data}
            history={false}
            query={controller.movementSearch}
            filter={controller.movementFilter}
            onQueryChange={controller.setMovementSearch}
            onFilterChange={controller.setMovementFilter}
            onNewMovement={() => controller.setMovementOpen(true)}
          />
        )}
        {controller.page === "depots" && <DepotsView />}
        {controller.page === "validation" && <ValidationView />}
        {controller.page === "debts" && <DebtsView />}
        {controller.page === "closures" && <ClosuresView />}
        {controller.page === "history" && (
          <MovementsView
            data={controller.data}
            history
            query={controller.historySearch}
            filter={controller.historyFilter}
            onQueryChange={controller.setHistorySearch}
            onFilterChange={controller.setHistoryFilter}
            onExport={() => exportMovementsCsv(controller.data.movements, controller.data.packages)}
          />
        )}
        {controller.page === "super-admin" && <SuperAdminView />}
        {controller.page === "create-user" && <CreateUserView />}
        {controller.page === "personnel" && <PersonnelView companyId={userCompanyId ?? ""} userRole={userRole ?? "SUPER_ADMIN"} />}
        {controller.page === "dg-dashboard" && <DgDashboardView companyId={userCompanyId ?? ""} />}
        {controller.page === "chef-depot" && <ChefDepotView companyId={userCompanyId ?? ""} />}
        {controller.page === "responsable-emballage" && <ResponsableEmballageView companyId={userCompanyId ?? ""} />}
        {controller.page === "client-portail" && <ClientPortailView companyId={userCompanyId ?? ""} />}
        {controller.page === "partenaire-portail" && <PartenairePortailView companyId={userCompanyId ?? ""} />}
        {controller.loading && <div className="loading-inline" role="status">Actualisation des données…</div>}
      </AppShell>
      {controller.movementOpen && (
        <MovementDialog
          packages={controller.data.packages}
          error={controller.movementError}
          saving={controller.saving}
          onClose={() => controller.setMovementOpen(false)}
          onSubmit={controller.recordMovement}
        />
      )}
      {controller.packageOpen && (
        <PackageDialog
          error={controller.packageError}
          saving={controller.saving}
          onClose={() => controller.setPackageOpen(false)}
          onSubmit={controller.addPackage}
        />
      )}
    </>
  );
}
