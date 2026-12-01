# Stack Tecnológico — Vexly

Este documento detalla el stack definitivo implementado en **Vexly**, su justificación frente a los requisitos del proyecto y la estrategia para operar con una arquitectura moderna y viable desde **coste \$0**.

---

## 1. Resumen del Stack

| Capa | Tecnología | Rol principal |
| :--- | :--- | :--- |
| **Framework Fullstack** | **Next.js 15 (App Router) + TypeScript** | UI mobile-first, Server Components, Route Handlers (`/api/*`) y PWA. |
| **Estilos y Diseño** | **Tailwind CSS v4 + [`DESIGN.md`](../DESIGN.md)** | Sistema **Luminous Glassmorphism + Material 3 Expressive** (Cobalt Electric + Mint Teal, modo claro y oscuro automático). |
| **Tipografía** | **Bricolage Grotesque + DM Sans + Space Mono** | Títulos expresivos, lectura limpia en móvil y cifras/plazos tabulares (`tabular-nums`). |
| **Animaciones y UI** | **Framer Motion + Lucide Icons + CVA** | Transiciones Material 3, píldora deslizante en `BottomNav`, flip de flashcards, gráficas animadas y skeletons shimmer. |
| **Avatares** | **DiceBear v9 (SVG)** | Galería de avatares predefinidos y generación aleatoria en el perfil del usuario. |
| **Validación y Estado** | **Zod + TanStack Query** | Validación de APIs y *Structured Outputs* de la IA. |
| **Base de Datos** | **Supabase (PostgreSQL + RLS)** | Persistencia relacional de perfiles, temarios, secciones, planes, tareas, intentos, resúmenes, misiones y rachas. |
| **ORM y Migraciones** | **Drizzle ORM + Drizzle Kit** | Consultas 100% tipadas y migraciones SQL reproducibles (`src/db/migrations/`). |
| **Autenticación** | **Supabase Auth (`@supabase/ssr`)** | Registro/login por email integrado con cookies SSR y middleware de sesión. |
| **Almacenamiento** | **Supabase Storage** | Bucket privado `documents` protegido por RLS + URLs firmadas temporales (5 min) para abrir PDFs. |
| **Orquestación de IA** | **Vercel AI SDK (`ai`) + `@ai-sdk/google`** | `generateObject` (JSON tipado con Zod) y `generateText` con fallback automático. |
| **Modelos de IA (Cloud Free Tier)** | **`gemini-3.5-flash-lite` → `gemini-3.8-flash`** | Principal (`15 RPM / 500 RPD`) + respaldo automático (`5 RPM / 20 RPD`), sobreescribible vía `GEMINI_MODEL`. |
| **Parseo de PDFs** | **`unpdf`** | Extracción de texto por página en servidor Node/Next.js y detección de PDFs escaneados. |
| **PWA** | **`manifest.json` + `public/sw.js` + iconos PNG** | Instalable en iPhone (iOS Safari) y Android, pantalla `/offline` y soporte `standalone`. |
| **Despliegue** | **Vercel (Free Tier)** | CI/CD automático desde GitHub y cabeceras de seguridad en `next.config.ts`. |

---

## 2. Estrategia de Coste \$0 y Optimización de Cuotas

Para operar con soltura dentro de los límites gratuitos de **Google AI Studio**, **Supabase** y **Vercel**:

1. **Modelo principal de alta cuota:** `gemini-3.5-flash-lite` ofrece **500 peticiones/día (RPD)** y **15 peticiones/minuto (RPM)**; si devuelve `503` o `429`, `src/lib/ai/provider.ts` salta automáticamente a `gemini-3.8-flash`.
2. **Persistencia completa en PostgreSQL:** Flashcards, Verdadero/Falso y Múltiple Elección consumen **0 llamadas a la IA** al estudiarlos o repasarlos.
3. **Generación diferida (lazy) por jornada:** Al subir un PDF se genera la estructura del plan y las tareas del **Día 1**; los días futuros y el **Módulo Final** se generan bajo demanda la primera vez que se abren.
4. **Corrección por lote de preguntas cortas:** Todas las preguntas cortas de una sesión se evalúan juntas en **1 única llamada a Gemini** al finalizar la sesión (`/api/tasks/evaluate-batch`).
5. **Límite seguro de subida:** Máximo 15 MB por PDF con clonado seguro de `ArrayBuffer` para compatibilidad entre `unpdf` y Supabase Storage.

---

## 3. Variables de Entorno

Definidas en [`.env.example`](../.env.example):

```env
# Supabase (soporta NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY o NEXT_PUBLIC_SUPABASE_ANON_KEY)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=

# Google AI Studio (Free Tier)
GOOGLE_GENERATIVE_AI_API_KEY=
# Opcional: forzar un modelo concreto de Gemini
GEMINI_MODEL=

# URL pública de la app
NEXT_PUBLIC_APP_URL=
```
