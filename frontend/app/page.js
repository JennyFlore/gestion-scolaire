import { redirect } from "next/navigation";

// La page d'accueil renvoie vers le tableau de bord
// (qui renvoie lui-même vers /login si l'on n'est pas connecté).
export default function Accueil() {
  redirect("/dashboard");
}
