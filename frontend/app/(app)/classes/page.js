"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Field, btnDanger, btnPrimary, btnSecondary, btnSmall, carte, td, th } from "@/components/ui";
import { api } from "@/lib/api";

const VIDE = { nom: "", annee_scolaire: "2026-2027" };

export default function ClassesPage() {
  const [classes, setClasses] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [form, setForm] = useState(VIDE);
  const [editionId, setEditionId] = useState(null);
  const [erreurs, setErreurs] = useState({});
  const [succes, setSucces] = useState("");
  const [erreurGlobale, setErreurGlobale] = useState("");
  const premierChamp = useRef(null);

  const charger = useCallback(async () => {
    try {
      setClasses(await api("/classes"));
    } catch (e) {
      setErreurGlobale(e.message);
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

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
    if (!form.nom.trim()) err.nom = "Le nom de la classe est obligatoire.";
    if (!form.annee_scolaire.trim()) err.annee_scolaire = "L'année scolaire est obligatoire.";
    setErreurs(err);
    if (Object.keys(err).length) return;

    try {
      if (editionId) {
        await api(`/classes/${editionId}`, { method: "PUT", body: form });
        setSucces("Classe modifiée avec succès.");
      } else {
        await api("/classes", { method: "POST", body: form });
        setSucces("Classe ajoutée avec succès.");
      }
      annuler();
      await charger();
    } catch (e2) {
      setErreurGlobale(e2.message);
    }
  }

  function modifier(c) {
    setEditionId(c.id);
    setForm({ nom: c.nom, annee_scolaire: c.annee_scolaire });
    setErreurs({});
    setSucces("");
    setErreurGlobale("");
    premierChamp.current?.focus();
  }

  async function supprimer(c) {
    if (!window.confirm(`Supprimer la classe « ${c.nom} » ?`)) return;
    setSucces("");
    setErreurGlobale("");
    try {
      await api(`/classes/${c.id}`, { method: "DELETE" });
      setSucces("Classe supprimée.");
      if (editionId === c.id) annuler();
      await charger();
    } catch (e) {
      setErreurGlobale(e.message);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Classes</h1>
      <Alert type="success">{succes}</Alert>
      <Alert>{erreurGlobale}</Alert>

      <section className={carte} aria-labelledby="titre-form">
        <h2 id="titre-form" className="mb-4 text-lg font-semibold">
          {editionId ? "Modifier la classe" : "Ajouter une classe"}
        </h2>
        <form onSubmit={soumettre} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field
            id="nom"
            label="Nom (ex. 7e année A)"
            required
            ref={premierChamp}
            value={form.nom}
            onChange={(e) => setForm({ ...form, nom: e.target.value })}
            error={erreurs.nom}
          />
          <Field
            id="annee"
            label="Année scolaire"
            required
            value={form.annee_scolaire}
            onChange={(e) => setForm({ ...form, annee_scolaire: e.target.value })}
            error={erreurs.annee_scolaire}
          />
          <div className="flex gap-2 sm:col-span-2">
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
          Liste des classes
        </h2>
        {chargement ? (
          <p className="text-slate-700">Chargement…</p>
        ) : classes.length === 0 ? (
          <p className="text-slate-700">Aucune classe pour le moment.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] divide-y divide-slate-300">
              <caption className="sr-only">Liste des classes</caption>
              <thead>
                <tr>
                  <th scope="col" className={th}>Nom</th>
                  <th scope="col" className={th}>Année scolaire</th>
                  <th scope="col" className={th}>Élèves</th>
                  <th scope="col" className={th}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {classes.map((c) => (
                  <tr key={c.id}>
                    <td className={td}>{c.nom}</td>
                    <td className={td}>{c.annee_scolaire}</td>
                    <td className={td}>{c.nb_eleves}</td>
                    <td className={`${td} space-x-2`}>
                      <button type="button" className={btnSmall} onClick={() => modifier(c)}>
                        Modifier<span className="sr-only"> {c.nom}</span>
                      </button>
                      <button type="button" className={btnDanger} onClick={() => supprimer(c)}>
                        Supprimer<span className="sr-only"> {c.nom}</span>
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
