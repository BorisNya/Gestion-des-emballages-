import { useEffect, useState, type FormEvent } from "react";
import type { DamageSource, MovementType, NewPackagingMovement, PackagingItem } from "../models/packaging";
import { MOVEMENT_TYPES, localDateISO } from "../models/packaging";

export function MovementDialog({
  packages,
  error,
  saving,
  onClose,
  onSubmit,
}: {
  packages: PackagingItem[];
  error: string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (movement: NewPackagingMovement) => Promise<boolean>;
}) {
  const [type, setType] = useState<MovementType>("Réception");
  const [packageId, setPackageId] = useState(packages[0]?.id ?? "");
  const [quantity, setQuantity] = useState("");
  const [date, setDate] = useState(localDateISO());
  const [partner, setPartner] = useState("");
  const [damageSource, setDamageSource] = useState<DamageSource>("available");
  const [note, setNote] = useState("");

  useEffect(() => {
    setPackageId((current) =>
      packages.some((item) => item.id === current) ? current : packages[0]?.id ?? "",
    );
  }, [packages]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const movement: NewPackagingMovement = {
      type,
      packageId,
      quantity: Number(quantity),
      date,
      partner: partner.trim(),
      note: note.trim(),
      ...(type === "Casse" ? { damageSource } : {}),
    };
    await onSubmit(movement);
  }

  const description = type === "Réception"
    ? "Ajoutez les emballages reçus au stock du dépôt."
    : type === "Sortie"
      ? "Les emballages sortis seront ajoutés aux consignes chez les clients."
      : type === "Retour client"
        ? "Enregistrez les consignes rapportées au dépôt."
        : "Retirez les emballages cassés ou perdus du suivi.";
  const partnerLabel = type === "Réception" ? "Fournisseur" : type === "Casse" ? "Client / lieu concerné" : "Client";

  return (
    <div className="modal-backdrop open" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="movementModalTitle">
        <div className="modal-head">
          <div><h2 className="modal-title" id="movementModalTitle">Enregistrer un mouvement</h2><div className="modal-desc">{description}</div></div>
          <button className="close-btn" type="button" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        <form className="form" onSubmit={submit}>
          <div className="field"><label htmlFor="movementType">Type d'opération</label>
            <select id="movementType" value={type} onChange={(event) => setType(event.target.value as MovementType)}>
              {MOVEMENT_TYPES.map((movementType) => <option key={movementType} value={movementType}>{movementType === "Réception" ? "Réception fournisseur" : movementType === "Sortie" ? "Sortie vers un client" : movementType === "Retour client" ? movementType : "Casse / perte"}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="movementPackage">Emballage</label>
            <select id="movementPackage" value={packageId} onChange={(event) => setPackageId(event.target.value)} required disabled={!packages.length}>
              {packages.map((item) => <option key={item.id} value={item.id}>{item.name} — disponible : {item.available}</option>)}
              {!packages.length && <option value="">Ajoutez d’abord un emballage</option>}
            </select>
          </div>
          <div className="form-row">
            <div className="field"><label htmlFor="movementQuantity">Quantité</label><input id="movementQuantity" type="number" min="1" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder="Ex. 24" required /></div>
            <div className="field"><label htmlFor="movementDate">Date</label><input id="movementDate" type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></div>
          </div>
          <div className="field"><label htmlFor="movementPartner">{partnerLabel}</label><input id="movementPartner" maxLength={80} value={partner} onChange={(event) => setPartner(event.target.value)} placeholder={`Nom ${type === "Réception" ? "du fournisseur" : "du client"}`} /></div>
          {type === "Casse" && (
            <div className="field"><label htmlFor="damageSource">La casse concerne</label>
              <select id="damageSource" value={damageSource} onChange={(event) => setDamageSource(event.target.value as DamageSource)}>
                <option value="available">Le stock du dépôt</option><option value="circulating">Les emballages chez un client</option>
              </select>
            </div>
          )}
          <div className="field"><label htmlFor="movementNote">Note <span className="optional">(facultatif)</span></label><textarea id="movementNote" maxLength={240} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Bon de livraison, référence, remarque…" /></div>
          {error && <div className="form-error show" role="alert">{error}</div>}
          <div className="form-actions"><button className="btn btn-light" type="button" onClick={onClose}>Annuler</button><button className="btn btn-primary" type="submit" disabled={saving || !packages.length}>{saving ? "Enregistrement…" : "Enregistrer"}</button></div>
        </form>
      </section>
    </div>
  );
}
