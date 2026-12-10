"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Field, btnDanger, btnPrimary, btnSecondary, btnSmall, carte, td, th } from "@/components/ui";
import { api } from "@/lib/api";
import { formaterNombre } from "@/lib/format";

const VIDE = { nom: "", coefficient: "" };

export default function MatieresPage() {
  const [matieres, setMatieres] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [form, setForm] = useState(VIDE);
  const [editionId, setEditionId] = useState(null);
  const [erreurs, setErreurs] = useState({});
  const [succes, setSucces] = useState("");
  const [erreurGlobale, setErreurGlobale] = useState("");
  const premierChamp = useRef(null);

  const charger = useCallback(async () => {
    try {
      setMatieres(await api("/matieres"));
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

    const coefficient = Number(String(form.coefficient).replace(",", "."));
    const err = {};
    if (!form.nom.trim()) err.nom = "Le nom de la matière est obligatoire.";
    if (form.coefficient === "" || Number.isNaN(coefficient)) err.coefficient = "Le coefficient est obligatoire (un nombre).";
    else if (coefficient <= 0) err.coefficient = "Le coefficient doit être supérieur à 0.";
    else if (coefficient > 20) err.coefficient = "Le coefficient ne peut pas dépasser 20.";
    setErreurs(err);
    if (Object.keys(err).length) return;

    const corps = { nom: form.nom.trim(), coefficient };
    try {
      if (editionId) {
        await api(`/matieres/${editionId}`, { method: "PUT", body: corps });
        setSucces("Matière modifiée avec succès.");
      } else {
        await api("/matieres", { method: "POST", body: corps });
        setSucces("Matière ajoutée avec succès.");
      }
      annuler();
      await charger();
    } catch (e2) {
      setErreurGlobale(e2.message);
    }
  }

  function modifier(m) {
    setEditionId(m.id);
    setForm({ nom: m.nom, coefficient: String(m.coefficient) });
    setErreurs({});
    setSucces("");
    setErreurGlobale("");
    premierChamp.current?.focus();
  }

  async function supprimer(m) {
    if (!window.confirm(`Supprimer la matière « ${m.nom} » ?`)) return;
    setSucces("");
    setErreurGlobale("");
    try {
      await api(`/matieres/${m.id}`, { method: "DELETE" });
      setSucces("Matière supprimée.");
      if (editionId === m.id) annuler();
      await charger();
    } catch (e) {
      setErreurGlobale(e.message);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Matières</h1>
      <Alert type="success">{succes}</Alert>
      <Alert>{erreurGlobale}</Alert>

      <section className={carte} aria-labelledby="titre-form">
        <h2 id="titre-form" className="mb-4 text-lg font-semibold">
          {editionId ? "Modifier la matière" : "Ajouter une matière"}
        </h2>
        <form onSubmit={soumettre} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field
            id="nom"
            label="Nom (ex. Mathématiques)"
            required
            ref={premierChamp}
            value={form.nom}
            onChange={(e) => setForm({ ...form, nom: e.target.value })}
            error={erreurs.nom}
          />
          <Field
            id="coefficient"
            label="Coefficient (ex. 3)"
            required
            type="number"
            step="any"
            min="0"
            value={form.coefficient}
            onChange={(e) => setForm({ ...form, coefficient: e.target.value })}
            error={erreurs.coefficient}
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
          Liste des matières
        </h2>
        {chargement ? (
          <p className="text-slate-700">Chargement…</p>
        ) : matieres.length === 0 ? (
          <p className="text-slate-700">Aucune matière pour le moment.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] divide-y divide-slate-300">
              <caption className="sr-only">Liste des matières</caption>
              <thead>
                <tr>
                  <th scope="col" className={th}>Nom</th>
                  <th scope="col" className={th}>Coefficient</th>
                  <th scope="col" className={th}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {matieres.map((m) => (
                  <tr key={m.id}>
                    <td className={td}>{m.nom}</td>
                    <td className={td}>{formaterNombre(m.coefficient)}</td>
                    <td className={`${td} space-x-2`}>
                      <button type="button" className={btnSmall} onClick={() => modifier(m)}>
                        Modifier<span className="sr-only"> {m.nom}</span>
                      </button>
                      <button type="button" className={btnDanger} onClick={() => supprimer(m)}>
                        Supprimer<span className="sr-only"> {m.nom}</span>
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
