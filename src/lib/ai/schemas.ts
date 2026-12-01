import { z } from "zod";

export const StudyPlanGenerationSchema = z.object({
  documentTitle: z
    .string()
    .describe("Título claro y conciso del temario (máx. 100 caracteres)"),
  summaryOverview: z
    .string()
    .describe("Resumen breve de 2-3 frases explicando qué aprenderá el estudiante"),
  sections: z
    .array(
      z.object({
        orderIndex: z.number().int(),
        title: z.string(),
        pageStart: z.number().int(),
        pageEnd: z.number().int(),
        estimatedMinutes: z.number().int(),
        keyConcepts: z.array(z.string()),
      })
    )
    .min(1),
  plan: z.object({
    title: z.string(),
    totalEstimatedMinutes: z.number().int(),
    days: z
      .array(
        z.object({
          dayNumber: z.number().int(),
          focusTitle: z.string(),
          sectionIndexes: z.array(z.number().int()),
          estimatedMinutes: z.number().int(),
          recommendedTaskMix: z.object({
            flashcards: z.number().int(),
            trueFalse: z.number().int(),
            multipleChoice: z.number().int(),
            shortAnswer: z.number().int(),
          }),
        })
      )
      .min(1),
  }),
});

export type StudyPlanGeneration = z.infer<typeof StudyPlanGenerationSchema>;

// Sin discriminatedUnion (anyOf/oneOf) para máxima compatibilidad con Gemini Structured Outputs
export const DayTasksSchema = z.object({
  flashcards: z.array(
    z.object({
      sectionIndex: z.number().int(),
      front: z.string().describe("Pregunta o concepto clave en el anverso"),
      back: z.string().describe("Explicación clara en el reverso"),
      hint: z.string().optional().describe("Pista opcional breve"),
      keyPoints: z.array(z.string()).describe("2 a 3 puntos clave cortos"),
    })
  ),
  trueFalse: z.array(
    z.object({
      sectionIndex: z.number().int(),
      statement: z.string().describe("Afirmación para evaluar como verdadera o falsa"),
      correctAnswer: z.boolean(),
      explanation: z.string().describe("Explicación breve de por qué es verdadera o falsa"),
    })
  ),
  multipleChoice: z.array(
    z.object({
      sectionIndex: z.number().int(),
      question: z.string(),
      options: z.array(
        z.object({
          id: z.enum(["a", "b", "c", "d"]),
          text: z.string(),
        })
      ),
      correctOptionId: z.enum(["a", "b", "c", "d"]),
      explanation: z.string(),
    })
  ),
  shortAnswer: z.array(
    z.object({
      sectionIndex: z.number().int(),
      question: z.string(),
      referenceAnswer: z.string(),
      rubricPoints: z.array(z.string()).describe("2 a 4 conceptos clave esperados"),
    })
  ),
});

export type DayTasksGeneration = z.infer<typeof DayTasksSchema>;

export const ShortAnswerEvaluationSchema = z.object({
  isCorrect: z.boolean(),
  score: z.number().int(),
  matchedPoints: z.array(z.string()),
  missingPoints: z.array(z.string()),
  feedback: z.string(),
});

export type ShortAnswerEvaluation = z.infer<typeof ShortAnswerEvaluationSchema>;

export const BatchShortAnswerEvaluationSchema = z.object({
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

export type BatchShortAnswerEvaluation = z.infer<
  typeof BatchShortAnswerEvaluationSchema
>;
