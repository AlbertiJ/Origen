"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { listRecordings, deleteRecording, type Recording } from "@/lib/storage";

export default function LibraryPage() {
  const [items, setItems] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  async function refresh() {
    setItems(await listRecordings());
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function onDelete(id: string) {
    if (!confirm("¿Borrar esta grabación? No se puede deshacer.")) return;
    await deleteRecording(id);
    refresh();
  }

  const filtered = useMemo(
    () => items.filter((r) => r.title.toLowerCase().includes(query.toLowerCase())),
    [items, query]
  );

  if (loading) return <main className="container"><p className="muted">Cargando…</p></main>;

  return (
    <main className="container">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>Biblioteca</h1>
        <Link href="/record" className="btn">● Grabar</Link>
      </div>

      {items.length > 0 && (
        <input
          className="mt"
          placeholder="Buscar por título…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            width: "100%",
            padding: "10px 14px",
            borderRadius: "var(--radius)",
            border: "1px solid var(--border)",
            background: "var(--surface)",
            color: "var(--text)",
          }}
        />
      )}

      {items.length === 0 ? (
        <div className="card mt">
          <p className="muted">Todavía no hay grabaciones. Hacé tu primera 🎬</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt">
          <p className="muted">Nada coincide con “{query}”.</p>
        </div>
      ) : (
        <div className="grid mt">
          {filtered.map((r) => (
            <div key={r.id} className="card video-card">
              <Link href={`/video/${r.id}`}>
                {r.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.thumbnail} alt={r.title} className="thumb" style={{ objectFit: "cover" }} />
                ) : (
                  <div className="thumb" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span style={{ fontSize: 40 }}>▶</span>
                  </div>
                )}
              </Link>
              <div className="mt">
                <Link href={`/video/${r.id}`}><strong>{r.title}</strong></Link>
                <div className="muted">
                  {Math.floor(r.durationSec / 60)}:{String(r.durationSec % 60).padStart(2, "0")} min ·{" "}
                  {new Date(r.createdAt).toLocaleDateString()}
                </div>
                <div className="row mt">
                  <button className="btn danger" onClick={() => onDelete(r.id)}>Borrar</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
