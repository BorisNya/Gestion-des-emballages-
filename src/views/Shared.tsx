import type { ReactNode } from "react";
import type { PackagingItem, PackagingMovement } from "../models/packaging";
import { formatDate, localDateISO } from "../models/packaging";

const typeClass = {
  "Réception": "in",
  Sortie: "out",
  "Retour client": "return",
  Casse: "damage",
} as const;

const typeIcon = {
  "Réception": "↓",
  Sortie: "↑",
  "Retour client": "↩",
  Casse: "!",
} as const;

export function Panel({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h3 className="panel-title">{title}</h3>
          {subtitle && <div className="panel-subtitle">{subtitle}</div>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyRow({ columns, text }: { columns: number; text: string }) {
  return (
    <tr>
      <td colSpan={columns}>
        <div className="empty-state"><div className="empty-icon">📦</div>{text}</div>
      </td>
    </tr>
  );
}

export function OperationBadge({ type }: { type: PackagingMovement["type"] }) {
  return <span className={`badge ${typeClass[type]}`}>{typeIcon[type]} {type}</span>;
}

export function StockTableRows({ packages }: { packages: PackagingItem[] }) {
  if (!packages.length) {
    return <EmptyRow columns={4} text="Aucun emballage dans la base. Ajoutez vos stocks réels pour commencer." />;
  }
  return packages.slice(0, 5).map((item) => {
    const total = item.available + item.circulating;
    const percent = total
      ? Math.min(100, Math.round(item.available / Math.max(item.threshold * 2, total) * 100))
      : 0;
    const barClass = item.available === 0 ? "empty" : item.available <= item.threshold ? "low" : "";
    return (
      <tr key={item.id}>
        <td><div className="item-name">{item.name}</div><div className="item-sub">{item.unit}</div></td>
        <td className="qty">{item.available.toLocaleString("fr-FR")}</td>
        <td>{item.circulating.toLocaleString("fr-FR")}</td>
        <td className="stock-cell">
          <div className="stock-line">
            <span>{item.available <= item.threshold ? "À réapprovisionner" : "Stock correct"}</span>
            <strong>{percent}%</strong>
          </div>
          <div className="stock-track"><div className={`stock-fill ${barClass}`} style={{ width: `${percent}%` }} /></div>
        </td>
      </tr>
    );
  });
}

export function MovementRows({
  movements,
  packages,
  columns = 6,
}: {
  movements: PackagingMovement[];
  packages: PackagingItem[];
  columns?: number;
}) {
  if (!movements.length) return <EmptyRow columns={columns} text="Aucun mouvement ne correspond à votre recherche." />;
  return movements.map((movement) => {
    const item = packages.find((candidate) => candidate.id === movement.packageId);
    return (
      <tr key={movement.id}>
        <td>{formatDate(movement.date)}</td>
        <td><OperationBadge type={movement.type} /></td>
        <td>
          <div className="item-name">{item?.name ?? "Emballage supprimé"}</div>
          {columns > 5 && <div className="item-sub">{item?.unit ?? ""}</div>}
        </td>
        <td>{movement.partner || "—"}</td>
        <td className="qty">{movement.quantity.toLocaleString("fr-FR")}</td>
        {columns > 5 && <td>{movement.note || "—"}</td>}
      </tr>
    );
  });
}

export function sortMovements(movements: PackagingMovement[]) {
  return [...movements].sort((a, b) =>
    b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
}

export function exportMovementsCsv(
  movements: PackagingMovement[],
  packages: PackagingItem[],
) {
  const rows = [
    ["Date", "Type", "Emballage", "Client / fournisseur", "Quantité", "Note"],
    ...sortMovements(movements).map((movement) => [
      movement.date,
      movement.type,
      packages.find((item) => item.id === movement.packageId)?.name ?? "Emballage supprimé",
      movement.partner,
      movement.quantity,
      movement.note,
    ]),
  ];
  const csv = rows
    .map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(";"))
    .join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `historique-emballages-${localDateISO()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
