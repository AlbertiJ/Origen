"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getRecording, updateTitle, type Recording } from "@/lib/storage";

export default function VideoPage() {
  const params = useParams<{ id: string }>();
  const [rec, setRec] = useState<Recording | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");

  useEffect(() => {
    let objectUrl: string | null = null;
    getRecording(params.id).then((r) => {
      if (!r) {
        setNotFound(true);
        return;
      }
      setRec(r);
      setTitle(r.title);
      objectUrl = URL.createObjectURL(r.blob);
      setUrl(objectUrl);
    });
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [params.id]);

  function copyLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function saveTitle() {
    const clean = title.trim() || "Grabación sin título";
    await updateTitle(params.id, clean);
    setTitle(clean);
    if (rec) setRec({ ...rec, title: clean });
    setEditing(false);
  }

  if (notFound) {
    return (
      <main className="container">
        <p className="notice">No se encontró esta grabación en este navegador.</p>
        <Link href="/library" className="btn secondary mt">← Volver a la biblioteca</Link>
      </main>
    );
  }

  if (!rec || !url) return <main className="container"><p className="muted">Cargando…</p></main>;

  return (
    <main className="container">
      {editing ? (
        <div className="row">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{
              flex: 1,
              padding: "10px 14px",
              borderRadius: "var(--radius)",
              border: "1px solid var(--border)",
              background: "var(--surface)",
              color: "var(--text)",
              fontSize: "1.2rem",
            }}
          />
          <button className="btn" onClick={saveTitle}>Guardar</button>
          <button className="btn secondary" onClick={() => { setTitle(rec.title); setEditing(false); }}>Cancelar</button>
        </div>
      ) : (
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h1>{rec.title}</h1>
          <button className="btn secondary" onClick={() => setEditing(true)}>✏️ Editar título</button>
        </div>
      )}
      <video src={url} controls autoPlay className="mt" style={{ width: "100%", borderRadius: 8 }} />

      <div className="row mt">
        <button className="btn" onClick={copyLink}>
          {copied ? "¡Link copiado!" : "🔗 Copiar link"}
        </button>
        <a className="btn secondary" href={url} download={`${rec.title}.webm`}>Descargar</a>
        <Link href="/library" className="btn secondary">← Biblioteca</Link>
      </div>

      <p className="notice mt-lg">
        ⚠️ En este MVP el video vive solo en <strong>este navegador</strong> (IndexedDB),
        así que el link únicamente funciona acá. En la fase 2 (subida a la nube) el
        link va a ser público y abrible desde cualquier lado — como Loom.
      </p>
    </main>
  );
}
