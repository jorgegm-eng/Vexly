import { desc, eq } from "drizzle-orm";
import { Flame, Trophy } from "lucide-react";
import {
  ActivityCalendar,
  type StreakLogItem,
} from "@/components/gamification/activity-calendar";
import { Card } from "@/components/ui/card";
import { getDb } from "@/db";
import { streakLogs } from "@/db/schema";
import {
  computeEffectiveStreak,
  ensureProfile,
  getLocalDateString,
} from "@/lib/gamification/engine";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  let currentStreak = 0;
  let longestStreak = 0;
  let todayIso = getLocalDateString("Europe/Madrid");
  let logs: StreakLogItem[] = [];

  try {
    const supabase = await createClient();
    const user = supabase ? (await supabase.auth.getUser()).data.user : null;

    if (user && process.env.DATABASE_URL) {
      const db = getDb();
      const [profile, rows] = await Promise.all([
        ensureProfile(user.id),
        db
          .select({
            activityDate: streakLogs.activityDate,
            missionCompleted: streakLogs.missionCompleted,
            tasksCompleted: streakLogs.tasksCompleted,
            studyMinutes: streakLogs.studyMinutes,
          })
          .from(streakLogs)
          .where(eq(streakLogs.userId, user.id))
          .orderBy(desc(streakLogs.activityDate)),
      ]);

      currentStreak = computeEffectiveStreak(profile);
      longestStreak = profile.longestStreak;
      todayIso = getLocalDateString(profile.timezone);
      logs = rows;
    }
  } catch {
    // Fallback limpio si la BD no responde
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-[30px] font-bold leading-[36px] tracking-[-0.5px] text-on-surface">
          Calendario y rachas
        </h1>
        <p className="text-sm leading-5 text-on-surface-variant">
          Registra cada misión diaria cumplida y construye tu constancia.
        </p>
      </header>

      {/* Tarjetas de rachas */}
      <div className="grid grid-cols-2 gap-3">
        <Card variant="glass" className="flex items-center gap-3 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-accent-container text-accent">
            <Flame className="h-6 w-6 fill-current" />
          </div>
          <div>
            <p className="text-xs font-semibold text-on-surface-variant">
              Racha actual
            </p>
            <p className="font-display text-2xl font-bold tabular-nums text-on-surface">
              {currentStreak}{" "}
              <span className="font-sans text-xs font-medium text-on-surface-variant">
                {currentStreak === 1 ? "día" : "días"}
              </span>
            </p>
          </div>
        </Card>

        <Card variant="tonal" className="flex items-center gap-3 p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-secondary-container text-primary">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-on-surface-variant">
              Mejor racha
            </p>
            <p className="font-display text-2xl font-bold tabular-nums text-on-surface">
              {longestStreak}{" "}
              <span className="font-sans text-xs font-medium text-on-surface-variant">
                {longestStreak === 1 ? "día" : "días"}
              </span>
            </p>
          </div>
        </Card>
      </div>

      <ActivityCalendar todayIso={todayIso} logs={logs} />
    </div>
  );
}
