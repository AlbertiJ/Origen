import Link from "next/link";

export default function Home() {
  return (
    <main className="container">
      <section className="hero">
        <h1>Grabá tu pantalla y compartí el link.</h1>
        <p>
          Un grabador de pantalla minimalista. Grabás, se guarda, y lo mirás
          cuando quieras. MVP de aprendizaje (clean-room, estilo Loom).
        </p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/record" className="btn">● Grabar ahora</Link>
          <Link href="/library" className="btn secondary">Ver biblioteca</Link>
        </div>
      </section>

      <section className="card">
        <strong>¿Qué anda en este MVP?</strong>
        <ul className="muted mt" style={{ paddingLeft: 20 }}>
          <li>Grabación de pantalla + audio en el navegador.</li>
          <li>Guardado local (IndexedDB) — no sube nada a internet todavía.</li>
          <li>Biblioteca, reproducción y descarga.</li>
        </ul>
        <p className="muted mt">
          Fase 2 (según <code>replica/architecture.md</code>): login, subida a la
          nube, links públicos reales, comentarios con timestamp y analíticas.
        </p>
      </section>
    </main>
  );
}
