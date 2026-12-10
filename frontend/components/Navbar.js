"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { clearToken } from "@/lib/api";

const LIENS = [
  ["/dashboard", "Tableau de bord"],
  ["/classes", "Classes"],
  ["/eleves", "Élèves"],
  ["/matieres", "Matières"],
  ["/notes", "Notes"],
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);

  function deconnecter() {
    clearToken();
    router.replace("/login");
  }

  return (
    <header className="bg-indigo-900 text-white print:hidden">
      <nav aria-label="Navigation principale" className="mx-auto max-w-6xl px-4">
        <div className="flex items-center justify-between py-3">
          <span className="text-base font-bold">Collège Horizon</span>
          {/* Bouton du menu sur téléphone */}
          <button
            type="button"
            className="rounded-md border border-white px-3 py-1 text-sm md:hidden"
            aria-expanded={ouvert}
            aria-controls="menu-principal"
            onClick={() => setOuvert(!ouvert)}
          >
            {ouvert ? "Fermer le menu" : "Menu"}
          </button>
        </div>
        <ul
          id="menu-principal"
          className={`${ouvert ? "flex" : "hidden"} flex-col gap-1 pb-3 md:flex md:flex-row md:items-center`}
        >
          {LIENS.map(([href, texte]) => {
            const actif = pathname === href || pathname.startsWith(href + "/");
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={actif ? "page" : undefined}
                  onClick={() => setOuvert(false)}
                  className={`block rounded-md px-3 py-2 text-sm font-medium ${
                    actif ? "bg-white text-indigo-900" : "text-white hover:bg-indigo-800"
                  }`}
                >
                  {texte}
                </Link>
              </li>
            );
          })}
          <li className="md:ml-auto">
            <button
              type="button"
              onClick={deconnecter}
              className="block w-full rounded-md border border-white px-3 py-2 text-left text-sm font-medium hover:bg-indigo-800 md:w-auto"
            >
              Se déconnecter
            </button>
          </li>
        </ul>
      </nav>
    </header>
  );
}
