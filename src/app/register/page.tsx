"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function RegisterPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("confirmPassword")) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.get("name"), phone: form.get("phone"), password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Inscription impossible.");
      location.href = result.redirectTo || "/";
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Serveur injoignable. Vérifiez que le site est démarré.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-form" onSubmit={submit}>
        <Link href="/" className="auth-brand">MLAZEMA MARKET</Link>
        <h1>Créer un compte client</h1>
        <label>Nom complet<input name="name" autoComplete="name" minLength={2} maxLength={80} required /></label>
        <label>Téléphone avec +269<input name="phone" type="tel" autoComplete="tel" placeholder="+2691234567" pattern="\+269[0-9]{7}" required /></label>
        <label>Mot de passe<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>
        <p className="muted-copy">12 caractères minimum, avec une majuscule, une minuscule et un chiffre.</p>
        <label>Confirmer le mot de passe<input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>
        {error && <p className="error-message" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? "Création…" : "Créer mon compte"}</button>
        <p className="auth-switch">Déjà un compte ? <Link href="/login">Se connecter</Link></p>
      </form>
    </main>
  );
}