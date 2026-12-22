import { Panel, StockTableRows } from "./Shared";

export function DgDashboardView({
  companyId,
}: {
  companyId: string;
}) {
  return (
    <section>
      <div className="welcome">
        <div>
          <div className="eyebrow">Direction Générale</div>
          <h1>Tableau de bord DG</h1>
          <p className="subtitle">Pilotage global de votre société : stocks, mouvements, validations et clôtures.</p>
        </div>
      </div>
      <div className="stats">
        <article className="stat-card"><div className="stat-head"><span>Société gérée</span><span className="stat-icon">🏢</span></div><div className="stat-number">1</div><div className="stat-foot">{companyId.slice(0, 8).toUpperCase()}</div></article>
        <article className="stat-card"><div className="stat-head"><span>Accès complet</span><span className="stat-icon">🔓</span></div><div className="stat-number">Tous</div><div className="stat-foot">Modules débloqués</div></article>
      </div>
      <div className="dashboard-grid">
        <Panel title="État du stock" subtitle="Disponibilité par type d'emballage" action={<button className="text-link" onClick={() => {}} type="button">Gérer le stock →</button>}>
          <div className="table-wrap"><table><thead><tr><th>Emballage</th><th>Disponible</th><th>En circulation</th><th>Niveau</th></tr></thead><tbody><StockTableRows packages={[]} /></tbody></table></div>
        </Panel>
        <Panel title="Activité récente" subtitle="Derniers mouvements enregistrés" action={<button className="text-link" onClick={() => {}} type="button">Historique →</button>}>
          <div className="activity-list"><div className="empty-state"><div className="empty-icon">📦</div>Aucun mouvement enregistré.</div></div>
        </Panel>
      </div>
      <Panel title="Actions rapides" subtitle="Raccourcis vers les modules de direction">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, padding: "0 22px 22px" }}>
          <button className="btn btn-primary" type="button" disabled>＋ Nouveau mouvement</button>
          <button className="btn btn-light" type="button" disabled>Valider les opérations</button>
          <button className="btn btn-light" type="button" disabled>Gérer le personnel</button>
          <button className="btn btn-light" type="button" disabled>Clôture journalière</button>
        </div>
      </Panel>
    </section>
  );
}
