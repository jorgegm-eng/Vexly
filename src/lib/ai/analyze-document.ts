import { generateObjectWithFallback } from "./provider";
import {
  DayTasksSchema,
  StudyPlanGenerationSchema,
  type DayTasksGeneration,
  type StudyPlanGeneration,
} from "./schemas";

export type PlanPreferences = {
  targetDays: number;
  dailyMinutes: number;
  difficulty: "beginner" | "intermediate" | "advanced";
  customTitle?: string;
};

const DIFFICULTY_LABEL: Record<PlanPreferences["difficulty"], string> = {
  beginner: "Básico (conceptos fundamentales y explicaciones accesibles)",
  intermediate: "Intermedio (comprensión sólida y aplicación práctica)",
  advanced: "Avanzado (matices técnicos, casos complejos y análisis crítico)",
};

export async function analyzeDocumentAndBuildPlan(params: {
  annotatedText: string;
  pageCount: number;
  fileName: string;
  preferences: PlanPreferences;
}): Promise<StudyPlanGeneration> {
  const { annotatedText, pageCount, fileName, preferences } = params;

  return generateObjectWithFallback({
    schema: StudyPlanGenerationSchema,
    temperature: 0.3,
    system: `Eres un tutor pedagógico experto de Vexly. Analizas temarios en PDF y diseñas planes de estudio realistas, claros y motivadores pensados para estudiar desde el móvil.
Reglas estrictas:
- Responde en español (salvo que el temario esté claramente en otro idioma y requiera mantener términos técnicos originales).
- Divide el temario en secciones lógicas ordenadas (orderIndex desde 1), indicando pageStart y pageEnd válidos entre 1 y ${pageCount}.
- Distribuye el estudio en exactamente ${preferences.targetDays} días (o menos si el temario es muy corto, mínimo 1 día), respetando una dedicación aproximada de ${preferences.dailyMinutes} minutos por día.
- Nivel pedagógico: ${DIFFICULTY_LABEL[preferences.difficulty]}.
- Cada día debe referenciar al menos un orderIndex de las secciones creadas y recomendar una mezcla equilibrada de tareas (flashcards, verdadero/falso, múltiple elección y pregunta corta).`,
    prompt: `Nombre del archivo: ${fileName}
${preferences.customTitle ? `Título sugerido por el estudiante: ${preferences.customTitle}\n` : ""}Total de páginas: ${pageCount}

Contenido del temario:
${annotatedText}`,
  });
}

export async function generateTasksForDay(params: {
  focusTitle: string;
  difficulty: PlanPreferences["difficulty"];
  sections: Array<{ orderIndex: number; title: string; content: string }>;
  taskMix: {
    flashcards: number;
    trueFalse: number;
    multipleChoice: number;
    shortAnswer: number;
  };
}): Promise<DayTasksGeneration> {
  const { focusTitle, difficulty, sections, taskMix } = params;

  const sectionsContext = sections
    .map(
      (s) =>
        `### Sección ${s.orderIndex}: ${s.title}\n${s.content.slice(0, 18_000)}`
    )
    .join("\n\n");

  return generateObjectWithFallback({
    schema: DayTasksSchema,
    temperature: 0.4,
    system: `Eres el generador de tareas interactivas de Vexly. Creas ejercicios breves, precisos y excelentes para estudiar desde el móvil.
Reglas estrictas:
- Basa TODAS las tarjetas y preguntas exclusivamente en el texto del temario proporcionado. No inventes datos externos.
- Nivel: ${DIFFICULTY_LABEL[difficulty]}.
- Genera exactamente:
  - ${taskMix.flashcards} elementos en "flashcards"
  - ${taskMix.trueFalse} elementos en "trueFalse"
  - ${taskMix.multipleChoice} elementos en "multipleChoice" (cada una con exactamente 4 opciones con id "a", "b", "c", "d", donde solo una sea correcta y las distractoras sean plausibles)
  - ${taskMix.shortAnswer} elementos en "shortAnswer" (con respuesta de referencia clara y 2-4 puntos clave en rubricPoints)
- Cada elemento debe indicar el sectionIndex correspondiente al tema del que proviene.
- Redacción clara en español, concisa y directa.`,
    prompt: `Jornada de estudio: ${focusTitle}

Contenido del temario para esta jornada:
${sectionsContext}`,
  });
}
