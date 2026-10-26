# Architecture — Clon de Loom (MVP)

> Lee `recon.md` y `features.csv`. Define **stack, base de datos, API y orden de build**.
> Alcance: el **MVP del flujo estrella** (grabar → subir → link compartible → ver + comentar).
> Fecha: 2026-10-26.

---

## 🧱 Stack elegido (y por qué)

| Capa | Elección | Por qué (para principiante) |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Front y API en un solo proyecto, mucha documentación |
| UI | **React + Tailwind CSS** | Rápido de estilar, estándar actual |
| Base de datos | **PostgreSQL** | Relacional, robusto, gratis |
| ORM | **Prisma** | Migraciones y queries con tipos, fácil de leer |
| Auth | **Auth.js (NextAuth)** | Email + Google OAuth sin reinventar la rueda |
| Storage de videos | **S3-compatible** (AWS S3 / Cloudflare R2 / Supabase Storage) | Subida directa con URLs firmadas |
| Grabación | **API del navegador** `getDisplayMedia` + `MediaRecorder` | Sin apps nativas en el MVP |
| Pagos (más adelante) | **Stripe** | Estándar para suscripciones |
| Transcripción (fase 2) | servicio speech-to-text | No en el MVP |
| Deploy | **Vercel** (app) + Postgres gestionado (Neon/Supabase) | Gratis para empezar |

> 💡 **Alternativa "todo-en-uno" más simple:** **Supabase** te da Postgres + Auth +
> Storage juntos. Menos piezas para un principiante. Lo dejo como opción recomendada.

---

## 🗄️ Schema de base de datos (Prisma, MVP)

```prisma
model User {
  id          String       @id @default(cuid())
  email       String       @unique
  name        String?
  avatarUrl   String?
  createdAt   DateTime     @default(now())
  memberships Membership[]
  videos      Video[]
  comments    Comment[]
}

model Workspace {
  id          String       @id @default(cuid())
  name        String
  plan        String       @default("free") // free | business
  createdAt   DateTime     @default(now())
  memberships Membership[]
  videos      Video[]
  folders     Folder[]
}

model Membership {
  id          String     @id @default(cuid())
  userId      String
  workspaceId String
  role        String     @default("member") // owner | admin | member
  user        User       @relation(fields: [userId], references: [id])
  workspace   Workspace  @relation(fields: [workspaceId], references: [id])
  @@unique([userId, workspaceId])
}

model Video {
  id           String     @id @default(cuid())
  workspaceId  String
  ownerId      String
  title        String     @default("Grabación sin título")
  durationSec  Int        @default(0)
  status       String     @default("processing") // recording | processing | ready
  visibility   String     @default("private")    // private | workspace | public
  storageKey   String?    // ruta en el bucket
  thumbnailKey String?
  folderId     String?
  createdAt    DateTime   @default(now())
  workspace    Workspace  @relation(fields: [workspaceId], references: [id])
  owner        User       @relation(fields: [ownerId], references: [id])
  folder       Folder?    @relation(fields: [folderId], references: [id])
  comments     Comment[]
  views        View[]
}

model Folder {
  id          String     @id @default(cuid())
  workspaceId String
  name        String
  parentId    String?
  workspace   Workspace  @relation(fields: [workspaceId], references: [id])
  videos      Video[]
}

model Comment {
  id           String    @id @default(cuid())
  videoId      String
  userId       String?   // null = invitado
  guestName    String?
  timestampSec Int       @default(0)
  body         String
  parentId     String?   // hilos
  createdAt    DateTime  @default(now())
  video        Video     @relation(fields: [videoId], references: [id])
  user         User?     @relation(fields: [userId], references: [id])
}

model View {
  id         String   @id @default(cuid())
  videoId    String
  viewerId   String?  // null = anónimo
  percentSeen Int     @default(0)
  createdAt  DateTime @default(now())
  video      Video    @relation(fields: [videoId], references: [id])
}
```

---

## 🔌 API (rutas principales del MVP)

| Método | Ruta | Qué hace |
|---|---|---|
| `POST` | `/api/auth/*` | Manejado por Auth.js (login/OAuth) |
| `POST` | `/api/videos` | Crea registro de video (estado `recording`) |
| `POST` | `/api/videos/:id/upload-url` | Devuelve URL firmada para subir al bucket |
| `PATCH`| `/api/videos/:id` | Actualiza título, estado (`ready`), duración, visibilidad |
| `GET`  | `/api/videos/:id` | Datos del video (respeta visibilidad/permisos) |
| `GET`  | `/api/videos` | Lista videos del workspace |
| `DELETE`| `/api/videos/:id` | Borra video + objeto del bucket |
| `POST` | `/api/videos/:id/comments` | Agrega comentario (con timestamp) |
| `GET`  | `/api/videos/:id/comments` | Lista comentarios |
| `POST` | `/api/videos/:id/views` | Registra una vista / % visto |

> 🔐 **Regla de seguridad clave (tu lado blue team):** la autorización se valida
> **en el backend** en cada ruta (¿este user pertenece al workspace del video?).
> Nunca confiar en el front. Las URLs de subida son **firmadas y de corta duración**.

---

## 🧭 Orden de construcción (primero lo que da valor)

1. **Esqueleto**: proyecto Next.js + Tailwind + Prisma + conexión a Postgres.
2. **Auth**: login con email + Google. Crear workspace al registrarse.
3. **Grabador en navegador**: `getDisplayMedia` + `MediaRecorder` → genera un `Blob`.
4. **Subida**: pedir URL firmada → subir el `Blob` al bucket → marcar `ready`.
5. **Página del video**: reproductor + link compartible (el flujo estrella, ✅ end-to-end).
6. **Biblioteca**: listar, renombrar, borrar.
7. **Compartir + visibilidad**: privado / workspace / público.
8. **Comentarios con timestamp**.
9. **Analíticas básicas** (vistas, % visto).
10. **(Fase 2)** transcripción IA, pagos, carpetas, integraciones.

> 🎯 Después del paso 5 ya tenés algo **demostrable**: grabás y compartís un link que
> cualquiera abre. Ese es el corazón de Loom.

---

## ⚠️ Riesgos técnicos a tener en cuenta

- `getDisplayMedia` **requiere HTTPS** (en producción y para probar bien).
- Capturar **audio del sistema** es limitado según navegador/OS (Chrome en Windows anda mejor).
- Videos largos = archivos grandes → pensar límites (ej: 5 min en free, como Loom).
- Procesamiento/thumbnail puede necesitar un paso aparte (fase 2); en el MVP, thumbnail simple.

---

## ⏭️ Siguiente paso

`/replica-design` → sistema de diseño (colores, tipografía, componentes) con **tus** assets,
o `/replica-build` → empezar a construir el esqueleto y el flujo estrella.
