import { asc, eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ReviewHub } from "@/components/study/review-hub";
import type { SessionTask } from "@/components/study/study-session-runner";
import { getDb } from "@/db";
import { studyPlanDays, studyPlans, studyTasks } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ReviewPlanPage({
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

  const days = await db
    .select({ id: studyPlanDays.id })
    .from(studyPlanDays)
    .where(eq(studyPlanDays.planId, plan.id));

  const dayIds = days.map((d) => d.id);
  const tasks =
    dayIds.length > 0
      ? await db
          .select()
          .from(studyTasks)
          .where(inArray(studyTasks.planDayId, dayIds))
          .orderBy(asc(studyTasks.orderIndex))
      : [];

  const sessionTasks: SessionTask[] = tasks.map((t) => ({
    id: t.id,
    orderIndex: t.orderIndex,
    taskType: t.taskType,
    payload: t.payload,
    status: t.status,
  }));

  return (
    <ReviewHub
      planId={plan.id}
      planTitle={plan.title}
      allTasks={sessionTasks}
    />
  );
}
