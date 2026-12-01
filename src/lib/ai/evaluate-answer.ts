import { generateObjectWithFallback } from "./provider";
import {
  BatchShortAnswerEvaluationSchema,
  ShortAnswerEvaluationSchema,
  type ShortAnswerEvaluation,
} from "./schemas";

export async function evaluateShortAnswer(params: {
  question: string;
  referenceAnswer: string;
  rubricPoints: string[];
  userAnswer: string;
}): Promise<ShortAnswerEvaluation> {
  const { question, referenceAnswer, rubricPoints, userAnswer } = params;

  const result = await generateObjectWithFallback({
    schema: ShortAnswerEvaluationSchema,
    temperature: 0.2,
    system: `Eres un tutor pedagógico de Vexly que corrige respuestas cortas de estudiantes en español.
Reglas estrictas:
- Evalúa la comprensión conceptual, no la coincidencia literal palabra por palabra.
- Asigna un "score" entero de 0 a 100.
- Marca "isCorrect": true si score >= 70, false en caso contrario.
- En "matchedPoints" lista los puntos clave que el estudiante sí cubrió (puede estar vacío).
- En "missingPoints" lista los puntos clave que faltaron o fueron imprecisos (puede estar vacío si acertó todo).
- En "feedback" escribe 1-2 frases breves, claras y alentadoras (máx. 260 caracteres).`,
    prompt: `Pregunta: ${question}

Respuesta de referencia: ${referenceAnswer}

Puntos clave de rúbrica:
${rubricPoints.map((p, i) => `${i + 1}. ${p}`).join("\n")}

Respuesta del estudiante:
${userAnswer}`,
  });

  const clampedScore = Math.max(0, Math.min(100, Math.round(result.score)));
  return {
    ...result,
    score: clampedScore,
    isCorrect: clampedScore >= 70,
  };
}

export async function evaluateShortAnswersBatch(
  items: Array<{
    taskId: string;
    question: string;
    referenceAnswer: string;
    rubricPoints: string[];
    userAnswer: string;
  }>
): Promise<Array<ShortAnswerEvaluation & { taskId: string }>> {
  if (items.length === 0) return [];

  const formattedItems = items
    .map(
      (item, idx) => `--- PREGUNTA ${idx + 1} (taskId: ${item.taskId}) ---
Pregunta: ${item.question}
Respuesta de referencia: ${item.referenceAnswer}
Puntos clave: ${item.rubricPoints.join(" | ")}
Respuesta del estudiante: ${item.userAnswer}`
    )
    .join("\n\n");

  const result = await generateObjectWithFallback({
    schema: BatchShortAnswerEvaluationSchema,
    temperature: 0.2,
    system: `Eres un tutor pedagógico de Vexly que corrige un lote de respuestas cortas de un estudiante en español.
Reglas estrictas:
- Devuelve exactamente una evaluación por cada taskId recibido, conservando el taskId exacto.
- Evalúa la comprensión conceptual, no la coincidencia literal.
- Asigna un "score" entero de 0 a 100.
- Marca "isCorrect": true si score >= 70, false en caso contrario.
- Lista en "matchedPoints" los puntos cubiertos y en "missingPoints" los que faltaron.
- En "feedback" escribe 1-2 frases breves, claras y alentadoras.`,
    prompt: formattedItems,
  });

  const byId = new Map(result.evaluations.map((e) => [e.taskId, e]));

  return items.map((item) => {
    const found = byId.get(item.taskId);
    if (!found) {
      return {
        taskId: item.taskId,
        isCorrect: false,
        score: 0,
        matchedPoints: [],
        missingPoints: item.rubricPoints,
        feedback: "No se pudo evaluar esta respuesta en el lote. Inténtalo de nuevo.",
      };
    }
    const clampedScore = Math.max(0, Math.min(100, Math.round(found.score)));
    return {
      taskId: item.taskId,
      score: clampedScore,
      isCorrect: clampedScore >= 70,
      matchedPoints: found.matchedPoints,
      missingPoints: found.missingPoints,
      feedback: found.feedback,
    };
  });
}
