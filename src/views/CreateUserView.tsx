import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "../services/supabaseClient";
import { createMembership, fetchCompanies } from "../services/packagingService";
import type { CompanyRow } from "../services/packagingService";

type CreateRole = "SUPER_ADMIN" | "SUPER_CTI" | "DG" | "CHEF_DEPOT" | "RESPONSABLE_DEPOT" | "RESPONSABLE_EMBALLAGE" | "GESTIONNAIRE" | "CLIENT" | "PARTENAIRE";

const ROLES: { value: CreateRole; label: string }[] = [
  { value: "SUPER_ADMIN", label: "Super Utilisateur" },
  { value: "SUPER_CTI", label: "Super administrateur CTI" },
  { value: "DG", label: "Directeur Général" },
  { value: "CHEF_DEPOT", label: "Chef de Dépôt" },
  { value: "RESPONSABLE_DEPOT", label: "Responsable de dépôt" },
  { value: "RESPONSABLE_EMBALLAGE", label: "Responsable des Emballages" },
  { value: "GESTIONNAIRE", label: "Gestionnaire" },
  { value: "CLIENT", label: "Client" },
  { value: "PARTENAIRE", label: "Partenaire" },
];

export function CreateUserView() {
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<CreateRole>("DG");
  const [companyId, setCompanyId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadCompanies = useCallback(async () => {
    try {
      const data = await fetchCompanies();
      setCompanies(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    void loadCompanies();
  }, [loadCompanies]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!supabase) {
      setError("Configuration Supabase absente.");
      return;
    }
    setLoading(true);
    try {
      const { data: superSession } = await supabase.auth.getSession();
      const currentSession = superSession.session;
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (authError) throw authError;
      if (!data.user) throw new Error("Impossible de créer l'utilisateur.");

      if (currentSession?.access_token && currentSession.refresh_token) {
        await supabase.auth.setSession({
          access_token: currentSession.access_token,
          refresh_token: currentSession.refresh_token,
        });
      }
      await createMembership(data.user.id, null, role, companyId || null);

      setSuccess("Utilisateur créé avec succès. Un email de confirmation a été envoyé.");
      setEmail("");
      setPassword("");
      setRole("DG");
      setCompanyId("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      {error && <div className="auth-status show error data-error" role="alert">{error}<button className="text-link" onClick={() => setError("")} type="button">×</button></div>}
      {success && <div className="auth-status show success" role="status">{success}<button className="text-link" onClick={() => setSuccess("")} type="button">×</button></div>}
      <div className="welcome">
        <div>
          <div className="eyebrow">Création de compte</div>
          <h1>Nouvel utilisateur</h1>
          <p className="subtitle">Créez un compte utilisateur et assignez-lui un rôle et une société.</p>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h3 className="panel-title">Formulaire d'inscription</h3>
            <div className="panel-subtitle">L'utilisateur recevra un email de confirmation pour activer son compte.</div>
          </div>
        </div>
        <form className="form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="createUserEmail">Adresse e-mail</label>
            <input id="createUserEmail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="nom@societe.com" />
          </div>
          <div className="field">
            <label htmlFor="createUserPassword">Mot de passe</label>
            <input id="createUserPassword" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} placeholder="••••••••" />
          </div>
          <div className="form-row">
            <div className="field">
              <label htmlFor="createUserRole">Rôle</label>
              <select id="createUserRole" value={role} onChange={(e) => setRole(e.target.value as "SUPER_ADMIN" | "DG" | "CHEF_DEPOT" | "RESPONSABLE_EMBALLAGE" | "CLIENT" | "PARTENAIRE")}>
                {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="createUserCompany">Société</label>
              <select id="createUserCompany" value={companyId} onChange={(e) => setCompanyId(e.target.value)} required>
                <option value="">— Sélectionner une société —</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-light" type="button" onClick={() => { setEmail(""); setPassword(""); setRole("DG"); setCompanyId(""); setError(""); setSuccess(""); }}>Réinitialiser</button>
            <button className="btn btn-primary" type="submit" disabled={loading || !companyId}>{loading ? "Création…" : "Créer l'utilisateur"}</button>
          </div>
        </form>
      </section>
    </section>
  );
}
