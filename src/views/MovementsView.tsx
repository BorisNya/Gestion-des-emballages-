import type { ChangeEvent } from "react";
import type { MovementType, PackagingData } from "../models/packaging";
import { MOVEMENT_TYPES } from "../models/packaging";
import { MovementRows } from "./Shared";

interface MovementsViewProps {
  data: PackagingData;
  history: boolean;
  query: string;
  filter: MovementType | "";
  onQueryChange: (query: string) => void;
  onFilterChange: (filter: MovementType | "") => void;
  onNewMovement?: () => void;
  onExport?: () => void;
}

export function MovementsView({
  data,
  history,
  query,
  filter,
  onQueryChange,
  onFilterChange,
  onNewMovement,
  onExport,
}: MovementsViewProps) {
  const normalized = query.trim().toLocaleLowerCase("fr");
  const movements = [...data.movements]
    .filter((movement) => {
      const item = data.packages.find((candidate) => candidate.id === movement.packageId);
      const searchable = `${movement.type} ${movement.partner} ${movement.note} ${item?.name ?? ""}`.toLocaleLowerCase("fr");
      return (!filter || movement.type === filter) && searchable.includes(normalized);
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  return (
    <section>
      <div className="welcome">
        <div><div className="eyebrow">{history ? "Journal de suivi" : "Opérations"}</div>
          <h1>{history ? "Historique" : "Mouvements de stock"}</h1>
          <p className="subtitle">{history ? "Retrouvez toutes les opérations de votre dépôt." : "Enregistrez une entrée, une sortie, un retour ou une casse."}</p>
        </div>
        {history
          ? <button className="btn btn-light" onClick={onExport} type="button">↓ Exporter en CSV</button>
          : <button className="btn btn-primary" onClick={onNewMovement} type="button">＋ Enregistrer un mouvement</button>}
      </div>
      <div className="toolbar">
        <div className="toolbar-left"><input className="search" type="search" value={query} onChange={(event: ChangeEvent<HTMLInputElement>) => onQueryChange(event.target.value)} placeholder={history ? "Rechercher dans l'historique…" : "Rechercher un mouvement…"} /></div>
        <div className="toolbar-right">
          <select className="filter-select" value={filter} onChange={(event: ChangeEvent<HTMLSelectElement>) => onFilterChange(event.target.value as MovementType | "")} aria-label="Filtrer par type">
            <option value="">Tous les types</option>
            {MOVEMENT_TYPES.map((type) => <option key={type} value={type}>{type === "Réception" ? "Réceptions" : type === "Sortie" ? "Sorties" : type === "Retour client" ? "Retours" : "Casses"}</option>)}
          </select>
        </div>
      </div>
      <section className="panel"><div className="table-wrap"><table>
        <thead><tr><th>Date</th><th>Opération</th><th>Emballage</th><th>Client / fournisseur</th><th>Quantité</th><th>Note</th></tr></thead>
        <tbody><MovementRows movements={movements} packages={data.packages} /></tbody>
      </table></div></section>
    </section>
  );
}
