# Arquitectura del Sistema — Vexly

Este documento describe la arquitectura implementada en **Vexly**, la separación entre frontend y backend dentro de Next.js App Router, el mapa real de archivos/APIs y las medidas de seguridad.

---

## 1. Diagrama de Arquitectura General

```mermaid
flowchart TB
    subgraph Client["Frontend (Navegador / iPhone PWA)"]
        UI["Next.js App Router UI\n(Tailwind v4 + DESIGN.md + Framer Motion)"]
        SW["Service Worker (public/sw.js)\n(Modo standalone + fallback /offline)"]
    end

    subgraph Server["Backend Serverless (Next.js en Vercel)"]
        MW["Middleware (src/middleware.ts)\n(Refresco de sesión Supabase SSR)"]
        RSC["Server Components\n(Lectura directa de PostgreSQL)"]
        API["Route Handlers (/api/*)\n(PDF, IA, tareas, resúmenes, perfil)"]
        PDF["Procesador PDF (unpdf)"]
        AIS["Motor IA (Vercel AI SDK + Fallback)"]
        GAM["Motor Gamificación (Misiones + Rachas)"]
    end

    subgraph Supabase["Supabase (Datos, Auth y Storage)"]
        AUTH["Supabase Auth (Email)"]
        DB[("PostgreSQL + Drizzle ORM + RLS")]
        ST["Supabase Storage (Bucket privado: documents)"]
    end

    subgraph AIProviders["Google AI Studio (Free Tier)"]
        LITE["gemini-3.5-flash-lite\n(Principal · 500 RPD)"]
        FLASH["gemini-3.8-flash\n(Fallback automático)"]
    end

    UI --> MW
    UI --> API
    MW <--> AUTH
    RSC <--> DB
    API --> PDF
    API <--> ST
    API <--> DB
    API --> AIS
    API --> GAM
    GAM <--> DB
    AIS --> LITE
    AIS -. fallback 503/429 .-> FLASH
```

---

## 2. Separación Frontend vs. Backend

Aunque todo convive en un único repositorio con tipado TypeScript compartido:
* **Frontend (cliente):** componentes `"use client"` en `src/components/` y pantallas de Auth; se comunican con el backend exclusivamente por `fetch("/api/...")` y nunca acceden a claves privadas.
* **Backend (servidor):** todos los endpoints en `src/app/api/`, los Server Components, `src/db/`, `src/lib/ai/`, `src/lib/pdf/`, `src/lib/gamification/` y `src/middleware.ts` se ejecutan únicamente en servidor.

---

## 3. Estructura Real de Carpetas

