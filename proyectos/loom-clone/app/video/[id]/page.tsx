"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getRecording, updateTitle, saveRecording, type Recording } from "@/lib/storage";

// Recorta el video re-grabando desde `start` hasta `end` (client-side, sin ffmpeg).
async function trimRecording(blob: Blob, start: number, end: number): Promise<Blob> {
  const video = document.createElement("video");
  video.src = URL.createObjectURL(blob);
  video.muted = true;
  await new Promise<void>((res) => { video.onloadedmetadata = () => res(); });
  video.currentTime = start;
  await new Promise<void>((res) => { video.onseeked = () => res(); });

  const stream = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream?.();
  if (!stream) throw new Error("captureStream no soportado en este navegador");

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";
  const rec = new MediaRecorder(stream, { mimeType });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
  const stopped = new Promise<void>((res) => { rec.onstop = () => res(); });

  rec.start();
  await video.play();
  await new Promise<void>((res) => {
    const check = () => {
      if (video.currentTime >= end || video.ended) {
        video.pause();
        res();
      } else {
        requestAnimationFrame(check);
      }
    };
    check();
  });
  rec.stop();
  await stopped;
  URL.revokeObjectURL(video.src);
  return new Blob(chunks, { type: mimeType });
}

export default function VideoPage() {
  const params = useParams<{ id: string }>();
  const [rec, setRec] = useState<Recording | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [trimming, setTrimming] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let objectUrl: string | null = null;
    getRecording(params.id).then((r) => {
      if (!r) {
        setNotFound(true);
        return;
      }
      setRec(r);
      setTitle(r.title);
      setTrimEnd(r.durationSec || 0);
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

  async function exportTrim() {
    if (!rec) return;
    if (trimEnd <= trimStart) {
      alert("El final debe ser mayor que el inicio.");
      return;
    }
    setExporting(true);
    try {
      const trimmed = await trimRecording(rec.blob, trimStart, trimEnd);
      const id = crypto.randomUUID();
      await saveRecording({
        id,
        title: `${rec.title} (recorte)`,
        durationSec: Math.round(trimEnd - trimStart),
        createdAt: Date.now(),
        mimeType: trimmed.type,
        blob: trimmed,
        thumbnail: rec.thumbnail,
      });
      window.location.href = `/video/${id}`;
    } catch (e) {
      alert("No se pudo recortar: " + (e as Error).message);
    } finally {
      setExporting(false);
    }
  }

  const fmt = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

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
        <button className="btn secondary" onClick={() => setTrimming((v) => !v)}>✂️ Editar (recortar)</button>
        <Link href="/library" className="btn secondary">← Biblioteca</Link>
      </div>

      {trimming && (
        <div className="card mt">
          <strong>✂️ Recortar video</strong>
          <p className="muted mt">Elegí el tramo que querés conservar y exportá un video nuevo.</p>
          <div className="mt">
            <label className="muted">Inicio: {fmt(trimStart)}</label>
            <input
              type="range" min={0} max={rec.durationSec} step={1} value={trimStart}
              onChange={(e) => setTrimStart(Math.min(Number(e.target.value), trimEnd))}
              style={{ width: "100%" }}
            />
          </div>
          <div className="mt">
            <label className="muted">Final: {fmt(trimEnd)}</label>
            <input
              type="range" min={0} max={rec.durationSec} step={1} value={trimEnd}
              onChange={(e) => setTrimEnd(Math.max(Number(e.target.value), trimStart))}
              style={{ width: "100%" }}
            />
          </div>
          <div className="row mt">
            <button className="btn" onClick={exportTrim} disabled={exporting}>
              {exporting ? "Exportando…" : "Exportar recorte"}
            </button>
            <span className="muted">Duración del recorte: {fmt(Math.max(0, trimEnd - trimStart))}</span>
          </div>
          <p className="notice mt">
            El recorte se genera en el navegador (sin subir nada) re-grabando el tramo elegido.
            Se guarda como un video nuevo en tu biblioteca.
          </p>
        </div>
      )}

      <p className="notice mt-lg">
        ⚠️ En este MVP el video vive solo en <strong>este navegador</strong> (IndexedDB),
        así que el link únicamente funciona acá. En la fase 2 (subida a la nube) el
        link va a ser público y abrible desde cualquier lado — como Loom.
      </p>
    </main>
  );
}
