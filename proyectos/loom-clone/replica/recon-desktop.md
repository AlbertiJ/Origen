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

## 🎯 Prioridad para nuestra versión desktop (orden sugerido)

1. ✅ **Empaquetar en ventana propia** (Electron) — base de todo
2. ✅ **Captura nativa + audio de sistema** (handler de Electron)
3. 🟢 **Pausar/Reanudar** y **cuenta regresiva** (fáciles, mucho valor)
4. 🟡 Atajos globales / bandeja (pulido)
5. 🔴 Dibujo en pantalla (avanzado, más adelante)

> Lo bueno: nuestro código web se reusa **tal cual** dentro de Electron.
> Solo cambia el "envoltorio" y cómo se concede la captura de pantalla.
