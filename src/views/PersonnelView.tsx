import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  createMembership,
  deleteMembership,
  fetchCompanies,
  fetchMemberships,
  updateMembership,
} from "../services/packagingService";
import type { CompanyRow, MembershipRow } from "../services/packagingService";

const STAFF_ROLES: { value: "DG" | "CHEF_DEPOT" | "RESPONSABLE_EMBALLAGE" | "CLIENT" | "PARTENAIRE"; label: string }[] = [
  { value: "DG", label: "Directeur Général" },
  { value: "CHEF_DEPOT", label: "Chef de Dépôt" },
  { value: "RESPONSABLE_EMBALLAGE", label: "Responsable des Emballages" },
  { value: "CLIENT", label: "Client" },
  { value: "PARTENAIRE", label: "Partenaire" },
];

export function PersonnelView({
  companyId,
  userRole,
}: {
  companyId: string;
  userRole: string;
}) {
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [members, setMembers] = useState<MembershipRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [memberUserId, setMemberUserId] = useState("");
  const [memberRole, setMemberRole] = useState<"DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE">("GESTIONNAIRE");
  const [memberStatus, setMemberStatus] = useState("ACTIVE");
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);

  const myCompany = companies.find((c) => c.id === companyId);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [comps, mems] = await Promise.all([fetchCompanies(), fetchMemberships()]);
      setCompanies(comps);
      setMembers(mems.filter((m) => m.company_id === companyId));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitMember(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setError("");
    try {
      if (editingMemberId) {
        await updateMembership(editingMemberId, { role: memberRole, status: memberStatus });
      } else {
        await createMembership(memberUserId.trim(), null, memberRole, companyId);
      }
      setMemberUserId("");
      setMemberRole("RESPONSABLE_EMBALLAGE");
      setMemberStatus("ACTIVE");
      setEditingMemberId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function toggleMemberStatus(id: string, current: string) {
    setError("");
    try {
      await updateMembership(id, { status: current === "ACTIVE" ? "SUSPENDED" : "ACTIVE" });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function removeMember(id: string) {
    if (!window.confirm("Supprimer ce membre du personnel ? Cette action est irréversible.")) return;
    setError("");
    try {
      await deleteMembership(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  const canManage = userRole === "DG" || userRole === "CHEF_DEPOT";

  return (
    <section>
      {error && <div className="auth-status show error data-error" role="alert">{error}<button className="text-link" onClick={() => setError("")} type="button">×</button></div>}
      {!canManage && (
        <div className="auth-status show error" role="alert">
          Vous ne disposez pas des droits pour gérer le personnel de cette société.
        </div>
      )}
      <div className="welcome">
        <div>
          <div className="eyebrow">Gestion du personnel</div>
          <h1>{myCompany ? `Personnel — ${myCompany.name}` : "Personnel"}</h1>
          <p className="subtitle">Créez et gérez les responsables de dépôt et les personnels de votre société.</p>
        </div>
      </div>

      {canManage && (
        <>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3 className="panel-title">Ajouter un membre</h3>
                <div className="panel-subtitle">Associez un utilisateur à cette société avec un rôle et un statut.</div>
              </div>
            </div>
            <form className="form" onSubmit={submitMember}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="persMemberUserId">ID utilisateur (auth.users)</label>
                  <input id="persMemberUserId" value={memberUserId} onChange={(e) => setMemberUserId(e.target.value)} required placeholder="UUID du compte auth" />
                </div>
                <div className="field">
                  <label htmlFor="persMemberRole">Rôle</label>
                  <select id="persMemberRole" value={memberRole} onChange={(e) => setMemberRole(e.target.value as "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE")}>
                    {STAFF_ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="persMemberStatus">Statut</label>
                  <select id="persMemberStatus" value={memberStatus} onChange={(e) => setMemberStatus(e.target.value)}>
                    <option value="ACTIVE">Actif</option>
                    <option value="SUSPENDED">Suspendu</option>
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button className="btn btn-light" type="button" onClick={() => { setMemberUserId(""); setMemberRole("RESPONSABLE_EMBALLAGE"); setMemberStatus("ACTIVE"); setEditingMemberId(null); }}>Réinitialiser</button>
                <button className="btn btn-primary" type="submit" disabled={loading}>{editingMemberId ? "Enregistrer les modifications" : loading ? "Création…" : "Ajouter le membre"}</button>
              </div>
            </form>
          </section>

          <section className="panel" style={{ marginTop: 20 }}>
            <div className="panel-head">
              <div>
                <h3 className="panel-title">Membres de la société</h3>
                <div className="panel-subtitle">Liste des responsables de dépôt et personnels rattachés.</div>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Utilisateur</th>
                    <th>Rôle</th>
                    <th>Statut</th>
                    <th>Créé le</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={5}><div className="empty-state">Chargement…</div></td></tr>
                  ) : members.length ? members.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div className="item-name">{m.user_id}</div>
                        {editingMemberId === m.id && (
                          <div className="form" style={{ padding: 0, marginTop: 8, gap: 8, display: "flex", flexWrap: "wrap" }}>
                            <input className="search" value={memberUserId} onChange={(e) => setMemberUserId(e.target.value)} style={{ minHeight: "auto", padding: "6px 10px", fontSize: "12px", flex: 1, minWidth: 150 }} />
                            <select className="filter-select" value={memberRole} onChange={(e) => setMemberRole(e.target.value as "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE")} style={{ minHeight: "auto", padding: "6px 10px", fontSize: "12px", minWidth: 140 }}>
                              {STAFF_ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                            </select>
                            <select className="filter-select" value={memberStatus} onChange={(e) => setMemberStatus(e.target.value)} style={{ minHeight: "auto", padding: "6px 10px", fontSize: "12px", minWidth: 140 }}>
                              <option value="ACTIVE">Actif</option>
                              <option value="SUSPENDED">Suspendu</option>
                            </select>
                            <button className="btn btn-primary" type="button" onClick={() => { setEditingMemberId(null); }} style={{ minHeight: "auto", padding: "6px 12px", fontSize: "12px" }}>Annuler</button>
                            <button className="btn btn-light" type="button" onClick={() => void submitMember()} style={{ minHeight: "auto", padding: "6px 12px", fontSize: "12px" }}>Enregistrer</button>
                          </div>
                        )}
                      </td>
                      <td><span className="badge">{STAFF_ROLES.find((r) => r.value === m.role)?.label ?? m.role}</span></td>
                      <td>
                        <span className={`badge ${m.status === "ACTIVE" ? "in" : "damage"}`}>{m.status === "ACTIVE" ? "Actif" : "Suspendu"}</span>
                        {!editingMemberId || editingMemberId !== m.id ? (
                          <button className="btn btn-light" type="button" onClick={() => toggleMemberStatus(m.id, m.status)} style={{ marginTop: 6, minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>
                            {m.status === "ACTIVE" ? "Suspendre" : "Réactiver"}
                          </button>
                        ) : null}
                      </td>
                      <td>{new Date(m.created_at).toLocaleDateString("fr-FR")}</td>
                      <td>
                        {!editingMemberId ? (
                          <>
                            <button className="btn btn-light" type="button" onClick={() => { setMemberUserId(m.user_id); setMemberRole(m.role as "DG" | "CHEF_DEPOT" | "RESPONSABLE_EMBALLAGE" | "CLIENT" | "PARTENAIRE"); setMemberStatus(m.status); setEditingMemberId(m.id); }} style={{ marginRight: 6, minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>Modifier</button>
                            <button className="btn btn-light" type="button" onClick={() => removeMember(m.id)} style={{ minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>Supprimer</button>
                          </>
                        ) : (
                          <button className="btn btn-light" type="button" onClick={() => { setEditingMemberId(null); }} style={{ minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>Annuler</button>
                        )}
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={5}><div className="empty-state">Aucun membre dans cette société. Ajoutez votre premier responsable de dépôt ou personnel ci-dessus.</div></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </section>
  );
}
