import { eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import {
  studyPlanDays,
  studyPlans,
  studyTasks,
  taskAttempts,
  type ShortAnswerPayload,
} from "@/db/schema";
import { evaluateShortAnswersBatch } from "@/lib/ai/evaluate-answer";
import { recordStudyActivity } from "@/lib/gamification/engine";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 60;

const BatchBodySchema = z.object({
  items: z
    .array(
      z.object({
        taskId: z.string().uuid(),
        answer: z.string().trim().min(1),
        durationSeconds: z.number().int().min(0).max(3600).optional(),
      })
    )
    .min(1)
    .max(20),
});

export async function POST(request: Request) {
  try {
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

    const bodyJson = await request.json().catch(() => null);
    const parsed = BatchBodySchema.safeParse(bodyJson);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Lote de respuestas inválido." },
        { status: 400 }
      );
    }

    const db = getDb();
    const taskIds = parsed.data.items.map((i) => i.taskId);

    const rows = await db
      .select({
        task: studyTasks,
        day: studyPlanDays,
        plan: studyPlans,
      })
      .from(studyTasks)
      .innerJoin(studyPlanDays, eq(studyTasks.planDayId, studyPlanDays.id))
      .innerJoin(studyPlans, eq(studyPlanDays.planId, studyPlans.id))
      .where(inArray(studyTasks.id, taskIds));

    const ownedById = new Map(
      rows
        .filter((r) => r.plan.userId === user.id && r.task.taskType === "short_answer")
        .map((r) => [r.task.id, r])
    );

    const toEvaluate = parsed.data.items
      .map((item) => {
        const record = ownedById.get(item.taskId);
        if (!record) return null;
        const payload = record.task.payload as ShortAnswerPayload;
        return {
          taskId: item.taskId,
          question: payload.question,
          referenceAnswer: payload.referenceAnswer,
          rubricPoints: payload.rubricPoints,
          userAnswer: item.answer,
          durationSeconds: item.durationSeconds,
          dayId: record.day.id,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (toEvaluate.length === 0) {
      return NextResponse.json(
        { error: "No se encontraron preguntas cortas válidas para evaluar." },
        { status: 404 }
      );
    }

    // 1 sola llamada a Gemini para todo el lote
    const evaluations = await evaluateShortAnswersBatch(
      toEvaluate.map((item) => ({
        taskId: item.taskId,
        question: item.question,
        referenceAnswer: item.referenceAnswer,
        rubricPoints: item.rubricPoints,
        userAnswer: item.userAnswer,
      }))
    );

    const evalById = new Map(evaluations.map((e) => [e.taskId, e]));
    const touchedDayIds = new Set<string>();

    for (const item of toEvaluate) {
      const ev = evalById.get(item.taskId);
      if (!ev) continue;

      const newStatus = ev.isCorrect ? "completed" : "needs_review";
      touchedDayIds.add(item.dayId);

      await db.insert(taskAttempts).values({
        taskId: item.taskId,
        userId: user.id,
        userAnswer: item.userAnswer,
        isCorrect: ev.isCorrect,
        score: ev.score,
        aiFeedback: ev.feedback,
        durationSeconds: item.durationSeconds ?? null,
      });

      await db
        .update(studyTasks)
        .set({
          status: newStatus,
          completedAt: newStatus === "completed" ? new Date() : null,
        })
        .where(eq(studyTasks.id, item.taskId));
    }

    // Recalcular estado de los días tocados
    for (const dayId of touchedDayIds) {
      const dayTasks = await db
        .select({ status: studyTasks.status })
        .from(studyTasks)
        .where(eq(studyTasks.planDayId, dayId));

      const allCompleted =
        dayTasks.length > 0 && dayTasks.every((t) => t.status === "completed");

      await db
        .update(studyPlanDays)
        .set({ status: allCompleted ? "completed" : "in_progress" })
        .where(eq(studyPlanDays.id, dayId));
    }

    // Actualizar misión diaria, calendario y racha por el lote completo
    const totalSeconds = toEvaluate.reduce(
      (acc, item) => acc + (item.durationSeconds ?? 60),
      0
    );
    const gamification = await recordStudyActivity(user.id, {
      tasksDelta: toEvaluate.length,
      minutesDelta: Math.max(1, Math.round(totalSeconds / 60)),
    });

    return NextResponse.json({
      evaluations: evaluations.map((ev) => {
        const src = toEvaluate.find((x) => x.taskId === ev.taskId);
        return {
          ...ev,
          question: src?.question ?? "",
          userAnswer: src?.userAnswer ?? "",
        };
      }),
      currentStreak: gamification.currentStreak,
      justCompletedMission: gamification.justCompletedMission,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudieron corregir las respuestas cortas.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
