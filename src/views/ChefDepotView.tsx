import { Panel } from "./Shared";
export function ChefDepotView({
  companyId,
}: {
  companyId: string;
}) {
  void companyId;
  return (
    <section>
      <div className="welcome">
        <div>
          <div className="eyebrow">Chef de Dépôt</div>
          <h1>Gestion des dépôts</h1>
          <p className="subtitle">Supervision des entrées/sorties, des stocks par dépôt et des affectations de consignes.</p>
        </div>
      </div>
      <div className="stats">
        <article className="stat-card"><div className="stat-head"><span>Dépôts suivis</span><span className="stat-icon">📍</span></div><div className="stat-number">—</div><div className="stat-foot">Dépôts de votre société</div></article>
        <article className="stat-card"><div className="stat-head"><span>Mouvements en attente</span><span className="stat-icon">⏳</span></div><div className="stat-number">0</div><div className="stat-foot">À valider ou cloturer</div></article>
      </div>
      <Panel title="Dépôts de la société" subtitle="Liste et état des dépôts rattachés">
        <div className="table-wrap"><table>
          <thead><tr><th>Dépôt</th><th>Type</th><th>Statut</th><th>Responsable</th><th>Action</th></tr></thead>
          <tbody><tr><td colSpan={5}><div className="empty-state">Aucun dépôt configuré pour cette société.</div></td></tr></tbody>
        </table></div>
      </Panel>
      <Panel title="Mouvements par dépôt" subtitle="Entrées, sorties et retours enregistrés">
        <div className="toolbar" style={{ marginBottom: 12 }}>
          <input className="search" type="search" placeholder="Rechercher un mouvement…" />
        </div>
        <div className="table-wrap"><table>
          <thead><tr><th>Date</th><th>Dépôt</th><th>Opération</th><th>Emballage</th><th>Quantité</th><th>Statut</th></tr></thead>
          <tbody><tr><td colSpan={6}><div className="empty-state">Aucun mouvement à afficher.</div></td></tr></tbody>
        </table></div>
      </Panel>
    </section>
  );
}
