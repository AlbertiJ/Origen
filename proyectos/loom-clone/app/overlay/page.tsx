"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { saveRecording } from "@/lib/storage";

// Panel flotante (estilo Loom desktop): controles compactos de grabación.
// Graba la pantalla nativa (en Electron) + burbuja de cámara, compuestas en un
// canvas, y guarda en la biblioteca local. Pensado para una ventana chica,
// sin bordes, transparente y siempre encima.

type Phase = "idle" | "recording" | "paused" | "saving";

export default function OverlayPage() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [withCamera, setWithCamera] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamsRef = useRef<MediaStream[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rafRef = useRef<number | null>(null);

  // Fondo transparente solo en esta página (para que se vea solo la tarjeta).
  useEffect(() => {
    const prevHtml = document.documentElement.style.background;
    const prevBody = document.body.style.background;
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    return () => {
      document.documentElement.style.background = prevHtml;
      document.body.style.background = prevBody;
    };
  }, []);

  const cleanup = useCallback(() => {
    streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    streamsRef.current = [];
    if (timerRef.current) clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      streamsRef.current.push(screen);

      let cam: MediaStream | null = null;
      try {
        cam = await navigator.mediaDevices.getUserMedia({
          video: withCamera ? { width: 640, height: 480 } : false,
          audio: true,
        });
        streamsRef.current.push(cam);
      } catch {
        cam = null;
      }

      const screenVideo = document.createElement("video");
      screenVideo.srcObject = new MediaStream(screen.getVideoTracks());
      screenVideo.muted = true;
      await screenVideo.play();

      let camVideo: HTMLVideoElement | null = null;
      if (cam && cam.getVideoTracks().length > 0) {
        camVideo = document.createElement("video");
        camVideo.srcObject = new MediaStream(cam.getVideoTracks());
        camVideo.muted = true;
        await camVideo.play();
      }

      const w = screenVideo.videoWidth || 1280;
      const h = screenVideo.videoHeight || 720;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;

      const draw = () => {
        ctx.drawImage(screenVideo, 0, 0, w, h);
        if (camVideo && camVideo.videoWidth > 0) {
          const r = Math.round(h * 0.14);
          const cx = r + Math.round(w * 0.03);
          const cy = h - r - Math.round(h * 0.04);
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          const cs = Math.min(camVideo.videoWidth, camVideo.videoHeight);
          const sx = (camVideo.videoWidth - cs) / 2;
          const sy = (camVideo.videoHeight - cs) / 2;
          ctx.drawImage(camVideo, sx, sy, cs, cs, cx - r, cy - r, r * 2, r * 2);
          ctx.restore();
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.lineWidth = Math.max(3, r * 0.04);
          ctx.strokeStyle = "rgba(255,255,255,0.9)";
          ctx.stroke();
        }
        rafRef.current = requestAnimationFrame(draw);
      };
      draw();

      const canvasStream = canvas.captureStream(30);
      const mixed = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...screen.getAudioTracks(),
        ...(cam ? cam.getAudioTracks() : []),
      ]);

      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(mixed, { mimeType });
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        cleanup();
        setPhase("saving");
        const id = crypto.randomUUID();
        await saveRecording({
          id,
          title: `Grabación ${new Date().toLocaleString()}`,
          durationSec: elapsed,
          createdAt: Date.now(),
          mimeType: blob.type,
          blob,
        });
        // Abrí el video en una ventana normal (biblioteca/reproductor).
        window.open(`/video/${id}`, "_blank");
        setPhase("idle");
        setElapsed(0);
      };

      screen.getVideoTracks()[0].addEventListener("ended", () => {
        if (recorder.state !== "inactive") recorder.stop();
      });

      recorder.start();
      setPhase("recording");
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    } catch {
      setError("No se pudo iniciar. Revisá permisos de pantalla/cámara.");
      cleanup();
      setPhase("idle");
    }
  }, [withCamera, elapsed, cleanup]);

  const stop = useCallback(() => recorderRef.current?.stop(), []);

  // Abre la ventana de notas flotante (sigue mientras grabás; no se graba).
  const openNotes = useCallback(() => {
    window.open("/notes", "recoloom-notes", "width=400,height=440");
  }, []);

  const togglePause = useCallback(() => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === "recording") {
      rec.pause();
      if (timerRef.current) clearInterval(timerRef.current);
      setPhase("paused");
    } else if (rec.state === "paused") {
      rec.resume();
      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
      setPhase("recording");
    }
  }, []);

  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  return (
    <div className="overlay-root">
      <div className="overlay-card">
        {/* Header arrastrable (en Electron mueve la ventana). */}
        <div className="overlay-drag">
          <span className="brand">Reco<span>Loom</span></span>
        </div>

        {error && <p className="overlay-error">{error}</p>}

        {phase === "idle" && (
          <>
            <label className="overlay-toggle">
              <input type="checkbox" checked={withCamera} onChange={(e) => setWithCamera(e.target.checked)} />
              🎥 Cámara {withCamera ? "On" : "Off"}
            </label>
            <button className="overlay-rec" onClick={start}>● Grabar</button>
            <button className="overlay-ghost" onClick={openNotes}>📝 Notas</button>
            <a className="overlay-link" href="/library" target="_blank" rel="noreferrer">Abrir biblioteca →</a>
          </>
        )}

        {(phase === "recording" || phase === "paused") && (
          <>
            <div className="overlay-timer">
              <span className={phase === "recording" ? "recording-dot" : ""} />
              {phase === "paused" ? "En pausa" : "Grabando"} · {mmss}
            </div>
            <div className="overlay-actions">
              <button className="overlay-rec danger" onClick={stop}>■ Detener</button>
              <button className="overlay-ghost" onClick={togglePause}>
                {phase === "paused" ? "▶ Reanudar" : "⏸ Pausar"}
              </button>
              <button className="overlay-ghost" onClick={openNotes}>📝 Notas</button>
            </div>
          </>
        )}

        {phase === "saving" && <p className="overlay-timer">Guardando…</p>}
      </div>
    </div>
  );
}
