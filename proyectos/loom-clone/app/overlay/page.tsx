"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { saveRecording } from "@/lib/storage";

// Panel flotante (estilo Loom desktop): controles compactos de grabación.
// Graba la pantalla nativa (en Electron) + burbuja de cámara, compuestas en un
// canvas, y guarda en la biblioteca local. Pensado para una ventana chica,
// sin bordes, transparente y siempre encima.
//
// Cámara/mic: se abre UNA sola vez (stream compartido) y se usa tanto para el
// preview en vivo del panel como para componer la burbuja y el audio de mic.
// Así evitamos el error "device busy" de abrir la cámara dos veces.

type Phase = "idle" | "recording" | "paused" | "saving";

export default function OverlayPage() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [withCamera, setWithCamera] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0); // 0..1, para el medidor de mic

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recStreamsRef = useRef<MediaStream[]>([]); // pantalla + canvas (se cortan al parar)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rafRef = useRef<number | null>(null);

  // Cámara/mic compartidos (persisten entre grabaciones, para el preview).
  const camStreamRef = useRef<MediaStream | null>(null);
  const previewRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micRafRef = useRef<number | null>(null);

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

  // Medidor de nivel de micrófono (RMS del audio en vivo).
  const startMicMeter = useCallback((stream: MediaStream) => {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        setMicLevel(Math.min(1, Math.sqrt(sum / data.length) * 3));
        micRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      /* el medidor es opcional */
    }
  }, []);

  const stopMicMeter = useCallback(() => {
    if (micRafRef.current) cancelAnimationFrame(micRafRef.current);
    micRafRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    setMicLevel(0);
  }, []);

  const stopCam = useCallback(() => {
    stopMicMeter();
    camStreamRef.current?.getTracks().forEach((t) => t.stop());
    camStreamRef.current = null;
    if (previewRef.current) previewRef.current.srcObject = null;
  }, [stopMicMeter]);

  // Abre (o cierra) el stream de cámara/mic compartido según el toggle.
  useEffect(() => {
    let cancelled = false;
    async function openCam() {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480 },
          audio: true,
        });
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        camStreamRef.current = s;
        if (previewRef.current) {
          previewRef.current.srcObject = new MediaStream(s.getVideoTracks());
          await previewRef.current.play().catch(() => {});
        }
        startMicMeter(s);
        setError(null);
      } catch {
        setError("No pude abrir cámara/micrófono. Revisá permisos de Windows.");
      }
    }

    if (withCamera && !camStreamRef.current) openCam();
    if (!withCamera && camStreamRef.current) stopCam();

    return () => { cancelled = true; };
  }, [withCamera, startMicMeter, stopCam]);

  // Al desmontar, soltá todo.
  useEffect(() => () => stopCam(), [stopCam]);

  const cleanupRecording = useCallback(() => {
    recStreamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    recStreamsRef.current = [];
    if (timerRef.current) clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      recStreamsRef.current.push(screen);

      const screenVideo = document.createElement("video");
      screenVideo.srcObject = new MediaStream(screen.getVideoTracks());
      screenVideo.muted = true;
      await screenVideo.play();

      // Reusamos el stream de cámara ya abierto (preview) para la burbuja.
      const cam = withCamera ? camStreamRef.current : null;
      const camVideo = cam ? previewRef.current : null;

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
      recStreamsRef.current.push(canvasStream);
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
        cleanupRecording();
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
      cleanupRecording();
      setPhase("idle");
    }
  }, [withCamera, elapsed, cleanupRecording]);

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
  const showPreview = withCamera && (phase === "idle" || phase === "recording" || phase === "paused");

  return (
    <div className="overlay-root">
      <div className="overlay-card">
        {/* Header arrastrable (en Electron mueve la ventana). */}
        <div className="overlay-drag">
          <span className="brand">Reco<span>Loom</span></span>
        </div>

        {/* Preview en vivo de la cámara (burbuja circular) + medidor de mic. */}
        <div className="overlay-preview" style={{ display: showPreview ? "flex" : "none" }}>
          <video ref={previewRef} className="overlay-bubble" muted playsInline />
          <div className="overlay-mic" title="Nivel de micrófono">
            <span>🎤</span>
            <div className="overlay-mic-bar">
              <div className="overlay-mic-fill" style={{ width: `${Math.round(micLevel * 100)}%` }} />
            </div>
          </div>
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
