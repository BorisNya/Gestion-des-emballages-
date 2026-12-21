import { useState, type FormEvent } from "react";
import type { NewPackagingItem } from "../models/packaging";

const units = ["unité(s)", "caisse(s)", "casier(s)", "fût(s)", "bouteille(s)"];

export function PackageDialog({
  error,
  saving,
  onClose,
  onSubmit,
}: {
  error: string;
  saving: boolean;
  onClose: () => void;
  onSubmit: (item: NewPackagingItem) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("unité(s)");
  const [threshold, setThreshold] = useState("20");
  const [available, setAvailable] = useState("0");
  const [circulating, setCirculating] = useState("0");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const item = {
      name: name.trim(),
      unit,
      threshold: Number(threshold),
      available: Number(available),
      circulating: Number(circulating),
    };
    await onSubmit(item);
  }

  return (
    <div className="modal-backdrop open" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="packageModalTitle">
        <div className="modal-head">
          <div><h2 className="modal-title" id="packageModalTitle">Ajouter un emballage</h2><div className="modal-desc">Créez un type d'emballage à suivre dans le dépôt.</div></div>
          <button className="close-btn" type="button" onClick={onClose} aria-label="Fermer">×</button>
        </div>
        <form className="form" onSubmit={submit}>
          <div className="field"><label htmlFor="packageName">Nom de l'emballage</label><input id="packageName" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex. Caisse de 12 bouteilles" required /></div>
          <div className="form-row">
            <div className="field"><label htmlFor="packageUnit">Unité de suivi</label><select id="packageUnit" value={unit} onChange={(event) => setUnit(event.target.value)}>{units.map((value) => <option key={value}>{value}</option>)}</select></div>
            <div className="field"><label htmlFor="packageThreshold">Seuil d'alerte</label><input id="packageThreshold" type="number" min="0" step="1" value={threshold} onChange={(event) => setThreshold(event.target.value)} required /></div>
          </div>
          <div className="form-row">
            <div className="field"><label htmlFor="packageInitial">Stock disponible</label><input id="packageInitial" type="number" min="0" step="1" value={available} onChange={(event) => setAvailable(event.target.value)} required /></div>
            <div className="field"><label htmlFor="packageCirculating">Chez les clients</label><input id="packageCirculating" type="number" min="0" step="1" value={circulating} onChange={(event) => setCirculating(event.target.value)} required /></div>
          </div>
          {error && <div className="form-error show" role="alert">{error}</div>}
          <div className="form-actions"><button className="btn btn-light" type="button" onClick={onClose}>Annuler</button><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? "Ajout…" : "Ajouter l'emballage"}</button></div>
        </form>
      </section>
    </div>
  );
}
