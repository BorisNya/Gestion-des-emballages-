import { Panel } from "./Shared";
export function PartenairePortailView({
  companyId,
}: {
  companyId: string;
}) {
  void companyId;
  return (
    <section>
      <div className="welcome">
        <div>
          <div className="eyebrow">Portail Partenaire</div>
          <h1>Espace Partenaire</h1>
          <p className="subtitle">Suivez vos échanges d'emballages et vos régularisations avec la société.</p>
        </div>
      </div>
      <div className="stats">
        <article className="stat-card"><div className="stat-head"><span>Échanges en cours</span><span className="stat-icon">🤝</span></div><div className="stat-number">0</div><div className="stat-foot">Opérations actives</div></article>
        <article className="stat-card"><div className="stat-head"><span>Régularisations dues</span><span className="stat-icon">💶</span></div><div className="stat-number">0</div><div className="stat-foot">Montant à solder</div></article>
      </div>
      <Panel title="Mes opérations" subtitle="Mouvements d'emballages avec la société partenaire">
        <div className="table-wrap"><table>
          <thead><tr><th>Date</th><th>Type d'opération</th><th>Emballage</th><th>Quantité</th><th>Statut</th></tr></thead>
          <tbody><tr><td colSpan={5}><div className="empty-state">Aucune opération enregistrée.</div></td></tr></tbody>
        </table></div>
      </Panel>
      <Panel title="Régularisations" subtitle="Soldes et apurement de vos comptes">
        <div className="empty-state" style={{ padding: 30, textAlign: "center" }}><div className="empty-icon">✓</div>Aucune régularisation en cours.</div>
      </Panel>
    </section>
  );
}
