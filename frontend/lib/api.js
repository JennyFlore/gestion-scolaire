// Tout ce qui parle à l'API FastAPI passe par ce fichier.
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// ----- Jeton JWT (gardé dans le navigateur) -----
export const getToken = () =>
  typeof window === "undefined" ? null : window.localStorage.getItem("token");
export const setToken = (jeton) => window.localStorage.setItem("token", jeton);
export const clearToken = () => window.localStorage.removeItem("token");

// Transforme l'erreur de l'API en message lisible
function lireDetail(detail) {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((e) => `${(e.loc || []).slice(1).join(".") || "champ"} : ${e.msg}`)
      .join(" ; ");
  }
  return "Une erreur est survenue.";
}

async function requete(chemin, { method = "GET", body, auth = true } = {}) {
  const entetes = {};
  if (body !== undefined) entetes["Content-Type"] = "application/json";
  const jeton = getToken();
  // Le jeton JWT part dans l'en-tête Authorization de chaque requête protégée
  if (auth && jeton) entetes.Authorization = `Bearer ${jeton}`;

  let reponse;
  try {
    reponse = await fetch(`${API_URL}${chemin}`, {
      method,
      headers: entetes,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      "Impossible de joindre le serveur. Vérifiez que le backend est démarré.",
      0
    );
  }

  // Jeton absent ou expiré : retour à la page de connexion
  if (reponse.status === 401 && auth) {
    clearToken();
    window.location.href = "/login";
    throw new ApiError("Session expirée, reconnectez-vous.", 401);
  }

  const donnees = reponse.status === 204 ? null : await reponse.json().catch(() => null);
  if (!reponse.ok) throw new ApiError(lireDetail(donnees?.detail), reponse.status);
  return { donnees, entetes: reponse.headers };
}

export async function api(chemin, options) {
  return (await requete(chemin, options)).donnees;
}

// Pour la liste des élèves : renvoie aussi le total (en-tête X-Total-Count)
export async function apiAvecTotal(chemin, options) {
  const { donnees, entetes } = await requete(chemin, options);
  return { donnees, total: Number(entetes.get("X-Total-Count") ?? donnees.length) };
}
