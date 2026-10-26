# Recon map — Clon de Loom (estilo clean-room)

> **Objetivo:** reconstruir la *funcionalidad y los flujos* de un grabador de
> pantalla con video-mensajería tipo Loom. **No** su código, logo, marca ni contenido.
> **Fuentes:** solo páginas públicas (sitio, pricing, reviews). Fecha: 2026-10-26.

---

## 🎯 Qué es (en una línea)

App para **grabar pantalla + cámara + audio**, que genera un **link compartible**
a un video alojado en la nube, con reproductor propio, comentarios y analíticas.

---

## 🖥️ Pantallas inferidas (público)

| # | Pantalla | Qué contiene |
|---|----------|--------------|
| 1 | Landing / Home | Propuesta de valor, CTA "grabar gratis" |
| 2 | Registro / Login | Email + OAuth (Google), verificación |
| 3 | Grabador (desktop/extensión) | Selección de fuente (pantalla/ventana/pestaña), cámara, mic, cuenta regresiva |
| 4 | Barra de control de grabación | Pausar, reanudar, detener, descartar, dibujar |
| 5 | Página del video | Reproductor, título, transcripción, CTA |
| 6 | Biblioteca / Workspace | Lista de videos, carpetas, búsqueda |
| 7 | Compartir | Link, permisos, embed, enviar por Slack/Gmail |
| 8 | Comentarios | Hilos con timestamp, emojis, reacciones |
| 9 | Analíticas del video | Vistas, viewers, % visto, engagement |
| 10 | Ajustes de cuenta / workspace | Miembros, roles, plan, privacidad |
| 11 | Pricing / Upgrade | Planes y límites |

---

## 🔁 Flujos clave (core UX)

1. **Grabar y compartir (el flujo estrella)**
   `abrir grabador → elegir fuente + cámara/mic → cuenta regresiva → grabar →
   detener → subida automática → página del video con link listo para copiar`

2. **Registro / onboarding**
   `landing → sign up (email u OAuth) → instalar app/extensión → primera grabación`

3. **Ver un video compartido (invitado, sin cuenta)**
   `abrir link → reproductor → comentar (según permisos) → reaccionar`

4. **Organizar biblioteca**
   `workspace → crear carpeta → mover/renombrar/borrar videos → buscar`

5. **Colaborar**
   `comentario con timestamp → respuesta en hilo → emoji/reacción`

6. **Analíticas**
   `dueño abre video → ve quién lo vio y cuánto`

7. **Upgrade de plan**
   `topar límite (ej: 5 min / 25 videos) → pantalla de upgrade → pago`

---

## 🧩 Componentes reutilizables

- Reproductor de video (con barra de progreso + timestamps clicables)
- Grabador (overlay de control, selector de fuente, burbuja de cámara)
- Tarjeta de video (thumbnail, duración, estado)
- Hilo de comentarios con timestamp
- Selector de permisos / compartir
- Barra de subida/procesamiento
- Tabla de miembros del workspace

---

## 🗃️ Modelo de datos inferido

```
users           → id, email, nombre, avatar, auth_provider, created_at
workspaces      → id, nombre, plan (free/business/…), owner_id
memberships     → id, user_id, workspace_id, rol (owner/admin/member)
videos          → id, workspace_id, owner_id, titulo, duracion,
                  estado (grabando/procesando/listo), visibilidad,
                  storage_url, thumbnail_url, created_at
transcripts     → id, video_id, texto, idioma, segmentos[]
comments        → id, video_id, user_id (o invitado), timestamp_seg,
                  texto, emoji, parent_id (hilos)
views           → id, video_id, viewer_id (o anónimo), %_visto, fecha
folders         → id, workspace_id, nombre, parent_id
```

> ⚠️ **Fuera de scope (lo que NO se clona):** la marca "Loom", su logo, su copy,
> su catálogo, sus integraciones propietarias y cualquier contenido de sus usuarios.
> Las integraciones (Slack, Gmail, Google Calendar) se rehacen con las APIs
> oficiales y tus propias claves.

---

## 📏 Tamaño honesto del proyecto

| Parte | Dificultad | Nota |
|---|---|---|
| Biblioteca + compartir + comentarios | 🟢 Media | CRUD + reproductor web |
| Auth + workspaces + roles | 🟢 Media | Patrón conocido |
| **Grabación real (pantalla+cámara+audio)** | 🔴 Alta | Requiere `getDisplayMedia`/`MediaRecorder` o app nativa; subida y procesamiento |
| Transcripción con IA | 🟠 Media-Alta | Usar un servicio de speech-to-text |
| Analíticas de viewers | 🟢 Media | Tracking de eventos |

**Veredicto realista:** un MVP (grabar en navegador + link + reproductor + comentarios)
es alcanzable en semanas. La paridad total con Loom (apps nativas, 4K, IA avanzada)
es un proyecto grande. Empezá por el flujo estrella.

---

## ⏭️ Siguiente paso

`/replica-skill:replica-architect` → definir stack, schema de DB y orden de build.
(Lo podés correr en tu próxima sesión, o seguimos acá a mano.)
