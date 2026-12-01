# Vexly — Plataforma de Aprendizaje con IA (Mobile-First)

**Vexly** es una aplicación web **mobile-first** (preparada como PWA) impulsada por Inteligencia Artificial que transforma cualquier temario o documento PDF en un **plan de estudio personalizado con plazos estimados**, sesiones interactivas de práctica, resúmenes planificados y un sistema de **misiones diarias, calendario y rachas** para mantener la constancia.

---

## ¿Qué resuelve Vexly?

Estudiar desde apuntes largos o temarios en PDF suele fallar por dos motivos: **no saber cómo organizarse en el tiempo** y **leer de forma pasiva sin retener lo importante**.

Vexly automatiza la planificación y convierte la lectura pasiva en aprendizaje activo directamente desde el móvil:

1. **Sube tu temario (PDF):** Vexly extrae el contenido, identifica sus bloques/temas y calcula el esfuerzo estimado.
2. **Plan de estudio generado con IA:** Crea un cronograma realista por días con plazos estimados y objetivos concretos.
3. **Práctica activa multiformato:** Cada jornada incluye distintos tipos de tareas para reforzar la memoria:
   * **Flashcards (Cards):** Conceptos clave y aspectos importantes a repasar con volteo táctil.
   * **Preguntas de Verdadero y Falso:** Validación rápida con explicación inmediata.
   * **Preguntas de Múltiple Elección:** Tests tipo examen con retroalimentación detallada.
   * **Preguntas Cortas:** Respuesta abierta evaluada por la IA con puntuación y feedback personalizado.
4. **Biblioteca de Temario y Resúmenes Planificados:** Consulta el temario subido, navega por sus secciones y genera **resúmenes a medida** (breves, medios o detallados) que puedes **planificar por días o por semanas**.
5. **Misión Diaria, Calendario y Rachas:** Cada día tienes una meta clara y alcanzable. Al cumplirla, queda registrada en tu **calendario de estudio** y alimenta tu **racha activa** para fomentar el hábito diario.

---

## Stack Tecnológico

Vexly está diseñado para ser rápido, mantenible y **100% viable con coste \$0** usando capas gratuitas en la nube:

* **Frontend & Fullstack:** [Next.js (App Router)](https://nextjs.org/) + TypeScript + soporte **PWA**
* **Interfaz Mobile-First:** Tailwind CSS + shadcn/ui + Framer Motion
* **Estado y Validación:** TanStack Query + Zod
* **Base de Datos, Auth y Storage:** [Supabase](https://supabase.com/) (PostgreSQL + Auth SSR + Storage privado con RLS) + **Drizzle ORM**
* **Inteligencia Artificial:** [Vercel AI SDK (`ai`)](https://sdk.vercel.ai/) + **Google Gemini 2.5 Flash** (Free Tier vía Google AI Studio, con respaldo opcional en Groq / OpenRouter)
* **Procesamiento de PDFs:** `unpdf`
* **Hosting:** Vercel

---

## Documentación Técnica (`/docs`)

Toda la arquitectura, el modelo de datos, los pipelines de IA y el diseño de experiencia están documentados en detalle dentro de la carpeta [`docs/`](./docs/):

| Documento | Descripción |
| :--- | :--- |
| [**Stack Tecnológico**](./docs/stack-tecnologico.md) | Elección de tecnologías, justificación por capa, estrategia de coste \$0 (free tiers) y variables de entorno previstas. |
| [**Arquitectura del Sistema**](./docs/arquitectura.md) | Diagrama general, estructura de carpetas de Next.js App Router, flujos cliente-servidor-IA y modelo de seguridad (Auth + RLS + Storage privado). |
| [**Modelo de Datos**](./docs/modelo-de-datos.md) | Diagrama Entidad-Relación (ER), tablas PostgreSQL/Drizzle, contratos JSONB para cada tipo de tarea, índices y políticas RLS. |
| [**Flujos de IA y Esquemas Zod**](./docs/flujos-ia.md) | Pipelines con Vercel AI SDK + Gemini 2.5 Flash (análisis de PDF, plan de estudio, tareas, evaluación de preguntas cortas y resúmenes) y manejo de cuotas. |
| [**UX Mobile-First, Misiones y Rachas**](./docs/ux-mobile-first.md) | Navegación inferior móvil, diseño de pantallas, mecánicas de misión diaria, calendario de cumplimiento y algoritmo de rachas con soporte de zonas horarias. |

---

## Roadmap de Desarrollo

El proyecto está planificado en fases incrementales para validar rápido cada módulo en móvil:

* **Fase 0 — Diseño y Arquitectura** *(Completada)*
  * Definición del stack tecnológico, arquitectura del sistema, modelo de datos, pipelines de IA y UX mobile-first en [`/docs`](./docs/).
* **Fase 1 — Base del Proyecto e Infraestructura** *(Completada)*
  * Inicialización de Next.js + TypeScript + Tailwind + shadcn/ui + PWA.
  * Configuración de Supabase (Auth, PostgreSQL, Storage, RLS) y esquema inicial con Drizzle ORM.
  * Layout mobile-first con barra de navegación inferior (`Hoy`, `Plan`, `Temario`, `Calendario`).
* **Fase 2 — Subida de Temario y Motor de IA** *(Completada)*
  * Subida de PDFs a Supabase Storage + extracción de texto con `unpdf`.
  * Integración de Vercel AI SDK + Google Gemini 2.5 Flash con esquemas Zod.
  * Generación automática de secciones del temario y plan de estudio con plazos estimados.
* **Fase 3 — Modo Estudio y Tareas Interactivas** *(Completada)*
  * Componentes táctiles para Flashcards, Verdadero/Falso, Opción Múltiple y Preguntas Cortas con evaluación por IA.
  * Registro de intentos (`task_attempts`) y seguimiento de progreso por día y por plan.
* **Fase 4 — Vista de Temario y Resúmenes Planificados** *(Completada)*
  * Explorador de temario subido y visor del PDF original.
  * Generador de resúmenes en streaming (por documento o por sección) con planificación por días o semanas.
* **Fase 5 — Misión Diaria, Calendario y Rachas** *(Completada)*
  * Motor de misión diaria adaptado a la zona horaria del usuario.
  * Calendario mensual interactivo, registro en `streak_logs` y cálculo atómico de rachas actuales e históricas.
* **Fase 6 — Pulido PWA y Despliegue**
  * Optimización móvil, manejo de estados de carga/error, pruebas end-to-end y despliegue en Vercel.
