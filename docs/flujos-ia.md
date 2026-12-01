# Flujos de IA y Esquemas Estructurados — Vexly

Este documento especifica cómo **Vexly** integra **Vercel AI SDK (`ai`)** con **Google Gemini (Free Tier)** y los 4 pipelines reales implementados en `src/lib/ai/`.

---

## 1. Cadena de Modelos y Resiliencia (`src/lib/ai/provider.ts`)

* **Modelo principal:** `gemini-3.5-flash-lite` (`15 RPM`, `250K TPM`, **`500 RPD`** en Free Tier).
* **Fallback automático:** `gemini-3.8-flash` (`5 RPM`, `250K TPM`, `20 RPD`).
* **Override opcional:** variable `GEMINI_MODEL` en `.env.local` para anteponer cualquier modelo concreto.
* **Helpers centralizados:**
  * `generateObjectWithFallback(...)` para salidas JSON estrictamente validadas con Zod.
  * `generateTextWithFallback(...)` para resúmenes en Markdown.
  * Ante errores `503` (*high demand*), `429` (*rate limit*) o `404`, salta automáticamente al siguiente modelo de la cadena (`maxRetries: 1` por modelo).

---

## 2. Pipeline 1: Análisis de PDF y Creación del Plan (`analyze-document.ts`)

**Disparador:** `POST /api/documents/upload` al subir un PDF en `/syllabus` con `targetDays` (`3 / 7 / 14 / 30`), `dailyMinutes` (`15 / 30 / 45 / 60`), `difficulty` (`beginner / intermediate / advanced`) y `customTitle` opcional.

**Proceso:**
1. Se clona el `ArrayBuffer` (una copia para `unpdf`, un `Buffer` independiente para Supabase Storage).
2. `unpdf` extrae el texto página por página (`[Página N]`), limpia caracteres y valida que el PDF no sea un escaneo sin texto.
3. `analyzeDocumentAndBuildPlan(...)` invoca `generateObjectWithFallback` con `StudyPlanGenerationSchema`:
   * Divide el PDF en `sections` (`orderIndex`, `title`, `pageStart`, `pageEnd`, `estimatedMinutes`, `keyConcepts`).
   * Diseña el `plan` con `days` (`dayNumber`, `focusTitle`, `sectionIndexes`, `estimatedMinutes`, `recommendedTaskMix`).
4. En el mismo flujo se generan las tareas del **Día 1** y se guarda todo en PostgreSQL. Los días 2..N se generan bajo demanda al abrirlos (`POST /api/plans/days/[dayId]/generate`).

---

## 3. Pipeline 2: Generación Adaptativa de Tareas ("Libertad con Guardarraíles")

**Disparador:** Día 1 (al subir el PDF), Días 2..N (al entrar por primera vez) o **Módulo Final · Tema Completo** (`/session/final/[planId]`).

### Esquema Compatible con Gemini Structured Outputs (`DayTasksSchema`)
Para evitar inconsistencias de `anyOf/oneOf` (`discriminatedUnion`) en Gemini JSON Schema, el esquema usa **4 listas explícitas planas**:

```ts
const DayTasksSchema = z.object({
  flashcards: z.array(z.object({
    sectionIndex: z.number().int(),
    front: z.string(),
    back: z.string(),
    hint: z.string().optional(),
    keyPoints: z.array(z.string()),
  })),
  trueFalse: z.array(z.object({
    sectionIndex: z.number().int(),
    statement: z.string(),
    correctAnswer: z.boolean(),
    explanation: z.string(),
  })),
  multipleChoice: z.array(z.object({
    sectionIndex: z.number().int(),
    question: z.string(),
    options: z.array(z.object({ id: z.enum(["a", "b", "c", "d"]), text: z.string() })),
    correctOptionId: z.enum(["a", "b", "c", "d"]),
    explanation: z.string(),
  })),
  shortAnswer: z.array(z.object({
    sectionIndex: z.number().int(),
    question: z.string(),
    referenceAnswer: z.string(),
    rubricPoints: z.array(z.string()),
  })),
});
```

### Reglas de Libertad con Guardarraíles
La IA decide cuántos ejercicios crear de cada formato según el tipo de contenido (definiciones → más flashcards y V/F; procesos/análisis → más opción múltiple y preguntas cortas), respetando:
* **Modo jornada diaria (`mode: "daily"`):** entre **6 y 15 ejercicios** proporcionados a `estimatedMinutes`, con variedad de formatos y estrictamente basados en el texto del PDF.
* **Modo tema completo (`mode: "final"`):** entre **12 y 28 ejercicios**, exigiendo cubrir **todas las secciones del documento** (al menos 1–2 ejercicios por sección).

---

## 4. Pipeline 3: Corrección por Lote de Preguntas Cortas (`evaluate-answer.ts`)

**Disparador:** Al finalizar cualquier sesión de estudio (`StudySessionRunner`), todas las preguntas cortas respondidas durante la sesión se envían juntas en **1 única petición** a `POST /api/tasks/evaluate-batch`.

### Esquema Zod de Salida (`BatchShortAnswerEvaluationSchema`)
```ts
const BatchShortAnswerEvaluationSchema = z.object({
  evaluations: z.array(
    z.object({
      taskId: z.string(),
      isCorrect: z.boolean(),
      score: z.number().int(),
      matchedPoints: z.array(z.string()),
      missingPoints: z.array(z.string()),
      feedback: z.string(),
    })
  ),
});
```

* Evalúa comprensión conceptual frente a `referenceAnswer` y `rubricPoints`.
* `score >= 70` → `isCorrect: true` y tarea `completed`; `< 70` → `needs_review`.
* Registra cada intento en `task_attempts`, actualiza el estado del día y suma la actividad en la **Misión Diaria** y **Rachas** en una sola pasada.

---

## 5. Pipeline 4: Resúmenes Planificados en Markdown (`generate-summary.ts`)

**Disparador:** `POST /api/ai/summary` desde `/syllabus/[documentId]`.

* Permite resumir el **documento completo** o una **sección concreta** con extensión `brief` (~180–280 palabras), `medium` (~350–550) o `detailed` (~650–950).
* Devuelve Markdown limpio estructurado en 4 bloques (*Idea principal*, *Puntos clave*, *Definiciones o datos esenciales* y *Checklist de repaso rápido*) y lo persiste en `summaries` planificado **por día** (`scheduled_date`) o **por semana** (`scheduled_week` + `scheduled_week_start`).
