"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, btnPrimary, btnSecondary, carte, td, th } from "@/components/ui";
import { api } from "@/lib/api";
import { formaterDate, formaterNombre } from "@/lib/format";

// Fiche d'un élève : ses notes par matière et sa moyenne générale pondérée
export default function FicheElevePage() {
  const { id } = useParams();
  const [releve, setReleve] = useState(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    api(`/eleves/${id}/releve`)
      .then(setReleve)
      .catch((e) => setErreur(e.message));
  }, [id]);

  if (erreur) {
    return (
      <div className="space-y-4">
        <Alert>{erreur}</Alert>
        <Link href="/eleves" className={btnSecondary}>
          Retour à la liste des élèves
        </Link>
      </div>
    );
  }
  if (!releve) return <p className="text-slate-700">Chargement…</p>;

  const { eleve, lignes, moyenne } = releve;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">
          Relevé de notes : {eleve.prenom} {eleve.nom}
        </h1>
        <div className="flex gap-2 print:hidden">
          <Link href="/eleves" className={btnSecondary}>
            Retour aux élèves
          </Link>
          <button type="button" className={btnPrimary} onClick={() => window.print()}>
            Imprimer
          </button>
        </div>
      </div>

      <section className={carte} aria-labelledby="titre-infos">
        <h2 id="titre-infos" className="mb-3 text-lg font-semibold">
          Informations
        </h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="font-medium text-slate-700">Matricule</dt>
            <dd className="text-slate-900">{eleve.matricule}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-700">Classe</dt>
            <dd className="text-slate-900">{eleve.classe_nom}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-700">Date de naissance</dt>
            <dd className="text-slate-900">{formaterDate(eleve.date_naissance)}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-700">Sexe</dt>
            <dd className="text-slate-900">{eleve.sexe === "F" ? "Féminin" : "Masculin"}</dd>
          </div>
        </dl>
      </section>

      <section className={carte} aria-labelledby="titre-notes">
        <h2 id="titre-notes" className="mb-4 text-lg font-semibold">
          Notes par matière
        </h2>
        {lignes.length === 0 ? (
          <p className="text-slate-700">
            Aucune note enregistrée pour cet élève.{" "}
            <Link href="/notes" className="font-semibold text-indigo-800 underline print:hidden">
              Saisir des notes
            </Link>
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] divide-y divide-slate-300">
              <caption className="sr-only">Notes de {eleve.prenom} {eleve.nom}</caption>
              <thead>
                <tr>
                  <th scope="col" className={th}>Matière</th>
                  <th scope="col" className={th}>Coefficient</th>
                  <th scope="col" className={th}>Note (sur 100)</th>
                  <th scope="col" className={th}>Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {lignes.map((l) => (
                  <tr key={l.note_id}>
                    <td className={td}>{l.matiere}</td>
                    <td className={td}>{formaterNombre(l.coefficient)}</td>
                    <td className={td}>{formaterNombre(l.valeur)}</td>
                    <td className={td}>{formaterDate(l.date)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-indigo-50">
                  <th scope="row" colSpan={2} className={th}>
                    Moyenne générale pondérée
                  </th>
                  <td colSpan={2} className="px-3 py-2 text-base font-bold text-indigo-900">
                    {moyenne === null ? "—" : `${formaterNombre(moyenne)} / 100`}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-slate-700">
          Moyenne = somme (note × coefficient) ÷ somme des coefficients.
        </p>
      </section>
    </div>
  );
}
