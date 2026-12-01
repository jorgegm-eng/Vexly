import { eq } from "drizzle-orm";
import { ProfileSettings } from "@/components/profile/profile-settings";
import {
  ProfileStats,
  type DailyBarPoint,
  type ProfileStatsData,
  type TaskTypeStat,
} from "@/components/profile/profile-stats";
import { getDb } from "@/db";
import {
  documents,
  streakLogs,
  studyPlans,
  studyTasks,
  summaries,
  taskAttempts,
} from "@/db/schema";
import {
  computeEffectiveStreak,
  ensureProfile,
  getLocalDateString,
  shiftIsoDate,
} from "@/lib/gamification/engine";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function getShortWeekdayEs(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "";
  const label = new Date(y, m - 1, d).toLocaleDateString("es-ES", {
    weekday: "short",
  });
  return label.slice(0, 2);
}

export default async function ProfilePage() {
  let email: string | null = null;
  let displayName = "Estudiante";
  let avatarUrl: string | null = null;
  let dailyGoal = 5;
  let timezone = "Europe/Madrid";

  let stats: ProfileStatsData = {
    currentStreak: 0,
    longestStreak: 0,
    completedMissionDays: 0,
    totalAttempts: 0,
    overallAccuracy: 0,
    totalMinutes: 0,
    documentsCount: 0,
    plansCount: 0,
    summariesReviewed: 0,
    summariesTotal: 0,
    last7Days: [],
    byTaskType: [
      { type: "flashcard", label: "Flashcards", attempts: 0, accuracy: 0 },
      { type: "true_false", label: "Verdadero y falso", attempts: 0, accuracy: 0 },
      { type: "multiple_choice", label: "Múltiple elección", attempts: 0, accuracy: 0 },
      { type: "short_answer", label: "Preguntas cortas", attempts: 0, accuracy: 0 },
    ],
  };

  try {
    const supabase = await createClient();
    const user = supabase ? (await supabase.auth.getUser()).data.user : null;

    if (user) {
      email = user.email ?? null;
      displayName =
        (user.user_metadata?.full_name as string | undefined) ||
        user.email?.split("@")[0] ||
        "Estudiante";

      if (process.env.DATABASE_URL) {
        const db = getDb();
        const [
          profile,
          logsRows,
          attemptRows,
          docsRows,
          plansRows,
          summariesRows,
        ] = await Promise.all([
          ensureProfile(user.id),
          db
            .select()
            .from(streakLogs)
            .where(eq(streakLogs.userId, user.id)),
          db
            .select({
              isCorrect: taskAttempts.isCorrect,
              score: taskAttempts.score,
              taskType: studyTasks.taskType,
            })
            .from(taskAttempts)
            .innerJoin(studyTasks, eq(taskAttempts.taskId, studyTasks.id))
            .where(eq(taskAttempts.userId, user.id)),
          db
            .select({ id: documents.id })
            .from(documents)
            .where(eq(documents.userId, user.id)),
          db
            .select({ id: studyPlans.id })
            .from(studyPlans)
            .where(eq(studyPlans.userId, user.id)),
          db
            .select({ isReviewed: summaries.isReviewed })
            .from(summaries)
            .where(eq(summaries.userId, user.id)),
        ]);

        displayName = profile.displayName || displayName;
        avatarUrl = profile.avatarUrl;
        dailyGoal = profile.dailyGoalTasks;
        timezone = profile.timezone;

        const todayIso = getLocalDateString(profile.timezone);
        const logMap = new Map(logsRows.map((l) => [l.activityDate, l]));

        const last7Days: DailyBarPoint[] = Array.from({ length: 7 }, (_, i) => {
          const iso = shiftIsoDate(todayIso, -(6 - i));
          const log = logMap.get(iso);
          return {
            iso,
            label: getShortWeekdayEs(iso),
            tasks: log?.tasksCompleted ?? 0,
            minutes: log?.studyMinutes ?? 0,
            missionCompleted: Boolean(log?.missionCompleted),
          };
        });

        const totalAttempts = attemptRows.length;
        const correctAttempts = attemptRows.filter((a) => a.isCorrect).length;
        const overallAccuracy =
          totalAttempts > 0
            ? Math.round((correctAttempts / totalAttempts) * 100)
            : 0;

        const typeDefs: Array<{
          type: TaskTypeStat["type"];
          label: string;
        }> = [
          { type: "flashcard", label: "Flashcards" },
          { type: "true_false", label: "Verdadero y falso" },
          { type: "multiple_choice", label: "Múltiple elección" },
          { type: "short_answer", label: "Preguntas cortas" },
        ];

        const byTaskType: TaskTypeStat[] = typeDefs.map(({ type, label }) => {
          const group = attemptRows.filter((a) => a.taskType === type);
          if (group.length === 0) {
            return { type, label, attempts: 0, accuracy: 0 };
          }
          if (type === "short_answer") {
            const avgScore = Math.round(
              group.reduce((sum, a) => sum + (a.score ?? (a.isCorrect ? 100 : 0)), 0) /
                group.length
            );
            return { type, label, attempts: group.length, accuracy: avgScore };
          }
          const ok = group.filter((a) => a.isCorrect).length;
          return {
            type,
            label,
            attempts: group.length,
            accuracy: Math.round((ok / group.length) * 100),
          };
        });

        stats = {
          currentStreak: computeEffectiveStreak(profile),
          longestStreak: profile.longestStreak,
          completedMissionDays: logsRows.filter((l) => l.missionCompleted).length,
          totalAttempts,
          overallAccuracy,
          totalMinutes: logsRows.reduce((sum, l) => sum + l.studyMinutes, 0),
          documentsCount: docsRows.length,
          plansCount: plansRows.length,
          summariesReviewed: summariesRows.filter((s) => s.isReviewed).length,
          summariesTotal: summariesRows.length,
          last7Days,
          byTaskType,
        };
      }
    }
  } catch {
    // Fallback con valores por defecto
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-[30px] font-bold leading-[36px] tracking-[-0.5px] text-on-surface">
          Perfil y ajustes
        </h1>
        <p className="text-sm leading-5 text-on-surface-variant">
          Personaliza tu avatar, revisa tus estadísticas y ajusta tu meta diaria.
        </p>
      </header>

      <ProfileSettings
        email={email}
        initialDisplayName={displayName}
        initialAvatarUrl={avatarUrl}
        initialGoal={dailyGoal}
        initialTimezone={timezone}
        statsSlot={<ProfileStats stats={stats} />}
      />
    </div>
  );
}
