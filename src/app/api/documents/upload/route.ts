import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import {
  documents,
  documentSections,
  profiles,
  studyPlanDays,
  studyPlans,
  studyTasks,
  type StudyTaskPayload,
} from "@/db/schema";
import {
  analyzeDocumentAndBuildPlan,
  generateTasksForDay,
} from "@/lib/ai/analyze-document";
import { extractPdfContent, sliceSectionText } from "@/lib/pdf/extract";
import { createClient } from "@/lib/supabase/server";
import { addDaysIso, formatIsoDate } from "@/lib/utils/dates";

export const maxDuration = 60;

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const UploadParamsSchema = z.object({
  targetDays: z.coerce.number().int().min(1).max(30).default(7),
  dailyMinutes: z.coerce.number().int().min(10).max(180).default(30),
  difficulty: z
    .enum(["beginner", "intermediate", "advanced"])
    .default("intermediate"),
  customTitle: z.string().trim().max(120).optional(),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase no está configurado en el servidor." },
        { status: 500 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Debes iniciar sesión para subir un temario." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No se recibió ningún archivo PDF." },
        { status: 400 }
      );
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      return NextResponse.json(
        { error: "Solo se admiten archivos en formato PDF (.pdf)." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "El PDF debe pesar entre 1 KB y 15 MB." },
        { status: 400 }
      );
    }

    const parsedParams = UploadParamsSchema.safeParse({
      targetDays: formData.get("targetDays") ?? 7,
      dailyMinutes: formData.get("dailyMinutes") ?? 30,
      difficulty: formData.get("difficulty") ?? "intermediate",
      customTitle: formData.get("customTitle") || undefined,
    });

    if (!parsedParams.success) {
      return NextResponse.json(
        { error: "Los parámetros del plan de estudio no son válidos." },
        { status: 400 }
      );
    }

    const preferences = parsedParams.data;
    const db = getDb();

    // Asegura que el perfil existe (respaldo si el usuario existía antes del trigger)
    await db
      .insert(profiles)
      .values({
        id: user.id,
        displayName:
          (user.user_metadata?.full_name as string | undefined) ||
          user.email?.split("@")[0] ||
          "Estudiante",
        avatarUrl: (user.user_metadata?.avatar_url as string | undefined) ?? null,
      })
      .onConflictDoNothing();

    // 1. Extraer texto del PDF usando una copia del buffer (pdf.js desacopla el ArrayBuffer que recibe)
    const arrayBuffer = await file.arrayBuffer();
    const uploadBuffer = Buffer.from(arrayBuffer);
    const extracted = await extractPdfContent(arrayBuffer.slice(0));

    // 2. Subir PDF al bucket privado de Supabase Storage
    const documentId = crypto.randomUUID();
    const storagePath = `${user.id}/${documentId}.pdf`;

    const { error: uploadError } = await supabase.storage
      .from("documents")
      .upload(storagePath, uploadBuffer, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json(
        {
          error: `Error al guardar el PDF en Storage: ${uploadError.message}`,
        },
        { status: 500 }
      );
    }

    const fallbackTitle =
      preferences.customTitle || file.name.replace(/\.pdf$/i, "");

    // 3. Crear registro inicial del documento en estado processing
    await db.insert(documents).values({
      id: documentId,
      userId: user.id,
      title: fallbackTitle,
      fileName: file.name,
      storagePath,
      fileSizeBytes: file.size,
      pageCount: extracted.pageCount,
      extractedText: extracted.fullText,
      status: "processing",
    });

    try {
      // 4. Analizar temario y construir plan con Gemini 2.5 Flash
      const aiResult = await analyzeDocumentAndBuildPlan({
        annotatedText: extracted.annotatedText,
        pageCount: extracted.pageCount,
        fileName: file.name,
        preferences,
      });

      // 5. Guardar secciones estructuradas
      const insertedSections = await db
        .insert(documentSections)
        .values(
          aiResult.sections.map((section) => ({
            documentId,
            orderIndex: section.orderIndex,
            title: section.title,
            content: sliceSectionText(
              extracted.pages,
              section.pageStart,
              section.pageEnd
            ),
            pageStart: Math.min(section.pageStart, extracted.pageCount),
            pageEnd: Math.min(section.pageEnd, extracted.pageCount),
            estimatedMinutes: section.estimatedMinutes,
            keyConcepts: section.keyConcepts,
          }))
        )
        .returning();

      const sectionByOrder = new Map(
        insertedSections.map((s) => [s.orderIndex, s])
      );

      // 6. Guardar plan de estudio y días
      const today = new Date();
      const totalDays = aiResult.plan.days.length;
      const startDate = formatIsoDate(today);
      const targetEndDate = addDaysIso(today, Math.max(0, totalDays - 1));

      const [createdPlan] = await db
        .insert(studyPlans)
        .values({
          userId: user.id,
          documentId,
          title: preferences.customTitle || aiResult.plan.title,
          description: aiResult.summaryOverview,
          difficulty: preferences.difficulty,
          startDate,
          targetEndDate,
          totalEstimatedMinutes: aiResult.plan.totalEstimatedMinutes,
          status: "active",
        })
        .returning();

      const insertedDays = await db
        .insert(studyPlanDays)
        .values(
          aiResult.plan.days.map((day, idx) => ({
            planId: createdPlan.id,
            dayNumber: day.dayNumber,
            scheduledDate: addDaysIso(today, idx),
            focusTitle: day.focusTitle,
            estimatedMinutes: day.estimatedMinutes,
            status: "pending" as const,
            tasksGenerated: false,
          }))
        )
        .returning();

      // 7. Generar las tareas iniciales del Día 1
      const firstAiDay = aiResult.plan.days[0];
      const firstDbDay = insertedDays[0];

      if (firstAiDay && firstDbDay) {
        const daySections = firstAiDay.sectionIndexes
          .map((idx) => sectionByOrder.get(idx))
          .filter((s): s is NonNullable<typeof s> => Boolean(s));

        const sectionsForPrompt =
          daySections.length > 0 ? daySections : insertedSections.slice(0, 2);

        const generatedTasks = await generateTasksForDay({
          focusTitle: firstAiDay.focusTitle,
          difficulty: preferences.difficulty,
          sections: sectionsForPrompt.map((s) => ({
            orderIndex: s.orderIndex,
            title: s.title,
            content: s.content,
          })),
          taskMix: {
            flashcards: Math.max(1, Math.min(6, firstAiDay.recommendedTaskMix.flashcards || 2)),
            trueFalse: Math.max(1, Math.min(4, firstAiDay.recommendedTaskMix.trueFalse || 2)),
            multipleChoice: Math.max(1, Math.min(4, firstAiDay.recommendedTaskMix.multipleChoice || 2)),
            shortAnswer: Math.max(1, Math.min(3, firstAiDay.recommendedTaskMix.shortAnswer || 1)),
          },
        });

        const normalizedTasks: Array<{
          sectionIndex: number;
          taskType: "flashcard" | "true_false" | "multiple_choice" | "short_answer";
          payload: StudyTaskPayload;
        }> = [
          ...generatedTasks.flashcards.map((t) => ({
            sectionIndex: t.sectionIndex,
            taskType: "flashcard" as const,
            payload: {
              front: t.front,
              back: t.back,
              hint: t.hint,
              keyPoints: t.keyPoints,
            },
          })),
          ...generatedTasks.trueFalse.map((t) => ({
            sectionIndex: t.sectionIndex,
            taskType: "true_false" as const,
            payload: {
              statement: t.statement,
              correctAnswer: t.correctAnswer,
              explanation: t.explanation,
            },
          })),
          ...generatedTasks.multipleChoice.map((t) => ({
            sectionIndex: t.sectionIndex,
            taskType: "multiple_choice" as const,
            payload: {
              question: t.question,
              options: t.options.slice(0, 4),
              correctOptionId: t.correctOptionId,
              explanation: t.explanation,
            },
          })),
          ...generatedTasks.shortAnswer.map((t) => ({
            sectionIndex: t.sectionIndex,
            taskType: "short_answer" as const,
            payload: {
              question: t.question,
              referenceAnswer: t.referenceAnswer,
              rubricPoints: t.rubricPoints,
            },
          })),
        ];

        if (normalizedTasks.length > 0) {
          await db.insert(studyTasks).values(
            normalizedTasks.map((task, idx) => {
              const matchedSection = sectionByOrder.get(task.sectionIndex);
              return {
                planDayId: firstDbDay.id,
                sectionId:
                  matchedSection?.id ?? sectionsForPrompt[0]?.id ?? null,
                orderIndex: idx + 1,
                taskType: task.taskType,
                payload: task.payload,
                status: "pending" as const,
              };
            })
          );
        }

        await db
          .update(studyPlanDays)
          .set({ tasksGenerated: true })
          .where(eq(studyPlanDays.id, firstDbDay.id));
      }

      // 8. Marcar documento como listo
      await db
        .update(documents)
        .set({
          title: preferences.customTitle || aiResult.documentTitle,
          status: "ready",
        })
        .where(eq(documents.id, documentId));

      return NextResponse.json({
        documentId,
        planId: createdPlan.id,
        title: createdPlan.title,
        daysCount: insertedDays.length,
        sectionsCount: insertedSections.length,
      });
    } catch (aiError) {
      const message =
        aiError instanceof Error
          ? aiError.message
          : "Error inesperado al analizar el temario con IA.";

      await db
        .update(documents)
        .set({ status: "failed", errorMessage: message })
        .where(eq(documents.id, documentId));

      const isQuota =
        message.includes("429") ||
        message.toLowerCase().includes("quota") ||
        message.toLowerCase().includes("rate limit");

      return NextResponse.json(
        {
          error: isQuota
            ? "Se alcanzó temporalmente el límite gratuito de Gemini. Espera unos segundos y vuelve a intentarlo."
            : message,
        },
        { status: isQuota ? 429 : 500 }
      );
    }
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo procesar el archivo PDF.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
