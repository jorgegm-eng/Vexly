import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  dailyMissions,
  profiles,
  streakLogs,
  type DailyMission,
  type Profile,
} from "@/db/schema";

export function getLocalDateString(
  timezone: string = "Europe/Madrid",
  date: Date = new Date()
): string {
  try {
    // en-CA formatea directamente como YYYY-MM-DD
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const year = utc.getUTCFullYear();
  const month = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const day = String(utc.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function computeEffectiveStreak(profile: Pick<
  Profile,
  "currentStreak" | "lastCompletedDate" | "timezone"
>): number {
  if (!profile.lastCompletedDate || profile.currentStreak <= 0) {
    return 0;
  }

  const today = getLocalDateString(profile.timezone);
  const yesterday = shiftIsoDate(today, -1);

  if (
    profile.lastCompletedDate === today ||
    profile.lastCompletedDate === yesterday
  ) {
    return profile.currentStreak;
  }

  return 0;
}

export async function ensureProfile(userId: string): Promise<Profile> {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(profiles)
    .values({ id: userId })
    .onConflictDoNothing()
    .returning();

  if (created) return created;

  const [refetched] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  return refetched;
}

export async function ensureTodayMission(userId: string): Promise<{
  profile: Profile;
  mission: DailyMission;
  effectiveStreak: number;
  todayIso: string;
}> {
  const db = getDb();
  const profile = await ensureProfile(userId);
  const todayIso = getLocalDateString(profile.timezone);

  const [existing] = await db
    .select()
    .from(dailyMissions)
    .where(
      and(
        eq(dailyMissions.userId, userId),
        eq(dailyMissions.missionDate, todayIso)
      )
    )
    .limit(1);

  if (existing) {
    return {
      profile,
      mission: existing,
      effectiveStreak: computeEffectiveStreak(profile),
      todayIso,
    };
  }

  const targetCount = Math.max(1, profile.dailyGoalTasks || 5);
  const [created] = await db
    .insert(dailyMissions)
    .values({
      userId,
      missionDate: todayIso,
      title: `Completa ${targetCount} ${targetCount === 1 ? "tarea" : "tareas"} hoy`,
      missionType: "complete_tasks",
      targetCount,
      currentCount: 0,
      status: "pending",
    })
    .onConflictDoNothing()
    .returning();

  let mission = created;
  if (!mission) {
    const [refetched] = await db
      .select()
      .from(dailyMissions)
      .where(
        and(
          eq(dailyMissions.userId, userId),
          eq(dailyMissions.missionDate, todayIso)
        )
      )
      .limit(1);
    mission = refetched;
  }

  return {
    profile,
    mission,
    effectiveStreak: computeEffectiveStreak(profile),
    todayIso,
  };
}

export async function recordStudyActivity(
  userId: string,
  params: { tasksDelta?: number; minutesDelta?: number }
): Promise<{
  mission: DailyMission;
  currentStreak: number;
  longestStreak: number;
  justCompletedMission: boolean;
}> {
  const tasksDelta = Math.max(0, Math.round(params.tasksDelta ?? 1));
  const minutesDelta = Math.max(0, Math.round(params.minutesDelta ?? 1));

  const db = getDb();
  const { profile, mission, todayIso } = await ensureTodayMission(userId);
  const yesterdayIso = shiftIsoDate(todayIso, -1);

  const nextCount = mission.currentCount + tasksDelta;
  const reachedTarget = nextCount >= mission.targetCount;
  const justCompletedMission =
    mission.status === "pending" && reachedTarget;
  const nextStatus: "pending" | "completed" = reachedTarget
    ? "completed"
    : mission.status;

  // 1. Actualizar misión diaria
  const [updatedMission] = await db
    .update(dailyMissions)
    .set({
      currentCount: nextCount,
      status: nextStatus,
      completedAt: justCompletedMission
        ? new Date()
        : mission.completedAt,
    })
    .where(eq(dailyMissions.id, mission.id))
    .returning();

  // 2. Upsert en streak_logs para el calendario
  const [existingLog] = await db
    .select()
    .from(streakLogs)
    .where(
      and(
        eq(streakLogs.userId, userId),
        eq(streakLogs.activityDate, todayIso)
      )
    )
    .limit(1);

  if (existingLog) {
    await db
      .update(streakLogs)
      .set({
        tasksCompleted: existingLog.tasksCompleted + tasksDelta,
        studyMinutes: existingLog.studyMinutes + minutesDelta,
        missionCompleted:
          existingLog.missionCompleted || nextStatus === "completed",
      })
      .where(eq(streakLogs.id, existingLog.id));
  } else {
    await db.insert(streakLogs).values({
      userId,
      activityDate: todayIso,
      tasksCompleted: tasksDelta,
      studyMinutes: minutesDelta,
      missionCompleted: nextStatus === "completed",
    });
  }

  // 3. Recalcular racha si la misión se cumplió hoy y aún no se había sumado hoy
  let currentStreak = computeEffectiveStreak(profile);
  let longestStreak = profile.longestStreak;

  if (nextStatus === "completed" && profile.lastCompletedDate !== todayIso) {
    currentStreak =
      profile.lastCompletedDate === yesterdayIso
        ? profile.currentStreak + 1
        : 1;
    longestStreak = Math.max(longestStreak, currentStreak);

    await db
      .update(profiles)
      .set({
        currentStreak,
        longestStreak,
        lastCompletedDate: todayIso,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, userId));
  }

  return {
    mission: updatedMission ?? mission,
    currentStreak,
    longestStreak,
    justCompletedMission,
  };
}
