"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { getToken } from "@/lib/api";

// Cadre commun de toutes les pages protégées : sans jeton, retour à /login.
export default function AppLayout({ children }) {
  const router = useRouter();
  const [pret, setPret] = useState(false);

  useEffect(() => {
    if (!getToken()) router.replace("/login");
    else setPret(true);
  }, [router]);

  if (!pret) return null;

  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:rounded-md focus:bg-white focus:px-3 focus:py-2"
      >
        Aller au contenu
      </a>
      <Navbar />
      <main id="contenu" className="mx-auto max-w-6xl px-4 py-6">
        {children}
      </main>
    </>
  );
}
