// Date du jour au format AAAA-MM-JJ (heure locale, pas UTC)
export function aujourdhui() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// "2026-11-24" -> "24/11/2026"
export function formaterDate(iso) {
  if (!iso) return "";
  const [annee, mois, jour] = iso.split("-");
  return `${jour}/${mois}/${annee}`;
}

// 75 -> "75", 71.6 -> "71,6"
export function formaterNombre(n) {
  return Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}
