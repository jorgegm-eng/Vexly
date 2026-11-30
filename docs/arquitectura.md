# Arquitectura del Sistema — Vexly

Este documento describe la arquitectura general de **Vexly**, la organización del código, los flujos de comunicación entre cliente, servidor, base de datos e IA, y las medidas de seguridad.

---

## 1. Diagrama de Arquitectura General

```mermaid
flowchart TB
    subgraph Client["Cliente (Web Mobile-First / PWA)"]
        UI["Next.js App Router UI\n(Tailwind + shadcn/ui + Framer Motion)"]
        TQ["TanStack Query\n(Caché y estado optimista)"]
        SW["Service Worker / Manifest\n(PWA instalable)"]
    end

    subgraph Server["Backend Serverless (Next.js en Vercel)"]
        MW["Middleware\n(Sesión Supabase SSR)"]
        SA["Server Actions\n(CRUD, progreso, misiones, rachas)"]
        API["Route Handlers /api/*\n(Upload PDF, análisis IA, streaming)"]
        PDF["Procesador PDF\n(unpdf + chunking por secciones)"]
        AIS["Servicio de IA\n(Vercel AI SDK + Zod)"]
    end

    subgraph Supabase["Supabase (Datos, Auth y Storage)"]
        AUTH["Supabase Auth\n(Email / Google OAuth)"]
        DB[("PostgreSQL\n(Drizzle ORM + RLS)")]
        ST["Supabase Storage\n(Bucket privado: /documents)"]
    end

    subgraph AIProviders["Proveedores de IA (Cloud Free Tier)"]
        GEM["Google Gemini 2.5 Flash\n(Principal)"]
        FALL["Groq / OpenRouter\n(Respaldo opcional)"]
    end

    UI <--> TQ
    UI --> MW
    TQ --> SA
    TQ --> API
    MW <--> AUTH
    SA <--> DB
    API --> PDF
    API <--> ST
    API <--> DB
    API --> AIS
    AIS --> GEM
    AIS -. fallback .-> FALL
```

---

## 2. Principios Arquitectónicos

1. **Monolito Modular en Next.js:** Todo el código vive en un único proyecto organizado por dominio (`documents`, `study-plans`, `tasks`, `summaries`, `missions`), facilitando el mantenimiento y evitando complejidad innecesaria de microservicios.
2. **Server-First por defecto:** Las pantallas cargan sus datos iniciales mediante **React Server Components (RSC)** para minimizar el JavaScript enviado al móvil y mejorar el tiempo de carga inicial.
3. **Mutaciones seguras:**
   * **Server Actions** para operaciones CRUD rápidas (completar una flashcard, registrar respuesta de quiz, crear planificación de resumen, marcar misión diaria).
   * **Route Handlers (`/api/...`)** para subida de archivos multipart (PDFs), streaming de resúmenes y procesos de generación IA que requieran control explícito de timeouts y cabeceras HTTP.
4. **Separación entre Datos de Dominio y Lógica de IA:** Los prompts, esquemas Zod y llamadas al modelo viven aislados en `src/lib/ai/`, completamente desacoplados de los componentes de interfaz.
5. **Defensa en profundidad:** Validación en cliente (UX) + validación en servidor con Zod + verificación de sesión en Next.js + **Row Level Security (RLS)** en Supabase.

---

## 3. Estructura de Carpetas Propuesta

