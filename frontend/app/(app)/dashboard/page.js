"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, carte } from "@/components/ui";
import { api } from "@/lib/api";

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    api("/stats")
      .then(setStats)
      .catch((e) => setErreur(e.message));
  }, []);

  const cartes = stats
    ? [
        { href: "/eleves", titre: "Élèves", valeur: stats.nb_eleves },
        { href: "/classes", titre: "Classes", valeur: stats.nb_classes },
        { href: "/matieres", titre: "Matières", valeur: stats.nb_matieres },
      ]
    : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Tableau de bord</h1>
      <Alert>{erreur}</Alert>
      {!stats && !erreur && <p className="text-slate-700">Chargement…</p>}
      <ul className="grid gap-4 sm:grid-cols-3">
        {cartes.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className={`${carte} block hover:border-indigo-700`}>
              <span className="block text-sm font-medium text-slate-700">{c.titre}</span>
              <span className="block text-4xl font-bold text-indigo-900">{c.valeur}</span>
              <span className="mt-2 block text-sm text-indigo-800 underline">Voir la liste</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
