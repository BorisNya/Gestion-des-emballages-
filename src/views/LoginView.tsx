import { useState, type FormEvent } from "react";

interface LoginViewProps {
  error: string;
  loading: boolean;
  configured: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
}

export function LoginView({ error, loading, configured, onLogin }: LoginViewProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onLogin(email.trim(), password);
  }

  return (
    <section className="auth-screen">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark">E</div>
          <div><div className="brand-name auth-brand-name">Emballages</div><div className="brand-caption">Gestion de dépôt</div></div>
        </div>
        <div className="eyebrow">Accès sécurisé</div>
        <h1>Connexion au dépôt</h1>
        <p className="subtitle">Connectez-vous avec un compte autorisé pour consulter les données partagées.</p>
        {!configured && <div className="auth-status show error">Configurez Supabase dans le fichier .env.local pour démarrer.</div>}
        <form className="form login-form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="loginEmail">Adresse e-mail</label>
            <input id="loginEmail" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="loginPassword">Mot de passe</label>
            <input id="loginPassword" type="password" autoComplete="current-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
          </div>
          <button className="btn btn-primary login-submit" type="submit" disabled={loading || !configured}>
            {loading ? "Connexion…" : "Se connecter"}
          </button>
        </form>
        {error && <div className="auth-status show error" role="alert">{error}</div>}
      </div>
    </section>
  );
}
