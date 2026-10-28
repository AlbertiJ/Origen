"use client";

import { useEffect, useRef, useState } from "react";

// Ventana de NOTAS flotante (estilo Loom): escribís mientras seguís grabando.
// La nota NO se graba (en Electron la ventana usa setContentProtection).
// Se autoguarda en localStorage para no perderla.

const KEY = "recoloom-notes";

export default function NotesPage() {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const taRef = useRef<HTMLTextAreaElement | null>(null);

  // Fondo transparente solo acá (ventana flotante).
  useEffect(() => {
    const ph = document.documentElement.style.background;
    const pb = document.body.style.background;
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    try {
      setText(localStorage.getItem(KEY) || "");
    } catch {
      /* localStorage puede fallar en modo privado */
    }
    taRef.current?.focus();
    return () => {
      document.documentElement.style.background = ph;
      document.body.style.background = pb;
    };
  }, []);

  // Autoguardado (debounce simple).
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, text);
        setSaved(true);
        const h = setTimeout(() => setSaved(false), 1000);
        return () => clearTimeout(h);
      } catch {
        /* ignore */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [text]);

  return (
    <div className="overlay-root">
      <div className="overlay-card" style={{ maxWidth: 380 }}>
        <div className="overlay-drag">
          <span className="brand">📝 Notas</span>
        </div>
        <p className="muted" style={{ fontSize: "0.82rem", marginBottom: 8 }}>
          Escribí tu guion. Esto <strong>no se graba</strong> y sigue mientras grabás.
        </p>
        <textarea
          ref={taRef}
          className="notes-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Tus apuntes / guion…"
        />
        <div className="overlay-timer" style={{ justifyContent: "space-between", paddingBottom: 0 }}>
          <span className="muted" style={{ fontSize: "0.8rem" }}>{text.length} caracteres</span>
          <span className="muted" style={{ fontSize: "0.8rem" }}>{saved ? "✓ guardado" : " "}</span>
        </div>
      </div>
    </div>
  );
}
