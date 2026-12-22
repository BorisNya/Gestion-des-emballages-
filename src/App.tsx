import { useEffect } from "react";
import { usePackagingController } from "./controllers/usePackagingController";
import { exportMovementsCsv } from "./views/Shared";
import { AppShell } from "./views/AppShell";
import { DashboardView } from "./views/DashboardView";
import { InventoryView } from "./views/InventoryView";
import { LoginView } from "./views/LoginView";
import { MovementDialog } from "./views/MovementDialog";
import { MovementsView } from "./views/MovementsView";
import { PackageDialog } from "./views/PackageDialog";
import { ClosuresView, DebtsView, DepotsView, ValidationView } from "./views/BusinessViews";

export default function App() {
  const controller = usePackagingController();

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
    return <div className="loading-screen" role="status">Connexion Ã  Supabaseâ€¦</div>;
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
        {controller.loading && <div className="loading-inline" role="status">Actualisation des donnÃ©esâ€¦</div>}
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
