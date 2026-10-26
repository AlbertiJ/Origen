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
  const [withCamera, setWithCamera] = useState(true);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamsRef = useRef<MediaStream[]>([]);
  const blobRef = useRef<Blob | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rafRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // Posición de la burbuja como fracción del canvas (centro). Arrastrable.
  const bubbleRef = useRef({ xFrac: 0.14, yFrac: 0.82 });
  const draggingRef = useRef(false);

  const cleanup = useCallback(() => {
    streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    streamsRef.current = [];
    if (timerRef.current) clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      // 1) Capturar la pantalla (+ audio del sistema si el navegador lo permite).
      const screen = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      streamsRef.current.push(screen);

      // 2) Cámara y micrófono (opcional).
      let cam: MediaStream | null = null;
      try {
        cam = await navigator.mediaDevices.getUserMedia({
          video: withCamera ? { width: 640, height: 480 } : false,
          audio: true,
        });
        streamsRef.current.push(cam);
      } catch {
        cam = null; // sin cámara/mic: seguimos solo con la pantalla
      }

      // Elementos <video> ocultos como fuente para el canvas.
      const screenVideo = document.createElement("video");
      screenVideo.srcObject = new MediaStream(screen.getVideoTracks());
      screenVideo.muted = true;
      await screenVideo.play();

      let camVideo: HTMLVideoElement | null = null;
      const camHasVideo = !!cam && cam.getVideoTracks().length > 0;
      if (camHasVideo) {
        camVideo = document.createElement("video");
        camVideo.srcObject = new MediaStream(cam!.getVideoTracks());
        camVideo.muted = true;
        await camVideo.play();
      }

      // 3) Canvas donde componemos pantalla + burbuja de cámara.
      const w = screenVideo.videoWidth || 1280;
      const h = screenVideo.videoHeight || 720;
      const canvas = canvasRef.current ?? document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;

      const draw = () => {
        ctx.drawImage(screenVideo, 0, 0, w, h);
        if (camVideo && camVideo.videoWidth > 0) {
          // Burbuja circular arrastrable (estilo Loom).
          const r = Math.round(h * 0.14);
          const cx = Math.min(Math.max(bubbleRef.current.xFrac * w, r), w - r);
          const cy = Math.min(Math.max(bubbleRef.current.yFrac * h, r), h - r);
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          // Recorte cuadrado centrado del video de cámara.
          const cs = Math.min(camVideo.videoWidth, camVideo.videoHeight);
          const sx = (camVideo.videoWidth - cs) / 2;
          const sy = (camVideo.videoHeight - cs) / 2;
          ctx.drawImage(camVideo, sx, sy, cs, cs, cx - r, cy - r, r * 2, r * 2);
          ctx.restore();
          // Aro blanco alrededor.
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.lineWidth = Math.max(3, r * 0.04);
          ctx.strokeStyle = "rgba(255,255,255,0.9)";
          ctx.stroke();
        }
        rafRef.current = requestAnimationFrame(draw);
      };
      draw();

      // 4) Stream final: video del canvas + todas las pistas de audio.
      const canvasStream = canvas.captureStream(30);
      const audioTracks = [
        ...screen.getAudioTracks(),
        ...(cam ? cam.getAudioTracks() : []),
      ];
      const mixed = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...audioTracks,
      ]);

      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(mixed, { mimeType });
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        blobRef.current = blob;
        setPreviewUrl(URL.createObjectURL(blob));
        setPhase("preview");
        cleanup();
      };

      // Si el usuario corta la compartición desde el navegador, frenamos.
      screen.getVideoTracks()[0].addEventListener("ended", () => {
        if (recorder.state !== "inactive") recorder.stop();
      });

      recorder.start();
      setPhase("recording");
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    } catch (err) {
      setError(
        "No se pudo iniciar la grabación. Revisá los permisos de pantalla y cámara. " +
          "Recordá que esto necesita HTTPS o localhost."
      );
      cleanup();
      setPhase("idle");
    }
  }, [withCamera, cleanup]);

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

  // Arrastre de la burbuja sobre el canvas (convierte coords de pantalla a fracción).
  function moveBubbleTo(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const xFrac = (e.clientX - rect.left) / rect.width;
    const yFrac = (e.clientY - rect.top) / rect.height;
    bubbleRef.current = {
      xFrac: Math.min(Math.max(xFrac, 0), 1),
      yFrac: Math.min(Math.max(yFrac, 0), 1),
    };
  }
  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    moveBubbleTo(e);
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (draggingRef.current) moveBubbleTo(e);
  }
  function onPointerUp() {
    draggingRef.current = false;
  }

  return (
    <main className="container">
      <h1>Grabar pantalla</h1>

      {error && (
        <p className="notice mt" style={{ borderLeftColor: "var(--danger)" }}>{error}</p>
      )}

      {phase === "idle" && (
        <div className="card mt">
          <p className="muted">
            Al grabar, el navegador te va a preguntar qué querés compartir
            (toda la pantalla, una ventana o una pestaña).
          </p>
          <label className="row mt" style={{ cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={withCamera}
              onChange={(e) => setWithCamera(e.target.checked)}
            />
            🎥 Incluir burbuja de cámara (tu cara en una esquina)
          </label>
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
          {/* Vista previa en vivo + arrastrá la burbuja de cámara con el mouse. */}
          <canvas
            ref={canvasRef}
            className="mt"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            style={{ width: "100%", borderRadius: 8, background: "#000", cursor: "grab", touchAction: "none" }}
          />
          <p className="muted mt">🖱️ Arrastrá la burbuja de cámara para reubicarla.</p>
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
