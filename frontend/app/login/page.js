"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Field, btnPrimary, carte } from "@/components/ui";
import { api, getToken, setToken } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreurs, setErreurs] = useState({});
  const [erreurGlobale, setErreurGlobale] = useState("");
  const [envoi, setEnvoi] = useState(false);

  // Déjà connecté : on va directement au tableau de bord
  useEffect(() => {
    if (getToken()) router.replace("/dashboard");
  }, [router]);

  async function soumettre(e) {
    e.preventDefault();
    setErreurGlobale("");

    // Validation côté client
    const err = {};
    if (!email.trim()) err.email = "Le courriel est obligatoire.";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) err.email = "Entrez un courriel valide (ex. nom@ecole.ht).";
    if (!motDePasse) err.motDePasse = "Le mot de passe est obligatoire.";
    setErreurs(err);
    if (Object.keys(err).length) return;

    setEnvoi(true);
    try {
      const { access_token } = await api("/auth/login", {
        method: "POST",
        auth: false,
        body: { email: email.trim(), mot_de_passe: motDePasse },
      });
      setToken(access_token);
      router.push("/dashboard");
    } catch (e2) {
      setErreurGlobale(e2.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className={carte}>
        <h1 className="text-2xl font-bold text-indigo-900">Collège Horizon</h1>
        <p className="mb-6 mt-1 text-sm text-slate-700">Connexion à la gestion scolaire</p>

        <form onSubmit={soumettre} noValidate className="space-y-4">
          <Alert>{erreurGlobale}</Alert>
          <Field
            id="email"
            label="Courriel"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={erreurs.email}
          />
          <Field
            id="mot-de-passe"
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            required
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            error={erreurs.motDePasse}
          />
          <button type="submit" className={`${btnPrimary} w-full`} disabled={envoi}>
            {envoi ? "Connexion…" : "Se connecter"}
          </button>
        </form>
      </div>
    </main>
  );
}
