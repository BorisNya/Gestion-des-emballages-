import type { ChangeEvent } from "react";
import type { PackagingItem } from "../models/packaging";

export function InventoryView({
  packages,
  query,
  onQueryChange,
  onAddPackage,
  onNewMovement,
}: {
  packages: PackagingItem[];
  query: string;
  onQueryChange: (query: string) => void;
  onAddPackage: () => void;
  onNewMovement: () => void;
}) {
  const normalized = query.trim().toLocaleLowerCase("fr");
  const filtered = packages.filter((item) => `${item.name} ${item.unit}`.toLocaleLowerCase("fr").includes(normalized));
  return (
    <section>
      <div className="welcome">
        <div><div className="eyebrow">Inventaire</div><h1>Mes emballages</h1><p className="subtitle">Consultez et gérez les consignes de votre dépôt.</p></div>
        <button className="btn btn-primary" onClick={onAddPackage} type="button">＋ Nouvel emballage</button>
      </div>
      <div className="toolbar">
        <div className="toolbar-left"><input className="search" type="search" value={query} onChange={(event: ChangeEvent<HTMLInputElement>) => onQueryChange(event.target.value)} placeholder="Rechercher un emballage…" /></div>
        <div className="toolbar-right"><button className="btn btn-light" onClick={onNewMovement} type="button">⇄ Nouveau mouvement</button></div>
      </div>
      <section className="panel"><div className="table-wrap"><table>
        <thead><tr><th>Emballage</th><th>Unité</th><th>Disponible au dépôt</th><th>Chez les clients</th><th>Total suivi</th><th>Seuil d'alerte</th><th>État</th></tr></thead>
        <tbody>
          {filtered.length ? filtered.map((item) => {
            const low = item.available <= item.threshold;
            return (
              <tr key={item.id}>
                <td><div className="item-name">{item.name}</div><div className="item-sub">Réf. {item.id.slice(0, 8).toUpperCase()}</div></td>
                <td>{item.unit}</td><td className="qty">{item.available.toLocaleString("fr-FR")}</td>
                <td>{item.circulating.toLocaleString("fr-FR")}</td><td>{(item.available + item.circulating).toLocaleString("fr-FR")}</td>
                <td>{item.threshold.toLocaleString("fr-FR")}</td>
                <td>{low ? <span className="badge return">⚠ Stock bas</span> : <span className="badge in">✓ Correct</span>}</td>
              </tr>
            );
          }) : <tr><td colSpan={7}><div className="empty-state"><div className="empty-icon">📦</div>{normalized ? "Aucun emballage ne correspond à la recherche." : "Aucun emballage. Ajoutez votre première référence."}</div></td></tr>}
        </tbody>
      </table></div></section>
    </section>
  );
}
