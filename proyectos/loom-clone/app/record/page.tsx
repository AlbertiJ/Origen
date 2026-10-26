"use client";

import { useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { saveRecording } from "@/lib/storage";

type Phase = "idle" | "recording" | "preview" | "saving";

// Extrae un frame del video como miniatura (data URL). Best-effort.
function captureThumbnail(blob: Blob): Promise<string | undefined> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.muted = true;
    video.src = URL.createObjectURL(blob);
    video.onloadeddata = () => {
      video.currentTime = Math.min(1, (video.duration || 2) / 2);
    };
    video.onseeked = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 320;
        canvas.height = Math.round((320 * video.videoHeight) / video.videoWidth) || 180;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(undefined);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const url = canvas.toDataURL("image/jpeg", 0.6);
        URL.revokeObjectURL(video.src);
        resolve(url);
      } catch {
        resolve(undefined);
      }
    };
    video.onerror = () => resolve(undefined);
  });
}

export default function RecordPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const blobRef = useRef<Blob | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      // Pide al navegador capturar la pantalla (+ audio del sistema si se puede).
      const display = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      // Intenta sumar el micrófono (opcional).
      let stream = display;
      try {
        const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream = new MediaStream([
          ...display.getVideoTracks(),
          ...display.getAudioTracks(),
          ...mic.getAudioTracks(),
        ]);
      } catch {
        // Sin micrófono: seguimos solo con la pantalla.
      }

      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        blobRef.current = blob;
        setPreviewUrl(URL.createObjectURL(blob));
        setPhase("preview");
        stopTracks();
      };

      // Si el usuario corta la compartición desde el navegador, frenamos.
      display.getVideoTracks()[0].addEventListener("ended", () => {
        if (recorder.state !== "inactive") recorder.stop();
      });

      recorder.start();
      setPhase("recording");
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    } catch (err) {
      setError(
        "No se pudo iniciar la grabación. Revisá los permisos de pantalla. " +
          "Recordá que esto necesita HTTPS o localhost."
      );
      setPhase("idle");
    }
  }, [stopTracks]);

  const stop = useCallback(() => {
    recorderRef.current?.stop();
  }, []);

  const save = useCallback(async () => {
    if (!blobRef.current) return;
    setPhase("saving");
    const id = crypto.randomUUID();
    const thumbnail = await captureThumbnail(blobRef.current).catch(() => undefined);
    await saveRecording({
      id,
      title: `Grabación ${new Date().toLocaleString()}`,
      durationSec: elapsed,
      createdAt: Date.now(),
      mimeType: blobRef.current.type,
      blob: blobRef.current,
      thumbnail,
    });
    router.push(`/video/${id}`);
  }, [elapsed, router]);

  const discard = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    blobRef.current = null;
    setPhase("idle");
  }, [previewUrl]);

  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(
    elapsed % 60
  ).padStart(2, "0")}`;

  return (
    <main className="container">
      <h1>Grabar pantalla</h1>

      {error && <p className="notice mt" style={{ borderLeftColor: "var(--danger)" }}>{error}</p>}

      {phase === "idle" && (
        <div className="card mt">
          <p className="muted">
            Al grabar, el navegador te va a preguntar qué querés compartir
            (toda la pantalla, una ventana o una pestaña).
          </p>
          <div className="mt">
            <button className="btn" onClick={start}>● Empezar a grabar</button>
          </div>
        </div>
      )}

      {phase === "recording" && (
        <div className="card mt">
          <div className="row">
            <span className="recording-dot" />
            <strong>Grabando…</strong>
            <span className="badge">{mmss}</span>
          </div>
          <div className="mt">
            <button className="btn danger" onClick={stop}>■ Detener</button>
          </div>
        </div>
      )}

      {phase === "preview" && previewUrl && (
        <div className="card mt">
          <strong>Vista previa</strong>
          <video src={previewUrl} controls className="mt" style={{ width: "100%", borderRadius: 8 }} />
          <div className="row mt">
            <button className="btn" onClick={save}>Guardar en biblioteca</button>
            <a className="btn secondary" href={previewUrl} download="grabacion.webm">Descargar</a>
            <button className="btn danger" onClick={discard}>Descartar</button>
          </div>
        </div>
      )}

      {phase === "saving" && <p className="notice mt">Guardando…</p>}
    </main>
  );
}
