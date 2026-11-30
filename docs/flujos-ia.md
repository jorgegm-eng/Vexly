# Flujos de IA y Esquemas Estructurados — Vexly

Este documento especifica cómo **Vexly** integra **Vercel AI SDK (`ai`)** con **Google Gemini 2.5 Flash (Free Tier)** y cómo garantiza respuestas consistentes, económicas y seguras en los 4 pipelines de IA de la aplicación.

---

## 1. Principios de Diseño de la Capa IA

1. **Salidas 100% tipadas con Zod (`generateObject`):** Los planes de estudio, flashcards y quizzes nunca se parsean con regex desde texto libre. Se exige un esquema Zod estricto que valida la estructura antes de guardar en PostgreSQL.
2. **Streaming para contenido largo (`streamText`):** Los resúmenes del temario se muestran progresivamente al usuario en móvil para reducir la percepción de latencia.
3. **Abstracción de proveedor (`src/lib/ai/provider.ts`):**
   * **Modelo principal:** `google('gemini-2.5-flash')` vía Google AI Studio (Free Tier).
   * **Modelo fallback opcional:** `groq('llama-3.3-70b-versatile')` o `openrouter('...:free')` en caso de error `429` o indisponibilidad temporal.
4. **Cero regeneraciones innecesarias:** Todo resultado de la IA se persiste en Supabase (`document_sections`, `study_plans`, `study_tasks`, `summaries`).

---

## 2. Pipeline 1: Análisis de PDF y Creación del Plan de Estudio

**Disparador:** El usuario sube un PDF en `/syllabus/upload` e indica:
* Fecha objetivo (o duración deseada en días/semanas).
* Tiempo disponible aproximado al día (ej. 20 min, 45 min, 60 min).
* Nivel de profundidad (`beginner`, `intermediate`, `advanced`).

**Proceso:**
1. `unpdf` extrae el texto por páginas del PDF.
2. Se limpia el texto (cabeceras/pies repetitivos, saltos de línea rotos) y se calcula el volumen aproximado de palabras.
3. Se invoca `generateObject` con Gemini 2.5 Flash enviando el texto estructurado por páginas y las preferencias del usuario.

### Esquema Zod de Salida (Análisis + Plan)
```ts
const StudyPlanGenerationSchema = z.object({
  documentTitle: z.string().min(3).max(120),
  summaryOverview: z.string().max(500),
  sections: z.array(
    z.object({
      orderIndex: z.number().int().min(1),
      title: z.string(),
      pageStart: z.number().int().min(1),
      pageEnd: z.number().int().min(1),
      estimatedMinutes: z.number().int().min(5).max(240),
      keyConcepts: z.array(z.string()).min(2).max(8),
    })
  ).min(1),
  plan: z.object({
    title: z.string(),
    totalEstimatedMinutes: z.number().int().positive(),
    days: z.array(
      z.object({
        dayNumber: z.number().int().min(1),
        focusTitle: z.string(),
        sectionIndexes: z.array(z.number().int().min(1)),
        estimatedMinutes: z.number().int().min(10).max(180),
        recommendedTaskMix: z.object({
          flashcards: z.number().int().min(1).max(10),
          trueFalse: z.number().int().min(0).max(6),
          multipleChoice: z.number().int().min(0).max(6),
          shortAnswer: z.number().int().min(0).max(4),
        }),
      })
    ).min(1),
  }),
});
```

> **Optimización Free Tier:** En el paso inicial solo se genera la estructura del plan y las tareas del **Día 1** (y opcionalmente Día 2). Los días posteriores se generan bajo demanda cuando el usuario entra al día o pulsa *"Preparar siguiente día"*, evitando respuestas gigantes que agoten tokens o timeouts en Vercel.

---

## 3. Pipeline 2: Generación de Tareas de una Jornada

**Disparador:** Al crear el Día 1 del plan o cuando el usuario accede a un `study_plan_day` con `tasks_generated = false`.

**Entrada:** Texto exacto de las `document_sections` asignadas a ese día + `recommendedTaskMix` + nivel de dificultad.

