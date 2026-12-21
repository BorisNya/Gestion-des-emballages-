import type { PackagingData } from "../models/packaging";
import { formatDate, localDateISO } from "../models/packaging";
import { Panel, EmptyRow, MovementRows, sortMovements, StockTableRows } from "./Shared";

export function DashboardView({
  data,
  onNavigate,
  onNewMovement,
}: {
  data: PackagingData;
  onNavigate: (page: "stock" | "history") => void;
  onNewMovement: () => void;
}) {
  const available = data.packages.reduce((sum, item) => sum + item.available, 0);
  const circulating = data.packages.reduce((sum, item) => sum + item.circulating, 0);
  const lowStock = data.packages.filter((item) => item.available <= item.threshold);
  const movementsToday = data.movements.filter((item) => item.date === localDateISO()).length;
  const recent = sortMovements(data.movements).slice(0, 4);

  return (
    <section>
      <div className="welcome">
        <div><div className="eyebrow">Tableau de bord</div><h1>Bonjour, gestionnaire 👋</h1><p className="subtitle">Voici la situation de vos emballages aujourd'hui.</p></div>
        <button className="btn btn-primary" onClick={onNewMovement} type="button">＋ Enregistrer un mouvement</button>
      </div>
      <div className="stats">
        <article className="stat-card"><div className="stat-head"><span>Emballages disponibles</span><span className="stat-icon">▤</span></div><div className="stat-number">{available.toLocaleString("fr-FR")}</div><div className="stat-foot">Unités actuellement au dépôt</div></article>
        <article className="stat-card"><div className="stat-head"><span>Chez les clients</span><span className="stat-icon orange">⇄</span></div><div className="stat-number">{circulating.toLocaleString("fr-FR")}</div><div className="stat-foot">Unités en circulation</div></article>
        <article className="stat-card"><div className="stat-head"><span>Types d'emballages</span><span className="stat-icon green">◈</span></div><div className="stat-number">{data.packages.length}</div><div className="stat-foot">Références suivies</div></article>
        <article className="stat-card"><div className="stat-head"><span>Mouvements aujourd'hui</span><span className="stat-icon red">↗</span></div><div className="stat-number">{movementsToday}</div><div className="stat-foot">{lowStock.length ? `${lowStock.length} référence(s) sous le seuil` : "Aucune alerte de stock"}</div></article>
      </div>
      {lowStock.length > 0 && (
        <section className="panel low-stock-panel">
          <div className="low-stock-content"><span className="warning">⚠</span><span><strong>Stock à surveiller :</strong> {lowStock.map((item) => item.name).join(", ")} au seuil d'alerte ou en dessous.</span><button className="text-link" onClick={() => onNavigate("stock")} type="button">Consulter →</button></div>
        </section>
      )}
      <div className="dashboard-grid">
        <Panel title="État du stock" subtitle="Disponibilité par type d'emballage" action={<button className="text-link" onClick={() => onNavigate("stock")} type="button">Tout voir →</button>}>
          <div className="table-wrap"><table><thead><tr><th>Emballage</th><th>Disponible</th><th>En circulation</th><th>Niveau de stock</th></tr></thead><tbody><StockTableRows packages={data.packages} /></tbody></table></div>
        </Panel>
        <Panel title="Activité récente" subtitle="Les derniers mouvements enregistrés" action={<button className="text-link" onClick={() => onNavigate("history")} type="button">Historique →</button>}>
          <div className="activity-list">
            {recent.length ? recent.map((movement) => {
              const item = data.packages.find((candidate) => candidate.id === movement.packageId);
              return (
                <div className="activity" key={movement.id}>
                  <div className={`activity-dot badge ${movement.type === "Réception" ? "in" : movement.type === "Sortie" ? "out" : movement.type === "Retour client" ? "return" : "damage"}`}>
                    {movement.type === "Réception" ? "↓" : movement.type === "Sortie" ? "↑" : movement.type === "Retour client" ? "↩" : "!"}
                  </div>
                  <div className="activity-text"><div className="activity-main"><strong>{movement.type}</strong> · {item?.name ?? "Emballage supprimé"}</div><div className="activity-meta">{movement.partner || "Sans tiers"} · {formatDate(movement.date)}</div></div>
                  <div className="activity-qty">{movement.quantity}</div>
                </div>
              );
            }) : <div className="empty-state">Aucun mouvement enregistré.</div>}
          </div>
        </Panel>
      </div>
      <Panel title="Derniers mouvements" subtitle="Résumé des opérations récentes" action={<button className="text-link" onClick={() => onNavigate("history")} type="button">Voir l'historique →</button>}>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>Opération</th><th>Emballage</th><th>Client / fournisseur</th><th>Quantité</th></tr></thead><tbody>
          {recent.length
            ? <MovementRows movements={recent} packages={data.packages} columns={5} />
            : <EmptyRow columns={5} text="Aucun mouvement à afficher." />}
        </tbody></table></div>
      </Panel>
    </section>
  );
}
