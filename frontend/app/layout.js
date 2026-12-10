import "./globals.css";

export const metadata = {
  title: "Gestion scolaire - Collège Horizon",
  description: "Gestion des classes, élèves, matières et notes",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
