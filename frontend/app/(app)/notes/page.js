"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Field, SelectField, btnDanger, btnPrimary, btnSecondary, btnSmall, carte, td, th } from "@/components/ui";
import { api, apiAvecTotal } from "@/lib/api";
import { aujourdhui, formaterDate, formaterNombre } from "@/lib/format";

const videForm = () => ({ eleve_id: "", matiere_id: "", valeur: "", date: aujourdhui() });

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [eleves, setEleves] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [filtreEleve, setFiltreEleve] = useState("");

  const [form, setForm] = useState(videForm);
  const [editionId, setEditionId] = useState(null);
  const [erreurs, setErreurs] = useState({});
  const [succes, setSucces] = useState("");
  const [erreurGlobale, setErreurGlobale] = useState("");
  const premierChamp = useRef(null);

  // Listes déroulantes : tous les élèves (jusqu'à 500) et toutes les matières
  useEffect(() => {
    Promise.all([apiAvecTotal("/eleves?limit=500"), api("/matieres")])
      .then(([e, m]) => {
        setEleves(e.donnees);
        setMatieres(m);
      })
      .catch((e) => setErreurGlobale(e.message));
  }, []);

  const charger = useCallback(async () => {
    try {
      setNotes(await api(filtreEleve ? `/notes?eleve_id=${filtreEleve}` : "/notes"));
    } catch (e) {
      setErreurGlobale(e.message);
    } finally {
      setChargement(false);
    }
  }, [filtreEleve]);

  useEffect(() => {
    charger();
  }, [charger]);

  function annuler() {
    setForm(videForm());
    setEditionId(null);
    setErreurs({});
  }

  async function soumettre(e) {
    e.preventDefault();
    setSucces("");
    setErreurGlobale("");

    const valeur = Number(String(form.valeur).replace(",", "."));
    const err = {};
    if (!form.eleve_id) err.eleve_id = "Choisissez un élève.";
    if (!form.matiere_id) err.matiere_id = "Choisissez une matière.";
    if (form.valeur === "" || Number.isNaN(valeur)) err.valeur = "La note est obligatoire (un nombre).";
    else if (valeur < 0 || valeur > 100) err.valeur = "La note doit être comprise entre 0 et 100.";
    if (!form.date) err.date = "La date est obligatoire.";
    setErreurs(err);
    if (Object.keys(err).length) return;

    const corps = {
      eleve_id: Number(form.eleve_id),
      matiere_id: Number(form.matiere_id),
      valeur,
      date: form.date,
    };
    try {
      if (editionId) {
        await api(`/notes/${editionId}`, { method: "PUT", body: corps });
        setSucces("Note modifiée avec succès.");
        annuler();
      } else {
        await api("/notes", { method: "POST", body: corps });
        setSucces("Note enregistrée avec succès.");
        // On garde l'élève et la date pour saisir la matière suivante plus vite
        setForm({ ...videForm(), eleve_id: form.eleve_id, date: form.date });
        setErreurs({});
      }
      await charger();
    } catch (e2) {
      setErreurGlobale(e2.message);
    }
  }

  function modifier(n) {
    setEditionId(n.id);
    setForm({
      eleve_id: String(n.eleve_id),
      matiere_id: String(n.matiere_id),
      valeur: String(n.valeur),
      date: n.date,
    });
    setErreurs({});
    setSucces("");
    setErreurGlobale("");
    premierChamp.current?.focus();
  }

  async function supprimer(n) {
    if (!window.confirm(`Supprimer la note de ${n.eleve_nom} en ${n.matiere_nom} ?`)) return;
    setSucces("");
    setErreurGlobale("");
    try {
      await api(`/notes/${n.id}`, { method: "DELETE" });
      setSucces("Note supprimée.");
      if (editionId === n.id) annuler();
      await charger();
    } catch (e) {
      setErreurGlobale(e.message);
    }
  }

  const manque = eleves.length === 0 || matieres.length === 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Notes</h1>
      <Alert type="success">{succes}</Alert>
      <Alert>{erreurGlobale}</Alert>

      <section className={carte} aria-labelledby="titre-form">
        <h2 id="titre-form" className="mb-4 text-lg font-semibold">
          {editionId ? "Modifier la note" : "Saisir une note"}
        </h2>
        {manque && (
          <p className="mb-4 text-sm text-slate-800">
            Il faut au moins un élève et une matière pour saisir une note :{" "}
            <Link href="/eleves" className="font-semibold text-indigo-800 underline">
              élèves
            </Link>{" "}
            ·{" "}
            <Link href="/matieres" className="font-semibold text-indigo-800 underline">
              matières
            </Link>
            .
          </p>
        )}
        <form onSubmit={soumettre} noValidate className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SelectField
            id="eleve"
            label="Élève"
            required
            ref={premierChamp}
            value={form.eleve_id}
            onChange={(e) => setForm({ ...form, eleve_id: e.target.value })}
            error={erreurs.eleve_id}
          >
            <option value="">— Choisir —</option>
            {eleves.map((el) => (
              <option key={el.id} value={el.id}>
                {el.nom} {el.prenom} ({el.matricule})
              </option>
            ))}
          </SelectField>
          <SelectField
            id="matiere"
            label="Matière"
            required
            value={form.matiere_id}
            onChange={(e) => setForm({ ...form, matiere_id: e.target.value })}
            error={erreurs.matiere_id}
          >
            <option value="">— Choisir —</option>
            {matieres.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nom} (coef. {formaterNombre(m.coefficient)})
              </option>
            ))}
          </SelectField>
          <Field
            id="valeur"
            label="Note (sur 100)"
            required
            type="number"
            step="any"
            min="0"
            max="100"
            value={form.valeur}
            onChange={(e) => setForm({ ...form, valeur: e.target.value })}
            error={erreurs.valeur}
          />
          <Field
            id="date"
            label="Date"
            required
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            error={erreurs.date}
          />
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
            <button type="submit" className={btnPrimary}>
              {editionId ? "Enregistrer" : "Ajouter la note"}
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
          Notes enregistrées
        </h2>
        <SelectField
          id="filtre-eleve"
          label="Afficher les notes d'un seul élève"
          className="mb-4 sm:max-w-md"
          value={filtreEleve}
          onChange={(e) => setFiltreEleve(e.target.value)}
        >
          <option value="">Tous les élèves</option>
          {eleves.map((el) => (
            <option key={el.id} value={el.id}>
              {el.nom} {el.prenom}
            </option>
          ))}
        </SelectField>

        {chargement ? (
          <p className="text-slate-700">Chargement…</p>
        ) : notes.length === 0 ? (
          <p className="text-slate-700">Aucune note enregistrée.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] divide-y divide-slate-300">
              <caption className="sr-only">Notes enregistrées</caption>
              <thead>
                <tr>
                  <th scope="col" className={th}>Élève</th>
                  <th scope="col" className={th}>Matière</th>
                  <th scope="col" className={th}>Note (sur 100)</th>
                  <th scope="col" className={th}>Date</th>
                  <th scope="col" className={th}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {notes.map((n) => (
                  <tr key={n.id}>
                    <td className={td}>{n.eleve_nom}</td>
                    <td className={td}>{n.matiere_nom}</td>
                    <td className={td}>{formaterNombre(n.valeur)}</td>
                    <td className={td}>{formaterDate(n.date)}</td>
                    <td className={`${td} space-x-2 whitespace-nowrap`}>
                      <button type="button" className={btnSmall} onClick={() => modifier(n)}>
                        Modifier<span className="sr-only"> la note de {n.eleve_nom} en {n.matiere_nom}</span>
                      </button>
                      <button type="button" className={btnDanger} onClick={() => supprimer(n)}>
                        Supprimer<span className="sr-only"> la note de {n.eleve_nom} en {n.matiere_nom}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