```text
vexly/
├── docs/                           # Documentación técnica y de diseño
├── public/                         # Iconos PWA, manifest.json, assets estáticos
├── src/
│   ├── app/                        # Next.js App Router
│   │   ├── (auth)/                 # Rutas públicas de autenticación
│   │   │   ├── login/
│   │   │   └── register/
│   │   ├── (app)/                  # Rutas protegidas (layout con bottom nav móvil)
│   │   │   ├── layout.tsx          # Shell mobile-first + navegación inferior
│   │   │   ├── page.tsx            # Home: Misión diaria, racha y acceso rápido
│   │   │   ├── syllabus/           # Temario subido, visor y generador de resúmenes
│   │   │   │   ├── page.tsx        # Lista de documentos / temarios
│   │   │   │   ├── upload/         # Subida y análisis inicial de PDF
│   │   │   │   └── [documentId]/   # Detalle del temario, secciones y resúmenes
│   │   │   ├── plans/              # Planes de estudio y ejecución de tareas
│   │   │   │   ├── page.tsx        # Planes activos y progreso
│   │   │   │   ├── [planId]/       # Cronograma por días/semanas
│   │   │   │   └── session/[dayId]/# Modo estudio (cards, V/F, test, pregunta corta)
│   │   │   ├── calendar/           # Calendario de cumplimiento y rachas
│   │   │   └── profile/            # Ajustes de usuario, zona horaria, objetivo diario
│   │   └── api/
│   │       ├── documents/upload/   # Subida de PDF + extracción con unpdf
│   │       ├── ai/analyze/         # Análisis del temario y creación de plan
│   │       ├── ai/summary/         # Generación de resúmenes (streaming)
│   │       └── ai/evaluate/        # Evaluación de respuestas cortas
│   ├── components/
│   │   ├── ui/                     # Componentes base shadcn/ui
│   │   ├── layout/                 # BottomNav, TopBar, MobileContainer
│   │   ├── study/                  # FlashcardDeck, QuizCard, TrueFalseCard, ShortAnswerCard
│   │   ├── syllabus/               # PdfUploader, SectionTree, SummaryPlanner
│   │   └── gamification/           # DailyMissionCard, StreakBadge, ActivityCalendar
│   ├── db/
│   │   ├── index.ts                # Conexión Drizzle + PostgreSQL
│   │   ├── schema/                 # Definición modular de tablas Drizzle
│   │   │   ├── users.ts
│   │   │   ├── documents.ts
│   │   │   ├── plans.ts
│   │   │   ├── tasks.ts
│   │   │   └── gamification.ts
│   │   └── migrations/             # Migraciones SQL generadas por Drizzle Kit
│   ├── lib/
│   │   ├── supabase/               # Clientes Supabase (browser, server, middleware)
│   │   ├── pdf/                    # Extracción de texto y segmentación por temas
│   │   ├── ai/                     # Cliente Vercel AI SDK, prompts y schemas Zod
│   │   ├── gamification/           # Lógica de misiones diarias y cálculo de rachas
│   │   └── utils/                  # Fechas (timezones), formateadores, helpers
│   └── actions/                    # Server Actions agrupadas por dominio
└── drizzle.config.ts
```

---

## 4. Flujos Técnicos Clave

### 4.1 Subida y Procesamiento de Temario (PDF)
```mermaid
sequenceDiagram
    actor U as Usuario (Móvil)
    participant UI as Next.js UI
    participant API as /api/documents/upload
    participant ST as Supabase Storage
    participant PDF as unpdf Parser
    participant DB as PostgreSQL
    participant AI as Gemini 2.5 Flash

    U->>UI: Selecciona PDF + indica fecha objetivo / ritmo
    UI->>API: POST multipart/form-data
    API->>API: Valida sesión, tipo MIME y tamaño
    API->>ST: Sube PDF a documents/{userId}/{docId}.pdf
    API->>PDF: Extrae texto por páginas
    PDF-->>API: Texto limpio + conteo de páginas
    API->>DB: Crea registro en documents (status: processing)
    API->>AI: Solicita estructuración de secciones + plan estimado
    AI-->>API: JSON validado con Zod (secciones + plan + tareas iniciales)
    API->>DB: Guarda sections, study_plan, study_plan_days y study_tasks
    API->>DB: Actualiza document (status: ready)
    API-->>UI: Devuelve planId y documentId
    UI->>U: Muestra el plan de estudio generado
```

### 4.2 Ejecución de Sesión de Estudio y Actualización de Racha
1. El usuario abre su sesión del día (`/plans/session/[dayId]`) o accede desde la **Misión Diaria**.
2. Completa tareas:
   * **Flashcards:** marca si la domina o necesita repaso (sin llamada a IA).
   * **Verdadero/Falso y Opción Múltiple:** validación instantánea en servidor contra la respuesta correcta guardada en `study_tasks`.
   * **Pregunta corta:** envía su respuesta a `/api/ai/evaluate`, Gemini evalúa precisión/conceptos clave y devuelve puntuación (0-100) + feedback breve.
3. Cada intento se guarda en `task_attempts` y actualiza el estado de la tarea.
4. El servicio de gamificación (`src/lib/gamification/`) verifica en la misma transacción si se ha cumplido el objetivo de la **Misión Diaria**.
5. Si la misión diaria pasa a `completed`, se registra el día en `streak_logs` y se recalcula `current_streak` y `longest_streak` en el perfil del usuario.

---

## 5. Seguridad y Privacidad

* **Autenticación SSR:** Middleware de Next.js refresca tokens de Supabase Auth en cada petición y protege todas las rutas bajo `(app)/`.
* **Row Level Security (RLS):** Todas las tablas de PostgreSQL tienen políticas `auth.uid() = user_id` (o mediante relación con el documento/plan del usuario), garantizando aislamiento total entre usuarios.
* **Storage Privado:** El bucket `documents` en Supabase Storage es privado. Para visualizar el PDF original en el navegador móvil, el servidor genera **URLs firmadas temporales** (ej. 5 minutos de validez) solo tras verificar que el usuario es propietario del documento.
* **Control de Abuso en Endpoints IA:** Validación estricta de tamaño de entrada y rate limiting básico por usuario en base de datos (conteo de generaciones por día) para proteger la cuota gratuita de la API de IA.
