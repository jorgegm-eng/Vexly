import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import {
  StudySessionRunner,
  type SessionTask,
} from "@/components/study/study-session-runner";
import { getDb } from "@/db";
import { studyPlanDays, studyPlans, studyTasks } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function StudySessionPage({
  params,
}: {
  params: Promise<{ dayId: string }>;
}) {
  const { dayId } = await params;

  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  if (!user || !process.env.DATABASE_URL) {
    notFound();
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
    notFound();
  }

  const tasks = await db
    .select()
    .from(studyTasks)
    .where(eq(studyTasks.planDayId, record.day.id))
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
      planId={record.plan.id}
      dayId={record.day.id}
      dayNumber={record.day.dayNumber}
      focusTitle={record.day.focusTitle}
      initialTasks={sessionTasks}
      tasksGenerated={record.day.tasksGenerated}
    />
  );
}
