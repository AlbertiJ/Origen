import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Loom Clone — MVP",
  description: "Grabador de pantalla clean-room (proyecto de aprendizaje).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <nav className="nav">
          <Link href="/" className="brand">
            Reco<span>Loom</span>
          </Link>
          <div>
            <Link href="/record">Grabar</Link>
            <Link href="/library">Biblioteca</Link>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
