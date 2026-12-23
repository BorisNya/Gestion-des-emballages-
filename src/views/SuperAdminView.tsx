import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  createCompany,
  createMembershipForUser,
  deleteCompany,
  deleteCompanyCompletely,
  deleteMembership,
  fetchCompanies,
  fetchCompanyOverviews,
  fetchCompanyUserEmails,
  fetchMemberships,
  resetCompanyData,
  updateCompany,
  updateMembership,
} from "../services/packagingService";
import type { CompanyOverview, CompanyRow, MembershipRow } from "../services/packagingService";
import { supabase } from "../services/supabaseClient";

type Tab = "companies" | "members";
type AdminRole = "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE";

const ROLES: { value: AdminRole; label: string }[] = [
  { value: "DG", label: "Directeur Général" },
  { value: "CHEF_DEPOT", label: "Chef de Dépôt" },
  { value: "RESPONSABLE_DEPOT", label: "Responsable de dépôt" },
  { value: "RESPONSABLE_EMBALLAGE", label: "Responsable des Emballages" },
  { value: "GESTIONNAIRE", label: "Gestionnaire" },
  { value: "CLIENT", label: "Client" },
  { value: "PARTENAIRE", label: "Partenaire" },
];

export function SuperAdminView() {
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [companyOverviews, setCompanyOverviews] = useState<CompanyOverview[]>([]);
  const [memberships, setMemberships] = useState<MembershipRow[]>([]);
  const [tab, setTab] = useState<Tab>("companies");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const companiesResult = await fetchCompanies()
        .then((value) => ({ value, error: null }))
        .catch((error: unknown) => ({ value: [] as CompanyRow[], error }));
      const membershipsResult = await fetchMemberships()
        .then((value) => ({ value, error: null }))
        .catch((error: unknown) => ({ value: [] as MembershipRow[], error }));
      const overviewsResult = await fetchCompanyOverviews()
        .then((value) => ({ value, error: null }))
        .catch((error: unknown) => ({ value: [] as CompanyOverview[], error }));
      setCompanies(companiesResult.value);
      setMemberships(membershipsResult.value);
      setCompanyOverviews(overviewsResult.value);
      if (companiesResult.error) throw companiesResult.error;
      if (membershipsResult.error) throw membershipsResult.error;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const [companyName, setCompanyName] = useState("");
  const [companyLegalName, setCompanyLegalName] = useState("");
  const [companyStatus, setCompanyStatus] = useState("ACTIVE");
  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);

  const [memberUserId, setMemberUserId] = useState("");
  const [memberCompanyId, setMemberCompanyId] = useState("");
  const [memberRole, setMemberRole] = useState<"SUPER_ADMIN" | "SUPER_CTI" | "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE">("DG");
  const [memberStatus, setMemberStatus] = useState("ACTIVE");
  const [editingMembershipId, setEditingMembershipId] = useState<string | null>(null);
  const [dgName, setDgName] = useState("");
  const [dgEmail, setDgEmail] = useState("");
  const [dgPassword, setDgPassword] = useState("");
  const [dgCompanyId, setDgCompanyId] = useState("");

  async function submitCompany(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setError("");
    setSuccess("");
    if (!companyName.trim()) {
      setError("Saisissez le nom de la société.");
      return;
    }
    setLoading(true);
    try {
      if (editingCompanyId) {
        await updateCompany(editingCompanyId, { name: companyName.trim(), legal_name: companyLegalName.trim() || null, status: companyStatus });
      } else {
        await createCompany(companyName.trim(), companyLegalName.trim() || null);
        setSuccess("Société créée avec succès.");
      }
      setCompanyName("");
      setCompanyLegalName("");
      setCompanyStatus("ACTIVE");
      setEditingCompanyId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  async function submitMembership(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setError("");
    try {
      if (editingMembershipId) {
        await updateMembership(editingMembershipId, { role: memberRole, status: memberStatus });
      } else {
        await createMembershipForUser(
          memberUserId.trim(),
          memberRole as "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE",
          memberCompanyId.trim(),
        );
      }
      setMemberUserId("");
      setMemberCompanyId("");
      setMemberRole("DG");
      setMemberStatus("ACTIVE");
      setEditingMembershipId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function submitDg(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const normalizedEmail = dgEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Saisissez une adresse e-mail valide.");
      return;
    }
    if (dgPassword.length < 8) {
      setError("Le mot de passe temporaire doit contenir au moins 8 caractères.");
      return;
    }
    if (!dgCompanyId) {
      setError("Sélectionnez la société à laquelle rattacher le DG.");
      return;
    }
    if (!supabase) {
      setError("Configuration Supabase absente.");
      return;
    }

    setLoading(true);
    try {
      const { data: superSession } = await supabase.auth.getSession();
      const currentSession = superSession.session;

      const { data, error: authError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: dgPassword,
        options: {
          data: { full_name: dgName.trim() },
        },
      });
      if (authError) throw authError;
      if (!data.user) throw new Error("Impossible de créer le compte du DG.");

      if (currentSession?.access_token && currentSession.refresh_token) {
        await supabase.auth.setSession({
          access_token: currentSession.access_token,
          refresh_token: currentSession.refresh_token,
        });
      }
      await createMembershipForUser(data.user.id, "DG", dgCompanyId);

      setSuccess("Compte DG créé et rattaché à la société.");
      setDgName("");
      setDgEmail("");
      setDgPassword("");
      setDgCompanyId("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  async function toggleCompanyStatus(id: string, current: string) {
    setError("");
    try {
      await updateCompany(id, { status: current === "ACTIVE" ? "SUSPENDED" : "ACTIVE" });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function toggleMembershipStatus(id: string, current: string) {
    setError("");
    try {
      await updateMembership(id, { status: current === "ACTIVE" ? "SUSPENDED" : "ACTIVE" });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function removeCompany(id: string) {
if (!window.confirm("Supprimer cette société ? Cette action est irréversible.")) return;
setError("");
try {
  await deleteCompany(id);
  await load();
} catch (e) {
  setError(e instanceof Error ? e.message : String(e));
}

async function resetCompany(id: string, name: string) {
  if (!window.confirm(`Réinitialiser toutes les données opérationnelles de « ${name} » ? Cette action est irréversible.`)) return;
  setError("");
  setSuccess("");
  setLoading(true);
  try {
    await resetCompanyData(id);
    setSuccess(`Les données opérationnelles de « ${name} » ont été réinitialisées.`);
    await load();
  } catch (e) {
    setError(e instanceof Error ? e.message : String(e));
  } finally {
    setLoading(false);
  }
}

async function removeCompanyCompletely(id: string, name: string) {
  if (!window.confirm(`Supprimer définitivement la société « ${name} », ses utilisateurs rattachés et toutes ses données ? Cette action est irréversible.`)) return;
  setError("");
  setSuccess("");
  setLoading(true);
  try {
    await deleteCompanyCompletely(id);
    setSuccess(`La société « ${name} » a été supprimée.`);
    await load();
  } catch (e) {
    setError(e instanceof Error ? e.message : String(e));
  } finally {
    setLoading(false);
  }
}

async function resetCompanyPasswords(id: string, name: string) {
  if (!supabase) {
    setError("Configuration Supabase absente.");
    return;
  }
  if (!window.confirm(`Envoyer un lien de réinitialisation à tous les utilisateurs actifs de « ${name} » ?`)) return;
  setError("");
  setSuccess("");
  setLoading(true);
  try {
    const users = await fetchCompanyUserEmails(id);
    if (!users.length) throw new Error("Aucun utilisateur actif n’est rattaché à cette société.");
    for (const user of users) {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: `${window.location.origin}/`,
      });
      if (error) throw error;
    }
    setSuccess(`Un lien de réinitialisation a été envoyé à ${users.length} utilisateur(s).`);
  } catch (e) {
    setError(e instanceof Error ? e.message : String(e));
  } finally {
    setLoading(false);
  }
}


  async function removeMembership(id: string) {
    if (!window.confirm("Supprimer cette appartenance ? Cette action est irréversible.")) return;
    setError("");
    try {
      await deleteMembership(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <section>
      {error && <div className="auth-status show error data-error" role="alert">{error}<button className="text-link" onClick={() => setError("")} type="button">×</button></div>}
      {success && <div className="auth-status show success" role="status">{success}<button className="text-link" onClick={() => setSuccess("")} type="button">×</button></div>}
      <div className="welcome">
        <div>
          <div className="eyebrow">Administration SaaS</div>
          <h1>Super Administrateur</h1>
          <p className="subtitle">Gérez les sociétés, les directeurs généraux et les membres de la plateforme.</p>
        </div>
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <button className={`btn ${tab === "companies" ? "btn-primary" : "btn-light"}`} onClick={() => setTab("companies")} type="button">Sociétés</button>
          <button className={`btn ${tab === "members" ? "btn-primary" : "btn-light"}`} onClick={() => setTab("members")} type="button">Membres / DG</button>
        </div>
      </div>

      {tab === "companies" && (
        <>
          <section className="form-row" style={{ marginBottom: 20 }}>
            <div className="panel" style={{ padding: 16 }}>
              <div className="eyebrow">Sociétés</div>
              <h2 style={{ margin: "6px 0 0" }}>{companies.length}</h2>
            </div>
            <div className="panel" style={{ padding: 16 }}>
              <div className="eyebrow">Actives</div>
              <h2 style={{ margin: "6px 0 0" }}>{companies.filter((company) => company.status === "ACTIVE").length}</h2>
            </div>
            <div className="panel" style={{ padding: 16 }}>
              <div className="eyebrow">Utilisateurs</div>
              <h2 style={{ margin: "6px 0 0" }}>{companyOverviews.reduce((total, company) => total + company.member_count, 0)}</h2>
            </div>
            <div className="panel" style={{ padding: 16 }}>
              <div className="eyebrow">Dépôts</div>
              <h2 style={{ margin: "6px 0 0" }}>{companyOverviews.reduce((total, company) => total + company.depot_count, 0)}</h2>
            </div>
          </section>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3 className="panel-title">Gestion des sociétés</h3>
                <div className="panel-subtitle">Créez, modifiez, suspendez ou supprimez les sociétés clientes.</div>
              </div>
            </div>
            <form className="form" onSubmit={submitCompany}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="saCompanyName">Nom de la société</label>
                  <input id="saCompanyName" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required placeholder="Ex. Brasserie du Nord" />
                </div>
                <div className="field">
                  <label htmlFor="saCompanyLegalName">Dénomination légale</label>
                  <input id="saCompanyLegalName" value={companyLegalName} onChange={(e) => setCompanyLegalName(e.target.value)} placeholder="Facultatif" />
                </div>
                <div className="field">
                  <label htmlFor="saCompanyStatus">Statut</label>
                  <select id="saCompanyStatus" value={companyStatus} onChange={(e) => setCompanyStatus(e.target.value)}>
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspendue</option>
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button className="btn btn-light" type="button" onClick={() => { setCompanyName(""); setCompanyLegalName(""); setCompanyStatus("ACTIVE"); setEditingCompanyId(null); }}>Réinitialiser</button>
                <button className="btn btn-primary" type="submit" disabled={loading}>{editingCompanyId ? "Enregistrer les modifications" : loading ? "Création…" : "Créer la société"}</button>
              </div>
            </form>
            <section className="panel" style={{ marginTop: 20 }}>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Société</th>
                      <th>Dénomination légale</th>
                      <th>Statut</th>
                      <th>Utilisateurs</th>
                      <th>Dépôts</th>
                      <th>Mouvements</th>
                      <th>Créée le</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={8}><div className="empty-state">Chargement…</div></td></tr>
                    ) : companies.length ? companies.map((c) => (
                      (() => {
                        const overview = companyOverviews.find((item) => item.id === c.id);
                        return (
                      <tr key={c.id}>
                        <td>
                          <div className="item-name">{c.name}</div>
                          {editingCompanyId === c.id && (
                            <div className="form" style={{ padding: 0, marginTop: 8, gap: 8, display: "flex", flexWrap: "wrap" }}>
                              <input className="search" value={companyName} onChange={(e) => setCompanyName(e.target.value)} style={{ minHeight: "auto", padding: "6px 10px", fontSize: "12px", flex: 1, minWidth: 140 }} />
                              <input className="search" value={companyLegalName} onChange={(e) => setCompanyLegalName(e.target.value)} style={{ minHeight: "auto", padding: "6px 10px", fontSize: "12px", flex: 1, minWidth: 140 }} />
                              <select className="filter-select" value={companyStatus} onChange={(e) => setCompanyStatus(e.target.value)} style={{ minHeight: "auto", padding: "6px 10px", fontSize: "12px", minWidth: 140 }}>
                                <option value="ACTIVE">Active</option>
                                <option value="SUSPENDED">Suspendue</option>
                              </select>
                              <button className="btn btn-primary" type="button" onClick={() => { setEditingCompanyId(null); }} style={{ minHeight: "auto", padding: "6px 12px", fontSize: "12px" }}>Annuler</button>
                              <button className="btn btn-light" type="button" onClick={() => void submitCompany()} style={{ minHeight: "auto", padding: "6px 12px", fontSize: "12px" }}>Enregistrer</button>
                            </div>
                          )}
                        </td>
                        <td>{c.legal_name ?? "—"}</td>
                        <td>
                          <span className={`badge ${c.status === "ACTIVE" ? "in" : "damage"}`}>{c.status === "ACTIVE" ? "Active" : "Suspendue"}</span>
                          {!editingCompanyId || editingCompanyId !== c.id ? (
                            <button className="btn btn-light" type="button" onClick={() => toggleCompanyStatus(c.id, c.status)} style={{ marginTop: 6, minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>
                              {c.status === "ACTIVE" ? "Suspendre" : "Réactiver"}
                            </button>
                          ) : null}
                        </td>
                        <td>{overview?.member_count ?? 0}</td>
                        <td>{overview?.depot_count ?? 0}</td>
                        <td>{overview?.movement_count ?? 0}</td>
                        <td>{new Date(c.created_at).toLocaleDateString("fr-FR")}</td>
                        <td>
                          {!editingCompanyId ? (
                            <>
                              <button className="btn btn-light" type="button" onClick={() => { setCompanyName(c.name); setCompanyLegalName(c.legal_name ?? ""); setCompanyStatus(c.status); setEditingCompanyId(c.id); }} style={{ marginRight: 6, minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>Modifier</button>
                              <button className="btn btn-light" type="button" onClick={() => void resetCompany(c.id, c.name)} style={{ marginRight: 6, minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>Réinitialiser données</button>
                              <button className="btn btn-light" type="button" onClick={() => void resetCompanyPasswords(c.id, c.name)} style={{ marginRight: 6, minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>Réinitialiser mots de passe</button>
                              <button className="btn btn-light" type="button" onClick={() => void removeCompanyCompletely(c.id, c.name)} style={{ minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>Supprimer</button>
                            </>
                          ) : (
                            <button className="btn btn-light" type="button" onClick={() => { setEditingCompanyId(null); }} style={{ minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>Annuler</button>
                          )}
                        </td>
                      </tr>
                        );
                      })()
                    )) : (
                      <tr><td colSpan={8}><div className="empty-state">Aucune société configurée. Ajoutez votre première société ci-dessus.</div></td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </section>
        </>
      )}

      {tab === "members" && (
        <>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h3 className="panel-title">Création du Directeur Général</h3>
                <div className="panel-subtitle">Créez un compte DG et rattachez-le automatiquement à une société.</div>
              </div>
            </div>
            <form className="form" onSubmit={submitDg}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="dgName">Nom complet</label>
                  <input id="dgName" value={dgName} onChange={(e) => setDgName(e.target.value)} required placeholder="Nom du Directeur Général" />
                </div>
                <div className="field">
                  <label htmlFor="dgEmail">Adresse e-mail</label>
                  <input id="dgEmail" type="email" value={dgEmail} onChange={(e) => setDgEmail(e.target.value)} required placeholder="dg@societe.com" />
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="dgPassword">Mot de passe temporaire</label>
                  <input id="dgPassword" type="password" autoComplete="new-password" value={dgPassword} onChange={(e) => setDgPassword(e.target.value)} required minLength={8} />
                </div>
                <div className="field">
                  <label htmlFor="dgCompany">Société</label>
                  <select id="dgCompany" value={dgCompanyId} onChange={(e) => setDgCompanyId(e.target.value)} required>
                    <option value="">— Sélectionner une société —</option>
                    {companies.map((company) => (
                      <option key={company.id} value={company.id}>{company.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button className="btn btn-light" type="button" onClick={() => { setDgName(""); setDgEmail(""); setDgPassword(""); setDgCompanyId(""); }}>Réinitialiser</button>
                <button className="btn btn-primary" type="submit" disabled={loading || !dgCompanyId}>{loading ? "Création…" : "Créer le compte DG"}</button>
              </div>
            </form>
          </section>

          <section className="panel" style={{ marginTop: 20 }}>
            <div className="panel-head">
              <div>
                <h3 className="panel-title">Gestion des appartenances</h3>
                <div className="panel-subtitle">Modifiez les rôles ou suspendez les comptes existants.</div>
              </div>
            </div>
            <form className="form" onSubmit={submitMembership}>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="saMemberUserId">ID utilisateur (auth.users)</label>
                  <input id="saMemberUserId" value={memberUserId} onChange={(e) => setMemberUserId(e.target.value)} required placeholder="UUID du compte auth" />
                </div>
                <div className="field">
                  <label htmlFor="saMemberCompany">Société (ID)</label>
                  <input id="saMemberCompany" value={memberCompanyId} onChange={(e) => setMemberCompanyId(e.target.value)} placeholder="UUID société (DG uniquement)" />
                </div>
                <div className="field">
                  <label htmlFor="saMemberRole">Rôle</label>
                  <select id="saMemberRole" value={memberRole} onChange={(e) => setMemberRole(e.target.value as "SUPER_ADMIN" | "SUPER_CTI" | "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE")}>
                    {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="saMemberStatus">Statut</label>
                  <select id="saMemberStatus" value={memberStatus} onChange={(e) => setMemberStatus(e.target.value)}>
                    <option value="ACTIVE">Actif</option>
                    <option value="SUSPENDED">Suspendu</option>
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button className="btn btn-light" type="button" onClick={() => { setMemberUserId(""); setMemberCompanyId(""); setMemberRole("DG"); setMemberStatus("ACTIVE"); setEditingMembershipId(null); }}>Réinitialiser</button>
                <button className="btn btn-primary" type="submit" disabled={loading}>{editingMembershipId ? "Enregistrer les modifications" : loading ? "Création…" : "Créer l'appartenance"}</button>
              </div>
            </form>
            <section className="panel" style={{ marginTop: 20 }}>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Utilisateur</th>
                      <th>Société</th>
                      <th>Rôle</th>
                      <th>Statut</th>
                      <th>Créé le</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan={6}><div className="empty-state">Chargement…</div></td></tr>
                    ) : memberships.length ? memberships.map((m) => {
                      const company = companies.find((c) => c.id === m.company_id);
                      return (
                        <tr key={m.id}>
                          <td>
                            <div className="item-name">{m.user_id}</div>
                            {editingMembershipId === m.id && (
                              <div className="form" style={{ padding: 0, marginTop: 8, gap: 8, display: "flex", flexWrap: "wrap" }}>
                                <input className="search" value={memberUserId} onChange={(e) => setMemberUserId(e.target.value)} style={{ minHeight: "auto", padding: "6px 10px", fontSize: "12px", flex: 1, minWidth: 150 }} />
                                <input className="search" value={memberCompanyId} onChange={(e) => setMemberCompanyId(e.target.value)} style={{ minHeight: "auto", padding: "6px 10px", fontSize: "12px", flex: 1, minWidth: 150 }} />
                                <select className="filter-select" value={memberRole} onChange={(e) => setMemberRole(e.target.value as "SUPER_ADMIN" | "SUPER_CTI" | "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE")} style={{ minHeight: "auto", padding: "6px 10px", fontSize: "12px", minWidth: 140 }}>
                                  {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                                </select>
                                <select className="filter-select" value={memberStatus} onChange={(e) => setMemberStatus(e.target.value)} style={{ minHeight: "auto", padding: "6px 10px", fontSize: "12px", minWidth: 140 }}>
                                  <option value="ACTIVE">Actif</option>
                                  <option value="SUSPENDED">Suspendu</option>
                                </select>
                                <button className="btn btn-primary" type="button" onClick={() => { setEditingMembershipId(null); }} style={{ minHeight: "auto", padding: "6px 12px", fontSize: "12px" }}>Annuler</button>
                                <button className="btn btn-light" type="button" onClick={() => void submitMembership()} style={{ minHeight: "auto", padding: "6px 12px", fontSize: "12px" }}>Enregistrer</button>
                              </div>
                            )}
                          </td>
                          <td>{company?.name ?? "—"}</td>
                          <td><span className="badge">{ROLES.find((r) => r.value === m.role)?.label ?? m.role}</span></td>
                          <td>
                            <span className={`badge ${m.status === "ACTIVE" ? "in" : "damage"}`}>{m.status === "ACTIVE" ? "Actif" : "Suspendu"}</span>
                            {!editingMembershipId || editingMembershipId !== m.id ? (
                              <button className="btn btn-light" type="button" onClick={() => toggleMembershipStatus(m.id, m.status)} style={{ marginTop: 6, minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>
                                {m.status === "ACTIVE" ? "Suspendre" : "Réactiver"}
                              </button>
                            ) : null}
                          </td>
                          <td>{new Date(m.created_at).toLocaleDateString("fr-FR")}</td>
                          <td>
                            {!editingMembershipId ? (
                              <>
                                <button className="btn btn-light" type="button" onClick={() => { setMemberUserId(m.user_id); setMemberCompanyId(m.company_id); setMemberRole(m.role); setMemberStatus(m.status); setEditingMembershipId(m.id); }} style={{ marginRight: 6, minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>Modifier</button>
                                <button className="btn btn-light" type="button" onClick={() => removeMembership(m.id)} style={{ minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>Supprimer</button>
                              </>
                            ) : (
                              <button className="btn btn-light" type="button" onClick={() => { setEditingMembershipId(null); }} style={{ minHeight: "auto", padding: "4px 10px", fontSize: "11px" }}>Annuler</button>
                            )}
                          </td>
                        </tr>
                      );
                    }) : (
                      <tr><td colSpan={6}><div className="empty-state">Aucun membre configuré. Ajoutez une première appartenance ci-dessus.</div></td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </section>
        </>
      )}
    </section>
  );
}
