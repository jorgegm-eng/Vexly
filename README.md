# Vexly — Plataforma de Aprendizaje con IA (Mobile-First PWA)

**Vexly** es una aplicación web **mobile-first** (instalable como **PWA** en iPhone y Android) impulsada por Inteligencia Artificial que transforma cualquier temario en PDF en un **plan de estudio personalizado con plazos estimados**, sesiones interactivas multiformato, resúmenes planificados por días o semanas, estadísticas de aprendizaje y un sistema de **misiones diarias, calendario y rachas**.

---

## Funcionalidades Principales

1. **Subida de Temario (PDF) y Análisis con IA**
   * Extrae el texto con `unpdf`, almacena el PDF en un bucket privado de Supabase Storage y divide automáticamente el documento en secciones con páginas, tiempo estimado y conceptos clave.
   * Permite eliminar documentos de forma segura con limpieza en cascada.
2. **Plan de Estudio Adaptativo con Plazos Estimados**
   * Personaliza plazo (`3 / 7 / 14 / 30 días`), dedicación diaria (`15 / 30 / 45 / 60 min`) y nivel (`Básico / Intermedio / Avanzado`).
   * La IA aplica **libertad con guardarraíles** para elegir la cantidad y mezcla óptima de ejercicios según la naturaleza del temario.
3. **Modo Estudio Interactivo + Repaso Libre + Tema Completo**
   * **Flashcards táctiles** con giro animado, pistas y puntos clave.
   * **Verdadero y falso** y **Múltiple elección** con validación instantánea y explicación.
   * **Preguntas cortas** evaluadas por IA **en lote al final de la sesión** (1 única llamada a Gemini con puntuación `0–100`, puntos acertados, puntos a reforzar y feedback).
   * **Módulo de Repaso Libre:** repasa cuando quieras filtrando entre *Pendientes y falladas*, *Solo flashcards* o *Todo el plan mezclado*.
   * **Módulo Final · Tema Completo:** evaluación integradora inédita que abarca todas las secciones del PDF.
4. **Biblioteca de Temario, Visor PDF y Resúmenes Planificados**
   * Explora los temas detectados, abre tu **PDF original** mediante URL firmada temporal (5 min) y genera **resúmenes en Markdown** (*Breve / Medio / Detallado*) del documento completo o de temas concretos, planificados **por días o por semanas**.
5. **Misión Diaria, Calendario y Rachas (`timezone-safe`)**
   * Cada tarea resuelta o resumen repasado actualiza en vivo tu misión diaria, ilumina el día en el **calendario mensual interactivo** y mantiene tu **racha actual y récord histórico**.
6. **Perfil Personalizable y Estadísticas**
   * Desplegable de identidad con edición de nombre y galería de avatares **DiceBear v9** (mostrado en el header).
   * Desplegable de **Estadísticas de estudio** con anillo de precisión global, KPIs, gráfica de barras de los últimos 7 días y rendimiento por formato.
7. **Diseño Liquid Glass + PWA**
   * Interfaz diseñada siguiendo [`DESIGN.md`](./DESIGN.md) (**Luminous Glassmorphism + Material 3 Expressive**, claro/oscuro automático, Framer Motion) con Service Worker, soporte `/offline` e iconos PNG para iOS y Android.

---

## Stack Tecnológico (Coste \$0)

* **Framework:** Next.js 15 (App Router) + TypeScript + PWA (`manifest.json` + `public/sw.js`)
* **UI y Diseño:** Tailwind CSS v4 + [`DESIGN.md`](./DESIGN.md) + Framer Motion + Lucide Icons
* **Base de Datos, Auth y Storage:** Supabase (PostgreSQL + Auth SSR + Storage privado con RLS) + **Drizzle ORM**
* **Inteligencia Artificial:** Vercel AI SDK (`ai`) + **Google Gemini Free Tier** (`gemini-3.5-flash-lite` principal con 500 RPD → fallback automático a `gemini-3.8-flash`)
* **PDFs y Avatares:** `unpdf` + DiceBear v9
* **Despliegue:** Vercel

---

## Documentación Técnica (`/docs` y `DESIGN.md`)

| Documento | Descripción |
| :--- | :--- |
| [**Sistema de Diseño (`DESIGN.md`)**](./DESIGN.md) | Paleta Cobalt-Mint (claro/oscuro), tipografías (*Bricolage Grotesque*, *DM Sans*, *Space Mono*), superficies Liquid Glass, espaciado y micro-interacciones. |
| [**Stack Tecnológico**](./docs/stack-tecnologico.md) | Stack implementado, estrategia de coste \$0 (500 RPD + corrección por lote) y variables de entorno. |
| [**Arquitectura del Sistema**](./docs/arquitectura.md) | Diagrama general, separación frontend/backend, estructura real de carpetas/APIs y seguridad (SSR + RLS + Storage privado). |
| [**Modelo de Datos**](./docs/modelo-de-datos.md) | Diagrama ER, las 10 tablas PostgreSQL/Drizzle, contratos JSONB por tipo de tarea, índices y políticas RLS. |
| [**Flujos de IA y Esquemas Zod**](./docs/flujos-ia.md) | Cadena de modelos Gemini con fallback, esquemas Zod, libertad con guardarraíles, evaluación por lote y resúmenes Markdown. |
| [**UX Mobile-First, Misiones y Rachas**](./docs/ux-mobile-first.md) | Navegación inferior, pantallas, módulos de repaso/tema completo, perfil/estadísticas y motor de rachas `timezone-safe`. |
| [**Guía de Despliegue (Vercel + PWA)**](./docs/despliegue.md) | Paso a paso para desplegar gratis en Vercel, configurar Supabase Auth e instalar Vexly como PWA en iPhone/Android. |

---

## Roadmap de Desarrollo

* **Fase 0 — Diseño y Arquitectura** *(Completada)*
* **Fase 1 — Base del Proyecto e Infraestructura** *(Completada)*
* **Fase 2 — Subida de Temario y Motor de IA** *(Completada)*
* **Fase 3 — Modo Estudio, Corrección por Lote, Repaso Libre y Tema Completo** *(Completada)*
* **Fase 4 — Vista de Temario, Visor PDF y Resúmenes Planificados** *(Completada)*
* **Fase 5 — Misión Diaria, Calendario, Rachas, Avatares y Estadísticas** *(Completada)*
* **Fase 6 — Pulido PWA, Robustez y Guía de Despliegue en Vercel** *(Completada)*
