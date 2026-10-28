# Recon — Loom **de escritorio** (molde para la versión desktop)

> Qué agrega la app de escritorio de Loom sobre la web, para usarlo de guía.
> Clean-room: modelamos *funcionalidad y flujos*, no su código ni su marca.
> Fecha: 2026-10-27.

## 🖥️ Lo que suma el desktop sobre el navegador

| Feature desktop | Qué hace | ¿Factible en nuestro Electron? |
|---|---|---|
| **Ventana propia** (no una pestaña) | La app vive como programa instalado | ✅ sí (Electron) |
| **Captura nativa de pantalla** | Graba sin el diálogo del navegador cada vez | ✅ sí (`desktopCapturer`) |
| **Audio del sistema completo** | Captura lo que suena en la PC (loopback) | ✅ Windows sí; Linux parcial |
| **Barra de control flotante** | Mini-toolbar: detener/pausar/descartar, timer | 🟡 posible (ventana extra) |
| **Pausar / reanudar** grabación | Cortar y seguir en el mismo video | ✅ `MediaRecorder.pause()` |
| **Cuenta regresiva 3-2-1** | Antes de empezar a grabar | ✅ fácil |
| **Atajos de teclado globales** | Iniciar/parar sin ir a la ventana | 🟡 posible (`globalShortcut`) |
| **Burbuja de cámara movible** | Tu cara arrastrable (ya la tenemos en web) | ✅ ya hecho |
| **Herramientas de dibujo** | Lápiz/flechas sobre la pantalla al grabar | 🔴 complejo |
| **Grabar offline y subir después** | Guarda local y sube cuando hay red | 🟡 local ya; subir = fase 2 |
| **Ícono en bandeja (tray)** | Acceso rápido desde la barra del sistema | 🟡 posible (`Tray`) |

## 🎛️ Detalles vistos en los ajustes de Loom desktop

- **Enhance:** touch-up appearance, auto lighting, noise filter, ocultar controles de grabación.
- **Video & audio:** flip camera, *persist camera bubble location*, use system audio, audio en mono, fallback recorder, **countdown on/off**.
- **Preferences:** cuenta (login), launch at startup, auto-update, meeting reminders.
- **Notes:** nota de texto flotante como guion/teleprompter — se abre durante la
  grabación y seguís escribiendo mientras grabás; la nota **no se graba**.
  ✅ **Implementado** en nuestro clon (`/notes` + ventana flotante con
  `setContentProtection` en Electron).
- **Acceso del video:** Public / Open / Restricted (visibilidad del link — esto es de la nube, fase 2).
- **Atajos de teclado globales:**
  | Acción | Atajo (default) |
  |---|---|
  | Start/stop | Ctrl+Shift+L |
  | Pause/unpause | Alt+Shift+P |
  | Cancel | Alt+Shift+C |
  | Restart | Ctrl+Shift+R |
  | Draw | Ctrl+Shift+D |
  | Confetti | Ctrl+Alt+C |
  | Captura área | Ctrl+Shift+2 |
  | Captura full-screen | Ctrl+Shift+1 |

## 🎯 Prioridad para nuestra versión desktop (orden sugerido)

1. ✅ **Empaquetar en ventana propia** (Electron) — base de todo
2. ✅ **Captura nativa + audio de sistema** (handler de Electron)
3. 🟢 **Pausar/Reanudar** y **cuenta regresiva** (fáciles, mucho valor)
4. 🟡 Atajos globales / bandeja (pulido)
5. 🔴 Dibujo en pantalla (avanzado, más adelante)

> Lo bueno: nuestro código web se reusa **tal cual** dentro de Electron.
> Solo cambia el "envoltorio" y cómo se concede la captura de pantalla.
