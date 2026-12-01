import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import {
  StudySessionRunner,
  type SessionTask,
} from "@/components/study/study-session-runner";
import { getDb } from "@/db";
import { studyPlanDays, studyPlans, studyTasks } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function FinalModulePage({
  params,
}: {
  params: Promise<{ planId: string }>;
}) {
  const { planId } = await params;

  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!user || !process.env.DATABASE_URL) {
    notFound();
  }

  const db = getDb();
  const [plan] = await db
    .select()
    .from(studyPlans)
    .where(eq(studyPlans.id, planId))
    .limit(1);

  if (!plan || plan.userId !== user.id) {
    notFound();
  }

  // Reutiliza o crea el módulo final (dayNumber = 0) para el tema completo
  let [finalDay] = await db
    .select()
    .from(studyPlanDays)
    .where(
      and(eq(studyPlanDays.planId, plan.id), eq(studyPlanDays.dayNumber, 0))
    )
    .limit(1);

  if (!finalDay) {
    const [created] = await db
      .insert(studyPlanDays)
      .values({
        planId: plan.id,
        dayNumber: 0,
        scheduledDate: plan.targetEndDate,
        focusTitle: `Tema completo: ${plan.title}`,
        estimatedMinutes: 35,
        status: "pending",
        tasksGenerated: false,
      })
      .returning();
    finalDay = created;
  }

  const tasks = await db
    .select()
    .from(studyTasks)
    .where(eq(studyTasks.planDayId, finalDay.id))
    .orderBy(asc(studyTasks.orderIndex));

  const sessionTasks: SessionTask[] = tasks.map((t) => ({
    id: t.id,
    orderIndex: t.orderIndex,
    taskType: t.taskType,
    payload: t.payload,
    status: t.status,
  }));

  return (
    <StudySessionRunner
      planId={plan.id}
      dayId={finalDay.id}
      dayNumber={0}
      focusTitle={plan.title}
      headerLabel={`Módulo final · ${plan.title}`}
      backHref={`/plans/${plan.id}`}
      initialTasks={sessionTasks}
      tasksGenerated={finalDay.tasksGenerated}
    />
  );
}
