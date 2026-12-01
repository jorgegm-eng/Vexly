import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import {
  studyPlanDays,
  studyPlans,
  studyTasks,
  taskAttempts,
  type MultipleChoicePayload,
  type ShortAnswerPayload,
  type TrueFalsePayload,
} from "@/db/schema";
import { evaluateShortAnswer } from "@/lib/ai/evaluate-answer";
import { recordStudyActivity } from "@/lib/gamification/engine";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 30;

const AttemptBodySchema = z.object({
  answer: z.unknown(),
  durationSeconds: z.number().int().min(0).max(3600).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await context.params;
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
    const parsed = AttemptBodySchema.safeParse(bodyJson);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Respuesta inválida." },
        { status: 400 }
      );
    }

    const db = getDb();

    // Obtener tarea + día + plan para verificar propiedad del usuario
    const rows = await db
      .select({
        task: studyTasks,
        day: studyPlanDays,
        plan: studyPlans,
      })
      .from(studyTasks)
      .innerJoin(studyPlanDays, eq(studyTasks.planDayId, studyPlanDays.id))
      .innerJoin(studyPlans, eq(studyPlanDays.planId, studyPlans.id))
      .where(eq(studyTasks.id, taskId))
      .limit(1);

    const record = rows[0];
    if (!record || record.plan.userId !== user.id) {
      return NextResponse.json(
        { error: "Tarea no encontrada." },
        { status: 404 }
      );
    }

    const { task, day } = record;
    let isCorrect = false;
    let score = 0;
    let feedback = "";
    let matchedPoints: string[] = [];
    let missingPoints: string[] = [];
    let newStatus: "completed" | "needs_review" = "completed";

    if (task.taskType === "flashcard") {
      const mastered = Boolean(
        (parsed.data.answer as { mastered?: boolean } | null)?.mastered
      );
      isCorrect = mastered;
      score = mastered ? 100 : 40;
      newStatus = mastered ? "completed" : "needs_review";
      feedback = mastered
        ? "Concepto dominado."
        : "Marcada para repasar de nuevo.";
    } else if (task.taskType === "true_false") {
      const payload = task.payload as TrueFalsePayload;
      const userBool = Boolean(parsed.data.answer);
      isCorrect = userBool === payload.correctAnswer;
      score = isCorrect ? 100 : 0;
      newStatus = isCorrect ? "completed" : "needs_review";
      feedback = payload.explanation;
    } else if (task.taskType === "multiple_choice") {
      const payload = task.payload as MultipleChoicePayload;
      const selected = String(parsed.data.answer ?? "").toLowerCase();
      isCorrect = selected === payload.correctOptionId;
      score = isCorrect ? 100 : 0;
      newStatus = isCorrect ? "completed" : "needs_review";
      feedback = payload.explanation;
    } else if (task.taskType === "short_answer") {
      const payload = task.payload as ShortAnswerPayload;
      const textAnswer = String(parsed.data.answer ?? "").trim();
      if (textAnswer.length < 3) {
        return NextResponse.json(
          { error: "Escribe una respuesta un poco más completa antes de comprobar." },
          { status: 400 }
        );
      }

      const evaluation = await evaluateShortAnswer({
        question: payload.question,
        referenceAnswer: payload.referenceAnswer,
        rubricPoints: payload.rubricPoints,
        userAnswer: textAnswer,
      });

      isCorrect = evaluation.isCorrect;
      score = evaluation.score;
      feedback = evaluation.feedback;
      matchedPoints = evaluation.matchedPoints;
      missingPoints = evaluation.missingPoints;
      newStatus = isCorrect ? "completed" : "needs_review";
    }

    // 1. Registrar intento
    await db.insert(taskAttempts).values({
      taskId: task.id,
      userId: user.id,
      userAnswer: parsed.data.answer ?? {},
      isCorrect,
      score,
      aiFeedback: feedback,
      durationSeconds: parsed.data.durationSeconds ?? null,
    });

    // 2. Actualizar estado de la tarea
    await db
      .update(studyTasks)
      .set({
        status: newStatus,
        completedAt: newStatus === "completed" ? new Date() : null,
      })
      .where(eq(studyTasks.id, task.id));

    // 3. Recalcular estado de la jornada (study_plan_days)
    const dayTasks = await db
      .select({ status: studyTasks.status })
      .from(studyTasks)
      .where(eq(studyTasks.planDayId, day.id));

    const allCompleted =
      dayTasks.length > 0 && dayTasks.every((t) => t.status === "completed");
    const nextDayStatus = allCompleted ? "completed" : "in_progress";

    if (day.status !== nextDayStatus) {
      await db
        .update(studyPlanDays)
        .set({ status: nextDayStatus })
        .where(eq(studyPlanDays.id, day.id));
    }

    // 4. Actualizar misión diaria, calendario y racha
    const minutesDelta = Math.max(
      1,
      Math.round((parsed.data.durationSeconds ?? 45) / 60)
    );
    const gamification = await recordStudyActivity(user.id, {
      tasksDelta: 1,
      minutesDelta,
    });

    return NextResponse.json({
      taskId: task.id,
      isCorrect,
      score,
      status: newStatus,
      feedback,
      matchedPoints,
      missingPoints,
      dayCompleted: allCompleted,
      mission: {
        currentCount: gamification.mission.currentCount,
        targetCount: gamification.mission.targetCount,
        status: gamification.mission.status,
        justCompleted: gamification.justCompletedMission,
      },
      currentStreak: gamification.currentStreak,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo evaluar tu respuesta.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