```text
vexly/
├── DESIGN.md                       # Sistema de diseño Liquid Glass + Material 3
├── docs/                           # Documentación técnica y guía de despliegue
├── public/
│   ├── icon.svg                    # Logo vectorial de Vexly
│   ├── icons/                      # PNGs PWA (180, 192, 512) rasterizados desde icon.svg
│   ├── manifest.json               # Manifiesto PWA
│   └── sw.js                       # Service Worker ligero + soporte /offline
├── src/
│   ├── middleware.ts               # Protección de rutas y refresco de sesión SSR
│   ├── app/
│   │   ├── layout.tsx              # Fuentes, metadata PWA, Providers
│   │   ├── globals.css             # Tokens DESIGN.md (claro/oscuro) + Liquid Glass + shimmer
│   │   ├── error.tsx               # Pantalla global de error recuperable
│   │   ├── not-found.tsx           # Pantalla 404 personalizada
│   │   ├── offline/page.tsx        # Pantalla sin conexión PWA
│   │   ├── auth/callback/route.ts  # Callback de Supabase Auth
│   │   ├── (auth)/                 # /login y /register
│   │   ├── (app)/                  # Layout principal con TopBar + BottomNav
│   │   │   ├── layout.tsx          # Carga racha y avatar real en TopBar
│   │   │   ├── loading.tsx         # Skeleton Liquid Glass de navegación
│   │   │   ├── page.tsx            # Hoy (misión diaria, próximo día, resúmenes)
│   │   │   ├── plans/
│   │   │   │   ├── page.tsx        # Lista de planes de estudio
│   │   │   │   └── [planId]/page.tsx # Cronograma + Repaso libre + Tema completo
│   │   │   ├── syllabus/
│   │   │   │   ├── page.tsx        # Subida PDF + biblioteca + resúmenes planificados
│   │   │   │   └── [documentId]/page.tsx # Detalle: Temas, PDF original y Resúmenes
│   │   │   ├── calendar/page.tsx   # Calendario interactivo y rachas
│   │   │   └── profile/page.tsx    # Identidad/avatares, Estadísticas y Ajustes
│   │   ├── session/                # Modo Estudio enfocado (sin BottomNav)
│   │   │   ├── [dayId]/page.tsx    # Sesión diaria de un plan
│   │   │   ├── [dayId]/loading.tsx # Skeleton de sesión
│   │   │   ├── review/[planId]/page.tsx # Módulo de Repaso Libre
│   │   │   └── final/[planId]/page.tsx  # Módulo Final · Tema Completo
│   │   └── api/
│   │       ├── documents/upload/route.ts
│   │       ├── documents/[documentId]/route.ts
│   │       ├── documents/[documentId]/url/route.ts
│   │       ├── plans/days/[dayId]/generate/route.ts
│   │       ├── tasks/[taskId]/attempt/route.ts
│   │       ├── tasks/evaluate-batch/route.ts
│   │       ├── ai/summary/route.ts
│   │       ├── summaries/[summaryId]/route.ts
│   │       └── profile/route.ts
│   ├── components/
│   │   ├── layout/                 # TopBar, BottomNav (píldora animada)
│   │   ├── ui/                     # Button, Card, Badge, ProgressBar
│   │   ├── syllabus/               # PdfUploader, DeleteDocumentButton, DocumentDetailTabs, MarkdownView
│   │   ├── study/                  # StudySessionRunner, ReviewHub
│   │   ├── gamification/           # ActivityCalendar
│   │   ├── profile/                # ProfileSettings, ProfileStats
│   │   ├── providers.tsx           # TanStack Query + PwaRegister
│   │   └── pwa-register.tsx
│   ├── db/
│   │   ├── index.ts                # Conexión Drizzle + postgres-js (prepare: false)
│   │   ├── rls.sql                 # Trigger de perfil + políticas RLS + bucket privado
│   │   ├── migrations/             # Migraciones SQL Drizzle Kit
│   │   └── schema/                 # enums, users, documents, plans, tasks, gamification
│   └── lib/
│       ├── supabase/               # client, server, middleware
│       ├── pdf/extract.ts          # Extracción de texto y segmentación con unpdf
│       ├── ai/                     # provider, schemas, analyze-document, evaluate-answer, generate-summary
│       ├── gamification/engine.ts  # Misiones diarias y cálculo de rachas timezone-safe
│       ├── profile/avatars.ts      # Galería DiceBear v9
│       └── utils/dates.ts
└── drizzle.config.ts
```

---

## 4. Seguridad y Privacidad

* **Autenticación SSR:** Middleware refresca la sesión en cada petición y protege todas las rutas privadas; `/login`, `/register`, `/auth/callback`, `/offline` y `/sw.js` son públicos.
* **Row Level Security (RLS):** Activada en las 10 tablas de PostgreSQL ([`src/db/rls.sql`](../src/db/rls.sql)). Además, cada Route Handler verifica explícitamente la propiedad del recurso (`userId === user.id`).
* **Storage Privado:** Bucket `documents` con `public = false`, aislamiento por carpeta `{user_id}/` y acceso temporal únicamente mediante **URLs firmadas de 5 minutos** (`/api/documents/[documentId]/url`).
* **Cabeceras HTTP:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin` y `Cache-Control: no-cache` en `/sw.js`.
