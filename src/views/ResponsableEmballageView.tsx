import { Panel } from "./Shared";
export function ResponsableEmballageView({
  companyId,
}: {
  companyId: string;
}) {
  void companyId;
  return (
    <section>
      <div className="welcome">
        <div>
          <div className="eyebrow">Responsable des Emballages</div>
          <h1>Gestion des emballages</h1>
          <p className="subtitle">Suivi des références, seuils d'alerte, disponibilité et circulation des consignes.</p>
        </div>
      </div>
      <div className="stats">
        <article className="stat-card"><div className="stat-head"><span>Références suivies</span><span className="stat-icon">📦</span></div><div className="stat-number">0</div><div className="stat-foot">Types d'emballages</div></article>
        <article className="stat-card"><div className="stat-head"><span>Sous seuil d'alerte</span><span className="stat-icon">⚠</span></div><div className="stat-number">0</div><div className="stat-foot">À réapprovisionner</div></article>
      </div>
      <Panel title="Références d'emballages" subtitle="Stock disponible et en circulation par type">
        <div className="table-wrap"><table>
          <thead><tr><th>Emballage</th><th>Unité</th><th>Disponible</th><th>En circulation</th><th>Seuil</th><th>État</th></tr></thead>
          <tbody><tr><td colSpan={6}><div className="empty-state">Aucun emballage enregistré.</div></td></tr></tbody>
        </table></div>
      </Panel>
      <Panel title="Alertes de stock" subtitle="Références dont le disponible est inférieur au seuil">
        <div className="empty-state" style={{ padding: 30, textAlign: "center" }}><div className="empty-icon">✓</div>Aucune alerte de stock.</div>
      </Panel>
    </section>
  );
}
