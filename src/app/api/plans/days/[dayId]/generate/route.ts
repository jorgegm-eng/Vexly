import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  documentSections,
  studyPlanDays,
  studyPlans,
  studyTasks,
  type StudyTaskPayload,
} from "@/db/schema";
import { generateTasksForDay } from "@/lib/ai/analyze-document";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

export async function POST(
  _request: Request,
  context: { params: Promise<{ dayId: string }> }
) {
  try {
    const { dayId } = await context.params;
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase no está configurado." },
        { status: 500 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Debes iniciar sesión." },
        { status: 401 }
      );
    }

    const db = getDb();
    const rows = await db
      .select({
        day: studyPlanDays,
        plan: studyPlans,
      })
      .from(studyPlanDays)
      .innerJoin(studyPlans, eq(studyPlanDays.planId, studyPlans.id))
      .where(eq(studyPlanDays.id, dayId))
      .limit(1);

    const record = rows[0];
    if (!record || record.plan.userId !== user.id) {
      return NextResponse.json(
        { error: "Jornada de estudio no encontrada." },
        { status: 404 }
      );
    }

    const { day, plan } = record;

    // Si ya estaban generadas, devolvemos las tareas existentes
    if (day.tasksGenerated) {
      const existing = await db
        .select()
        .from(studyTasks)
        .where(eq(studyTasks.planDayId, day.id))
        .orderBy(asc(studyTasks.orderIndex));

      return NextResponse.json({ tasks: existing, alreadyGenerated: true });
    }

    const [allDays, sections] = await Promise.all([
      db
        .select({ id: studyPlanDays.id, dayNumber: studyPlanDays.dayNumber })
        .from(studyPlanDays)
        .where(eq(studyPlanDays.planId, plan.id))
        .orderBy(asc(studyPlanDays.dayNumber)),
      db
        .select()
        .from(documentSections)
        .where(eq(documentSections.documentId, plan.documentId))
        .orderBy(asc(documentSections.orderIndex)),
    ]);

    if (sections.length === 0) {
      return NextResponse.json(
        { error: "Este documento no tiene secciones disponibles para generar tareas." },
        { status: 400 }
      );
    }

    // Si dayNumber === 0 es el Módulo Final (Tema completo): abarca todas las secciones
    const isFinalModule = day.dayNumber === 0;
    const regularDaysCount = Math.max(
      1,
      allDays.filter((d) => d.dayNumber > 0).length
    );

    let daySections = sections;
    if (!isFinalModule) {
      const ratioStart = (day.dayNumber - 1) / regularDaysCount;
      const ratioEnd = day.dayNumber / regularDaysCount;
      const startIdx = Math.min(
        sections.length - 1,
        Math.floor(ratioStart * sections.length)
      );
      const endIdx = Math.max(
        startIdx + 1,
        Math.min(sections.length, Math.ceil(ratioEnd * sections.length))
      );
      daySections = sections.slice(startIdx, endIdx);
    }

    const sectionByOrder = new Map(sections.map((s) => [s.orderIndex, s]));

    const generated = await generateTasksForDay({
      focusTitle: day.focusTitle,
      difficulty: plan.difficulty,
      estimatedMinutes: day.estimatedMinutes,
      mode: isFinalModule ? "final" : "daily",
      sections: daySections.map((s) => ({
        orderIndex: s.orderIndex,
        title: s.title,
        content: s.content,
      })),
    });

    const normalized: Array<{
      sectionIndex: number;
      taskType: "flashcard" | "true_false" | "multiple_choice" | "short_answer";
      payload: StudyTaskPayload;
    }> = [
      ...generated.flashcards.map((t) => ({
        sectionIndex: t.sectionIndex,
        taskType: "flashcard" as const,
        payload: {
          front: t.front,
          back: t.back,
          hint: t.hint,
          keyPoints: t.keyPoints,
        },
      })),
      ...generated.trueFalse.map((t) => ({
        sectionIndex: t.sectionIndex,
        taskType: "true_false" as const,
        payload: {
          statement: t.statement,
          correctAnswer: t.correctAnswer,
          explanation: t.explanation,
        },
      })),
      ...generated.multipleChoice.map((t) => ({
        sectionIndex: t.sectionIndex,
        taskType: "multiple_choice" as const,
        payload: {
          question: t.question,
          options: t.options.slice(0, 4),
          correctOptionId: t.correctOptionId,
          explanation: t.explanation,
        },
      })),
      ...generated.shortAnswer.map((t) => ({
        sectionIndex: t.sectionIndex,
        taskType: "short_answer" as const,
        payload: {
          question: t.question,
          referenceAnswer: t.referenceAnswer,
          rubricPoints: t.rubricPoints,
        },
      })),
    ];

    const inserted = await db
      .insert(studyTasks)
      .values(
        normalized.map((task, idx) => ({
          planDayId: day.id,
          sectionId:
            sectionByOrder.get(task.sectionIndex)?.id ??
            daySections[0]?.id ??
            null,
          orderIndex: idx + 1,
          taskType: task.taskType,
          payload: task.payload,
          status: "pending" as const,
        }))
      )
      .returning();

    await db
      .update(studyPlanDays)
      .set({ tasksGenerated: true })
      .where(eq(studyPlanDays.id, day.id));

    return NextResponse.json({ tasks: inserted, alreadyGenerated: false });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudieron generar las tareas para esta jornada.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
