# 🎥 Loom Clone (MVP) — proyecto de aprendizaje

Grabador de pantalla minimalista estilo Loom, reconstruido **clean-room**
(solo funcionalidad y flujos; nada de la marca, el logo ni el código originales).

> Hecho como práctica, siguiendo el método de las skills `replica-*`.
> Mapa y arquitectura en la carpeta [`replica/`](./replica).

## ✅ Qué hace el MVP

- Graba **pantalla + audio** desde el navegador (`getDisplayMedia` + `MediaRecorder`).
- Guarda las grabaciones **localmente** (IndexedDB) — no sube nada a internet.
- Biblioteca para ver, reproducir, descargar y borrar.

## 🚧 Fase 2 (todavía no)

Login, subida a la nube, links públicos reales, comentarios con timestamp,
analíticas y pagos. El schema de la base ya está en [`prisma/schema.prisma`](./prisma/schema.prisma).

## ▶️ Cómo correrlo

```bash
npm install
npm run dev
```

Abrí **http://localhost:3000**.

> ⚠️ La grabación de pantalla **requiere `localhost` o HTTPS** (es un requisito
> del navegador por seguridad). En `localhost` funciona sin certificados.

## 🖥️ Como app de ESCRITORIO (Electron) — panel flotante

Como Loom, la app de escritorio es un **menú flotante** (ventana chica, sin
bordes, transparente y siempre encima) desde donde grabás la pantalla nativa.
La biblioteca y el reproductor se abren en una ventana normal. El propio panel
se excluye de la grabación (`setContentProtection`).

```bash
npm install
npm run electron:dev     # dev: levanta Next + abre la ventana de Electron
# o, con build de producción:
npm run desktop          # build + start + ventana de Electron
```

- `electron/main.js` abre la ventana y concede la captura de pantalla
  (en Windows, `audio: "loopback"` captura también el sonido del sistema).
- La primera vez, `npm install` descarga Electron (~150 MB), así que puede tardar.

> 📦 **Generar instaladores** (`.exe` / `.AppImage`): se hace con
> `electron-builder` empaquetando el server de Next. Es un paso más avanzado;
> está anotado como pendiente en `replica/recon-desktop.md`.

## 🗂️ Estructura

```
app/
  page.tsx            # home
  record/page.tsx     # el grabador (flujo estrella)
  library/page.tsx    # biblioteca de grabaciones
  video/[id]/page.tsx # reproductor + "compartir link"
lib/
  storage.ts          # guardado local con IndexedDB
electron/
  main.js             # ventana de escritorio + captura nativa
  preload.js          # puente seguro (contextIsolation)
prisma/
  schema.prisma       # base de datos (fase 2)
replica/
  recon.md            # ingeniería inversa web (paso 1)
  recon-desktop.md    # features del Loom de escritorio (molde)
  architecture.md     # arquitectura (paso 2)
  features.csv        # matriz de features
```

## 🔐 Nota de seguridad (para cuando llegue el backend)

La autorización se valida **siempre en el servidor** (¿este usuario puede ver/editar
este video?). Las URLs de subida serán **firmadas y de corta duración**. Esto evita
IDOR y accesos indebidos.

## Licencia

MIT. Proyecto educativo.