### Esquema Zod de Salida (Lote de Tareas)
```ts
const DayTasksSchema = z.object({
  tasks: z.array(
    z.discriminatedUnion("taskType", [
      z.object({
        taskType: z.literal("flashcard"),
        sectionIndex: z.number().int(),
        front: z.string(),
        back: z.string(),
        hint: z.string().optional(),
        keyPoints: z.array(z.string()).max(4),
      }),
      z.object({
        taskType: z.literal("true_false"),
        sectionIndex: z.number().int(),
        statement: z.string(),
        correctAnswer: z.boolean(),
        explanation: z.string(),
      }),
      z.object({
        taskType: z.literal("multiple_choice"),
        sectionIndex: z.number().int(),
        question: z.string(),
        options: z.array(
          z.object({ id: z.enum(["a", "b", "c", "d"]), text: z.string() })
        ).length(4),
        correctOptionId: z.enum(["a", "b", "c", "d"]),
        explanation: z.string(),
      }),
      z.object({
        taskType: z.literal("short_answer"),
        sectionIndex: z.number().int(),
        question: z.string(),
        referenceAnswer: z.string(),
        rubricPoints: z.array(z.string()).min(2).max(4),
      }),
    ])
  ),
});
```

**Reglas del prompt:**
* Todas las preguntas deben basarse **estrictamente en el temario subido** (evitar alucinaciones o datos externos).
* Idioma automático coincidente con el del documento (español por defecto si hay ambigüedad).
* Explicaciones breves y pedagógicas pensadas para leerse en pantalla móvil.

---

## 4. Pipeline 3: Evaluación de Preguntas Cortas

**Disparador:** El usuario escribe su respuesta a una tarea de tipo `short_answer` y pulsa **Comprobar**.

**Entrada (muy compacta, < 400 tokens):**
* Pregunta (`question`)
* Respuesta de referencia (`referenceAnswer`)
* Puntos de rúbrica (`rubricPoints`)
* Respuesta del usuario (`userAnswer`)

### Esquema Zod de Salida (Evaluación)
```ts
const ShortAnswerEvaluationSchema = z.object({
  isCorrect: z.boolean(),
  score: z.number().int().min(0).max(100),
  matchedPoints: z.array(z.string()),
  missingPoints: z.array(z.string()),
  feedback: z.string().max(320),
});
```

* Si `score >= 70`, se marca `isCorrect: true` y la tarea pasa a `completed`.
* Si `score < 70`, la tarea puede marcarse como `needs_review` para que el usuario la reintente o la repase después.

---

## 5. Pipeline 4: Generación y Planificación de Resúmenes

**Disparador:** Desde el apartado de **Temario (`/syllabus/[documentId]`)**, el usuario selecciona el documento completo o una o varias secciones, elige la extensión (`brief`, `medium`, `detailed`) y decide si planificar su lectura por **días** o por **semanas**.

**Proceso:**
1. Se envía únicamente el texto de las secciones seleccionadas a `/api/ai/summary` usando `streamText`.
2. El modelo devuelve Markdown bien estructurado:
   * Idea principal / objetivo del tema.
   * Conceptos clave en viñetas.
   * Definiciones o fórmulas destacadas.
   * Checklist rápida de repaso.
3. Al finalizar el stream (`onFinish`), el servidor guarda el resumen en la tabla `summaries` junto con su `plan_granularity` (`day` o `week`) y `scheduled_date` / `scheduled_week`.

---

## 6. Manejo de Errores y Cuotas Gratuitas

| Escenario | Estrategia en Vexly |
| :--- | :--- |
| **Rate limit (`429`) en Gemini** | Reintento automático (máx. 2 intentos con backoff) → si persiste, *fallback* al proveedor secundario gratuito (Groq/OpenRouter) o aviso amigable en UI *"El tutor IA está descansando unos segundos, reintenta ahora"*. |
| **PDF escaneado sin capa de texto** | `unpdf` detecta muy pocos caracteres por página → en MVP se informa al usuario que el PDF parece ser una imagen escaneada (dejando preparado un futuro soporte OCR/Visión con Gemini Multimodal). |
| **JSON malformado por el LLM** | `generateObject` de Vercel AI SDK valida con Zod; si falla el esquema, realiza un reintento automático con modo estricto. |
| **Documento muy extenso** | Si supera el umbral configurado, se procesa por bloques de secciones secuenciales en lugar de un único prompt monolítico. |
