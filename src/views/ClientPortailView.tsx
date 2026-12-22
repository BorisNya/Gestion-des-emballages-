import { Panel } from "./Shared";
export function ClientPortailView({
  companyId,
}: {
  companyId: string;
}) {
  void companyId;
  return (
    <section>
      <div className="welcome">
        <div>
          <div className="eyebrow">Portail Client</div>
          <h1>Mon compte client</h1>
          <p className="subtitle">Consultez vos consignes en dépôt, vos retours et vos soldes.</p>
        </div>
      </div>
      <div className="stats">
        <article className="stat-card"><div className="stat-head"><span>Emballages chez moi</span><span className="stat-icon">📦</span></div><div className="stat-number">0</div><div className="stat-foot">Consignes en votre possession</div></article>
        <article className="stat-card"><div className="stat-head"><span>Retours en attente</span><span className="stat-icon">↩</span></div><div className="stat-number">0</div><div className="stat-foot">À rapporter au dépôt</div></article>
        <article className="stat-card"><div className="stat-head"><span>Solde à régulariser</span><span className="stat-icon">💶</span></div><div className="stat-number">0</div><div className="stat-foot">Quantités dues</div></article>
      </div>
      <Panel title="Mes consignes" subtitle="Détail des emballages que vous détenez">
        <div className="table-wrap"><table>
          <thead><tr><th>Emballage</th><th>Quantité</th><th>Date de dépôt</th><th>État</th></tr></thead>
          <tbody><tr><td colSpan={4}><div className="empty-state">Aucune consigne enregistrée.</div></td></tr></tbody>
        </table></div>
      </Panel>
      <Panel title="Historique de mes retours" subtitle="Vos derniers dépôts de consignes">
        <div className="table-wrap"><table>
          <thead><tr><th>Date</th><th>Emballage</th><th>Quantité</th><th>Dépôt destinataire</th><th>Statut</th></tr></thead>
          <tbody><tr><td colSpan={5}><div className="empty-state">Aucun retour enregistré.</div></td></tr></tbody>
        </table></div>
      </Panel>
    </section>
  );
}
