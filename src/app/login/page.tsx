"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({phone:form.get("phone"),password:form.get("password")}) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Erreur de connexion");
      location.href=result.redirectTo || "/";
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Serveur injoignable. Vérifiez que le site est démarré.");
    } finally {
      setBusy(false);
    }
  }
  return <main className="auth-page"><form className="auth-form" onSubmit={submit}>
    <Link href="/" className="auth-brand">MLAZEMA MARKET</Link>
    <h1>Connexion</h1><label>Numéro avec +269<input name="phone" type="tel" autoComplete="tel" required placeholder="+2691234567"/></label>
    <label>Mot de passe<input name="password" type="password" autoComplete="current-password" required minLength={8}/></label>
    {error && <p className="error-message" role="alert">{error}</p>}<button disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</button>
    <p className="auth-switch">Pas encore de compte ? <Link href="/register">Créer un compte</Link></p>
  </form></main>;
}
