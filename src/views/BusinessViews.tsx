import { useEffect, useState, type FormEvent } from "react";
import { closeBusinessDay, createDepot, fetchDebtAccounts, fetchDepots, fetchPendingMovements, settleDebt, validateMovement } from "../services/packagingService";
import type { DebtAccountRow, DepotRow, PendingMovementRow } from "../services/packagingService";

export function DepotsView() {
  const [depots,setDepots]=useState<DepotRow[]>([]); const [name,setName]=useState(""); const [type,setType]=useState<"DEPOT_PRINCIPAL"|"DEPOT_SECONDaire"|"BRASSERIE"|"CLIENT"|"PARTENAIRE">("DEPOT_SECONDaire"); const [error,setError]=useState("");
  const load=async()=>{try{setDepots(await fetchDepots())}catch(e){setError(e instanceof Error?e.message:String(e))}};
  useEffect(()=>{void load()},[]);
  async function submit(event:FormEvent){event.preventDefault();try{await createDepot(name.trim(),type);setName("");await load()}catch(e){setError(e instanceof Error?e.message:String(e))}};
  return <section><div className="welcome"><div><div className="eyebrow">Organisation</div><h1>Dépôts et comptes</h1><p className="subtitle">Gérez les points de stock de votre société.</p></div></div><form className="form panel" onSubmit={submit}><div className="form-row"><div className="field"><label>Nom du dépôt</label><input value={name} onChange={e=>setName(e.target.value)} required /></div><div className="field"><label>Type</label><select value={type} onChange={e=>setType(e.target.value as typeof type)}><option value="DEPOT_PRINCIPAL">Dépôt principal</option><option value="DEPOT_SECONDaire">Dépôt secondaire</option><option value="BRASSERIE">Compte brasserie</option><option value="CLIENT">Client</option><option value="PARTENAIRE">Partenaire</option></select></div></div>{error&&<div className="form-error show">{error}</div>}<div className="form-actions"><button className="btn btn-primary" type="submit">Ajouter le dépôt</button></div></form><section className="panel"><div className="table-wrap"><table><thead><tr><th>Désignation</th><th>Type</th><th>Statut</th></tr></thead><tbody>{depots.length?depots.map(d=><tr key={d.id}><td><div className="item-name">{d.name}</div></td><td>{d.depot_type}</td><td><span className="badge in">{d.status}</span></td></tr>):<tr><td colSpan={3}><div className="empty-state">Aucun dépôt configuré.</div></td></tr>}</tbody></table></div></section></section>;
}

export function ValidationView() {
  const [rows,setRows]=useState<PendingMovementRow[]>([]); const [error,setError]=useState("");
  const load=async()=>{try{setRows(await fetchPendingMovements())}catch(e){setError(e instanceof Error?e.message:String(e))}};
  useEffect(()=>{void load()},[]);
  async function decide(row:PendingMovementRow,decision:"VALIDÉ"|"REFUSÉ"){try{await validateMovement(row.id,decision,decision === "REFUSÉ" ? "Refus depuis linterface" : "");await load()}catch(e){setError(e instanceof Error?e.message:String(e))}}
  return <section><div className="welcome"><div><div className="eyebrow">Workflow</div><h1>Validations</h1><p className="subtitle">Validez ou refusez les opérations en attente.</p></div></div>{error&&<div className="form-error show">{error}</div>}<section className="panel"><div className="table-wrap"><table><thead><tr><th>Référence</th><th>Date</th><th>Quantité</th><th>Motif</th><th>Décision</th></tr></thead><tbody>{rows.length?rows.map(r=><tr key={r.id}><td className="item-name">{r.reference}</td><td>{r.movement_date}</td><td className="qty">{r.quantity}</td><td>{r.reason||"—"}</td><td><button className="btn btn-light" onClick={()=>void decide(r,"VALIDÉ")}>Valider</button> <button className="btn btn-light" onClick={()=>void decide(r,"REFUSÉ")}>Refuser</button></td></tr>):<tr><td colSpan={5}><div className="empty-state">Aucune opération en attente.</div></td></tr>}</tbody></table></div></section></section>;
}

export function DebtsView() {
  const [rows,setRows]=useState<DebtAccountRow[]>([]); const [error,setError]=useState("");
  const load=async()=>{try{setRows(await fetchDebtAccounts())}catch(e){setError(e instanceof Error?e.message:String(e))}};
  useEffect(()=>{void load()},[]);
  async function regularize(row:DebtAccountRow){const raw=window.prompt("Quantité à régulariser");const quantity=Number(raw);if(!Number.isFinite(quantity)||quantity<=0)return;try{await settleDebt(row.id,quantity);await load()}catch(e){setError(e instanceof Error?e.message:String(e))}};
  return <section><div className="welcome"><div><div className="eyebrow">Consignation</div><h1>Dettes</h1><p className="subtitle">Suivez les soldes et les régularisations de quantités.</p></div></div>{error&&<div className="form-error show">{error}</div>}<section className="panel"><div className="table-wrap"><table><thead><tr><th>Compte</th><th>Débiteur</th><th>Créancier</th><th>Statut</th><th>Action</th></tr></thead><tbody>{rows.length?rows.map(r=><tr key={r.id}><td className="item-name">{r.id.slice(0,8).toUpperCase()}</td><td>{r.debtor_depot_id}</td><td>{r.creditor_depot_id}</td><td>{r.status}</td><td><button className="btn btn-light" onClick={()=>void regularize(r)}>Régulariser</button></td></tr>):<tr><td colSpan={5}><div className="empty-state">Aucune dette enregistrée.</div></td></tr>}</tbody></table></div></section></section>;
}

export function ClosuresView() {
  const [depots,setDepots]=useState<DepotRow[]>([]); const [depotId,setDepotId]=useState(""); const [date,setDate]=useState(new Date().toISOString().slice(0,10)); const [message,setMessage]=useState("");
  useEffect(()=>{void fetchDepots().then(rows=>{setDepots(rows);setDepotId(rows[0]?.id||"")}).catch(e=>setMessage(e instanceof Error?e.message:String(e)))},[]);
  async function close(){try{await closeBusinessDay(depotId,date);setMessage("Clôture enregistrée avec succès.")}catch(e){setMessage(e instanceof Error?e.message:String(e))}}
  return <section><div className="welcome"><div><div className="eyebrow">Journée</div><h1>Clôture journalière</h1><p className="subtitle">Verrouillez la journée après contrôle des opérations.</p></div></div><section className="panel form"><div className="form-row"><div className="field"><label>Dépôt</label><select value={depotId} onChange={e=>setDepotId(e.target.value)}>{depots.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></div><div className="field"><label>Date métier</label><input type="date" value={date} onChange={e=>setDate(e.target.value)} /></div></div>{message&&<div className="form-error show">{message}</div>}<div className="form-actions"><button className="btn btn-primary" onClick={()=>void close()} disabled={!depotId}>Clôturer la journée</button></div></section></section>;
}
