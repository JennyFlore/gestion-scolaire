"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Field, SelectField, btnDanger, btnPrimary, btnSecondary, btnSmall, carte, td, th } from "@/components/ui";
import { api, apiAvecTotal } from "@/lib/api";
import { aujourdhui, formaterDate } from "@/lib/format";

const PAR_PAGE = 10;
const VIDE = { matricule: "", nom: "", prenom: "", date_naissance: "", sexe: "", classe_id: "" };

export default function ElevesPage() {
  const [eleves, setEleves] = useState([]);
  const [total, setTotal] = useState(0);
  const [classes, setClasses] = useState([]);
  const [chargement, setChargement] = useState(true);

  // Filtres et pagination
  const [page, setPage] = useState(1);
  const [filtreClasse, setFiltreClasse] = useState("");
  const [recherche, setRecherche] = useState("");
  const [q, setQ] = useState("");

  // Formulaire
  const [form, setForm] = useState(VIDE);
  const [editionId, setEditionId] = useState(null);
  const [erreurs, setErreurs] = useState({});
  const [succes, setSucces] = useState("");
  const [erreurGlobale, setErreurGlobale] = useState("");
  const premierChamp = useRef(null);

  // Les classes servent au filtre et au formulaire
  useEffect(() => {
    api("/classes")
      .then(setClasses)
      .catch((e) => setErreurGlobale(e.message));
  }, []);

  // Recherche par nom : on attend 300 ms après la dernière frappe
  useEffect(() => {
    const minuteur = setTimeout(() => {
      setQ(recherche.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(minuteur);
  }, [recherche]);

  const charger = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: String(PAR_PAGE) });
    if (filtreClasse) params.set("classe_id", filtreClasse);
    if (q) params.set("q", q);
    try {
      const { donnees, total: nb } = await apiAvecTotal(`/eleves?${params}`);
      // Dernier élève d'une page supprimé : on recule d'une page
      if (donnees.length === 0 && page > 1) {
        setPage(page - 1);
        return;
      }
      setEleves(donnees);
      setTotal(nb);
    } catch (e) {
      setErreurGlobale(e.message);
    } finally {
      setChargement(false);
    }
  }, [page, filtreClasse, q]);

  useEffect(() => {
    charger();
  }, [charger]);

  const nbPages = Math.max(1, Math.ceil(total / PAR_PAGE));

  function annuler() {
    setForm(VIDE);
    setEditionId(null);
    setErreurs({});
  }

  async function soumettre(e) {
    e.preventDefault();
    setSucces("");
    setErreurGlobale("");

    const err = {};
    if (!form.matricule.trim()) err.matricule = "Le matricule est obligatoire.";
    if (!form.nom.trim()) err.nom = "Le nom est obligatoire.";
    if (!form.prenom.trim()) err.prenom = "Le prénom est obligatoire.";
    if (!form.date_naissance) err.date_naissance = "La date de naissance est obligatoire.";
    else if (form.date_naissance > aujourdhui()) err.date_naissance = "La date ne peut pas être dans le futur.";
    if (!form.sexe) err.sexe = "Choisissez le sexe.";
    if (!form.classe_id) err.classe_id = "Choisissez une classe.";
    setErreurs(err);
    if (Object.keys(err).length) return;

    const corps = {
      matricule: form.matricule.trim(),
      nom: form.nom.trim(),
      prenom: form.prenom.trim(),
      date_naissance: form.date_naissance,
      sexe: form.sexe,
      classe_id: Number(form.classe_id),
    };
    try {
      if (editionId) {
        await api(`/eleves/${editionId}`, { method: "PUT", body: corps });
        setSucces("Élève modifié avec succès.");
      } else {
        await api("/eleves", { method: "POST", body: corps });
        setSucces("Élève ajouté avec succès.");
      }
      annuler();
      await charger();
    } catch (e2) {
      setErreurGlobale(e2.message);
    }
  }

  function modifier(el) {
    setEditionId(el.id);
    setForm({
      matricule: el.matricule,
      nom: el.nom,
      prenom: el.prenom,
      date_naissance: el.date_naissance,
      sexe: el.sexe,
      classe_id: String(el.classe_id),
    });
    setErreurs({});
    setSucces("");
    setErreurGlobale("");
    premierChamp.current?.focus();
  }

  async function supprimer(el) {
    if (!window.confirm(`Supprimer l'élève ${el.prenom} ${el.nom} et toutes ses notes ?`)) return;
    setSucces("");
    setErreurGlobale("");
    try {
      await api(`/eleves/${el.id}`, { method: "DELETE" });
      setSucces("Élève supprimé.");
      if (editionId === el.id) annuler();
      await charger();
    } catch (e) {
      setErreurGlobale(e.message);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Élèves</h1>
      <Alert type="success">{succes}</Alert>
      <Alert>{erreurGlobale}</Alert>

      <section className={carte} aria-labelledby="titre-form">
        <h2 id="titre-form" className="mb-4 text-lg font-semibold">
          {editionId ? "Modifier l'élève" : "Ajouter un élève"}
        </h2>
        {classes.length === 0 && (
          <p className="mb-4 text-sm text-slate-800">
            Aucune classe n'existe encore.{" "}
            <Link href="/classes" className="font-semibold text-indigo-800 underline">
              Créez d'abord une classe
            </Link>
            .
          </p>
        )}
        <form onSubmit={soumettre} noValidate className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field
            id="matricule"
            label="Matricule"
            required
            ref={premierChamp}
            value={form.matricule}
            onChange={(e) => setForm({ ...form, matricule: e.target.value })}
            error={erreurs.matricule}
          />
          <Field
            id="nom"
            label="Nom"
            required
            value={form.nom}
            onChange={(e) => setForm({ ...form, nom: e.target.value })}
            error={erreurs.nom}
          />
          <Field
            id="prenom"
            label="Prénom"
            required
            value={form.prenom}
            onChange={(e) => setForm({ ...form, prenom: e.target.value })}
            error={erreurs.prenom}
          />
          <Field
            id="date-naissance"
            label="Date de naissance"
            type="date"
            required
            max={aujourdhui()}
            value={form.date_naissance}
            onChange={(e) => setForm({ ...form, date_naissance: e.target.value })}
            error={erreurs.date_naissance}
          />
          <SelectField
            id="sexe"
            label="Sexe"
            required
            value={form.sexe}
            onChange={(e) => setForm({ ...form, sexe: e.target.value })}
            error={erreurs.sexe}
          >
            <option value="">— Choisir —</option>
            <option value="F">Féminin</option>
            <option value="M">Masculin</option>
          </SelectField>
          <SelectField
            id="classe"
            label="Classe"
            required
            value={form.classe_id}
            onChange={(e) => setForm({ ...form, classe_id: e.target.value })}
            error={erreurs.classe_id}
          >
            <option value="">— Choisir —</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nom}
              </option>
            ))}
          </SelectField>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <button type="submit" className={btnPrimary}>
              {editionId ? "Enregistrer" : "Ajouter"}
            </button>
            {editionId && (
              <button type="button" className={btnSecondary} onClick={annuler}>
                Annuler
              </button>
            )}
          </div>
        </form>
      </section>

      <section className={carte} aria-labelledby="titre-liste">
        <h2 id="titre-liste" className="mb-4 text-lg font-semibold">
          Liste des élèves
        </h2>

        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          <Field
            id="recherche"
            label="Rechercher par nom, prénom ou matricule"
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
          <SelectField
            id="filtre-classe"
            label="Filtrer par classe"
            value={filtreClasse}
            onChange={(e) => {
              setFiltreClasse(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Toutes les classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nom}
              </option>
            ))}
          </SelectField>
        </div>

        {chargement ? (
          <p className="text-slate-700">Chargement…</p>
        ) : eleves.length === 0 ? (
          <p className="text-slate-700">Aucun élève trouvé.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] divide-y divide-slate-300">
              <caption className="sr-only">Liste des élèves</caption>
              <thead>
                <tr>
                  <th scope="col" className={th}>Matricule</th>
                  <th scope="col" className={th}>Nom</th>
                  <th scope="col" className={th}>Prénom</th>
                  <th scope="col" className={th}>Naissance</th>
                  <th scope="col" className={th}>Classe</th>
                  <th scope="col" className={th}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {eleves.map((el) => (
                  <tr key={el.id}>
                    <td className={td}>{el.matricule}</td>
                    <td className={td}>{el.nom}</td>
                    <td className={td}>{el.prenom}</td>
                    <td className={td}>{formaterDate(el.date_naissance)}</td>
                    <td className={td}>{el.classe_nom}</td>
                    <td className={`${td} space-x-2 whitespace-nowrap`}>
                      <Link href={`/eleves/${el.id}`} className={btnSmall}>
                        Relevé<span className="sr-only"> de {el.prenom} {el.nom}</span>
                      </Link>
                      <button type="button" className={btnSmall} onClick={() => modifier(el)}>
                        Modifier<span className="sr-only"> {el.prenom} {el.nom}</span>
                      </button>
                      <button type="button" className={btnDanger} onClick={() => supprimer(el)}>
                        Supprimer<span className="sr-only"> {el.prenom} {el.nom}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-between gap-2">
          <p className="text-sm text-slate-800" aria-live="polite">
            {total} élève(s) · page {page} sur {nbPages}
          </p>
          <div className="flex gap-2">
            <button type="button" className={btnSecondary} disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Précédent
            </button>
            <button type="button" className={btnSecondary} disabled={page >= nbPages} onClick={() => setPage(page + 1)}>
              Suivant
            </button>
          </div>
        </nav>
      </section>
    </div>
  );
}
