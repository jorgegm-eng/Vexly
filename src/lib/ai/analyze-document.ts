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
  estimatedMinutes?: number;
  mode?: "daily" | "final";
}): Promise<DayTasksGeneration> {
  const {
    focusTitle,
    difficulty,
    sections,
    estimatedMinutes = 30,
    mode = "daily",
  } = params;

  const isFinal = mode === "final";
  const maxCharsPerSection = isFinal
    ? Math.max(3500, Math.floor(65_000 / Math.max(1, sections.length)))
    : 18_000;

  const sectionsContext = sections
    .map(
      (s) =>
        `### Sección ${s.orderIndex}: ${s.title}\n${s.content.slice(0, maxCharsPerSection)}`
    )
    .join("\n\n");

  const minTotal = isFinal
    ? Math.min(24, Math.max(12, sections.length * 2))
    : Math.max(6, Math.min(10, Math.round(estimatedMinutes / 5)));
  const maxTotal = isFinal ? 28 : 15;

  return generateObjectWithFallback({
    schema: DayTasksSchema,
    temperature: 0.4,
    system: `Eres el diseñador pedagógico y generador de ejercicios de Vexly. Decides la cantidad óptima y el mejor tipo de ejercicios según la naturaleza del temario.
Reglas estrictas:
- Basa TODAS las tarjetas y preguntas exclusivamente en el texto del temario proporcionado. No inventes datos externos.
- Nivel: ${DIFFICULTY_LABEL[difficulty]}.
- TÚ decides cuántos ejercicios crear en cada categoría ("flashcards", "trueFalse", "multipleChoice", "shortAnswer") según lo que mejor ayude a dominar este contenido:
  * Temas con definiciones/clasificaciones/datos → prioriza más flashcards y verdadero/falso.
  * Temas de procesos, razonamiento o casos prácticos → prioriza más múltiple elección y preguntas cortas.
- Guardarraíles obligatorios:
  * Total de ejercicios sumando las 4 categorías: entre ${minTotal} y ${maxTotal} ejercicios (sin relleno repetitivo).
  * Incluye variedad: al menos 1 elemento en cada una de las 4 categorías si el texto lo permite.
  * ${
    isFinal
      ? `MODO TEMA COMPLETO: debes cubrir TODAS las ${sections.length} secciones proporcionadas (al menos 1-2 ejercicios por cada sección) para validar el dominio global del temario entero.`
      : `Sesión diseñada para ~${estimatedMinutes} minutos de estudio en móvil.`
  }
  * En "multipleChoice", cada pregunta debe tener exactamente 4 opciones con id "a", "b", "c", "d" (1 correcta y 3 distractoras plausibles).
  * En "shortAnswer", incluye una respuesta de referencia clara y 2-4 puntos clave en rubricPoints.
- Cada ejercicio debe indicar el sectionIndex correspondiente al tema del que proviene.
- Redacción en español clara, concisa y directa para leer cómodamente en móvil.`,
    prompt: `${isFinal ? "Módulo final (Tema completo)" : "Jornada de estudio"}: ${focusTitle}

Contenido del temario:
${sectionsContext}`,
  });
}
