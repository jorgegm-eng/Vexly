import { asc, desc, eq } from "drizzle-orm";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileUp,
  Flame,
  Sparkles,
  Target,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card, ProgressBar } from "@/components/ui/card";
import { getDb } from "@/db";
import {
  studyPlanDays,
  studyPlans,
  summaries,
  type DailyMission,
} from "@/db/schema";
import { ensureTodayMission } from "@/lib/gamification/engine";
import { createClient } from "@/lib/supabase/server";
import { formatShortDateEs } from "@/lib/utils/dates";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let activePlan: typeof studyPlans.$inferSelect | null = null;
  let nextDay: typeof studyPlanDays.$inferSelect | null = null;
  let plannedSummaries: Array<typeof summaries.$inferSelect> = [];
  let todayMission: DailyMission | null = null;
  let effectiveStreak = 0;

  try {
    const supabase = await createClient();
    const user = supabase ? (await supabase.auth.getUser()).data.user : null;

    if (user && process.env.DATABASE_URL) {
      const db = getDb();
      const [missionInfo, [plan], userSummaries] = await Promise.all([
        ensureTodayMission(user.id),
        db
          .select()
          .from(studyPlans)
          .where(eq(studyPlans.userId, user.id))
          .orderBy(desc(studyPlans.createdAt))
          .limit(1),
        db
          .select()
          .from(summaries)
          .where(eq(summaries.userId, user.id))
          .orderBy(desc(summaries.createdAt))
          .limit(3),
      ]);

      todayMission = missionInfo.mission;
      effectiveStreak = missionInfo.effectiveStreak;
      plannedSummaries = userSummaries;

      if (plan) {
        activePlan = plan;
        const days = await db
          .select()
          .from(studyPlanDays)
          .where(eq(studyPlanDays.planId, plan.id))
          .orderBy(asc(studyPlanDays.dayNumber));

        const regularDays = days.filter((d) => d.dayNumber > 0);
        nextDay =
          regularDays.find((d) => d.status !== "completed") ??
          regularDays[0] ??
          null;
      }
    }
  } catch {
    // Render limpio si aún no hay conexión a BD
  }

  const missionCurrent = todayMission?.currentCount ?? 0;
  const missionTarget = todayMission?.targetCount ?? 5;
  const missionDone = todayMission?.status === "completed";
  const missionPct = Math.min(
    100,
    Math.round((missionCurrent / Math.max(1, missionTarget)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Encabezado expresivo */}
      <section className="space-y-1">
        <p className="text-xs font-semibold tracking-[0.2px] text-on-surface-variant">
          Resumen de hoy
        </p>
        <h1 className="font-display text-[30px] font-bold leading-[36px] tracking-[-0.5px] text-on-surface">
          Listo para aprender
        </h1>
      </section>

      {/* Tarjeta Liquid Glass Hero — Misión diaria */}
      <Card variant="hero" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-[#00A896]/35 blur-2xl"
        />

        <div className="relative flex items-start justify-between gap-4">
          <div className="space-y-2">
            <Badge variant={missionDone ? "accent" : "onHero"}>
              {missionDone ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Misión cumplida
                </>
              ) : (
                <>
                  <Target className="h-3.5 w-3.5" />
                  Misión diaria
                </>
              )}
            </Badge>
            <h2 className="font-display text-[24px] font-bold leading-[30px] tracking-[-0.25px] text-white">
              {missionDone
                ? `¡Racha de ${effectiveStreak} ${effectiveStreak === 1 ? "día" : "días"}!`
                : todayMission?.title ?? "Completa 5 tareas hoy"}
            </h2>
            <p className="text-sm leading-5 text-white/80">
              {missionDone
                ? "Has cumplido tu objetivo de hoy. Tu día ya quedó guardado en el calendario."
                : "Cumple tu meta para registrar el día en tu calendario y mantener tu racha activa."}
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] border border-white/25 bg-white/15 backdrop-blur-md">
            <Flame className="h-6 w-6 text-[#00E5CC] fill-[#00E5CC]" />
          </div>
        </div>

        <div className="relative mt-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-white/90">
            <span>Progreso diario</span>
            <span className="font-mono text-[13px] font-bold tabular-nums">
              {missionCurrent} / {missionTarget} · {missionPct}%
            </span>
          </div>
          <ProgressBar value={missionCurrent} max={missionTarget} tone="onHero" />
        </div>

        <div className="relative mt-5">
          <Link
            href={
              nextDay
                ? `/session/${nextDay.id}`
                : activePlan
                  ? `/plans/${activePlan.id}`
                  : "/syllabus"
            }
            className={buttonVariants({
              variant: "onHero",
              size: "lg",
              className: "w-full",
            })}
          >
            {nextDay ? (
              <>
                <Sparkles className="h-4 w-4" />
                Iniciar misión · Día {nextDay.dayNumber}
              </>
            ) : activePlan ? (
              <>
                <Sparkles className="h-4 w-4" />
                Ver mi plan de hoy
              </>
            ) : (
              <>
                <FileUp className="h-4 w-4" />
                Subir temario
              </>
            )}
          </Link>
        </div>
      </Card>

      {/* Plan de estudio */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[20px] font-semibold leading-[26px] tracking-[-0.2px] text-on-surface">
            Tu plan de estudio
          </h2>
          <Link
            href="/plans"
            className="text-sm font-semibold text-primary transition-opacity duration-[120ms] hover:opacity-80"
          >
            Ver planes
          </Link>
        </div>

        {activePlan ? (
          <Link href={`/plans/${activePlan.id}`} className="block">
            <Card
              variant="tonal"
              className="flex items-center justify-between gap-4 transition-transform duration-[120ms] ease-out active:scale-[0.99]"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-secondary-container text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-[16px] font-semibold leading-[22px] text-on-surface">
                    {activePlan.title}
                  </p>
                  <p className="truncate text-sm leading-5 text-on-surface-variant">
                    {nextDay
                      ? `Día ${nextDay.dayNumber}: ${nextDay.focusTitle} · ~${nextDay.estimatedMinutes} min`
                      : "Plan listo para estudiar"}
                  </p>
                </div>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-primary">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Card>
          </Link>
        ) : (
          <Card variant="tonal" className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-secondary-container text-primary">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-[16px] font-semibold leading-[22px] text-on-surface">
                  Aún sin plan activo
                </p>
                <p className="text-sm leading-5 text-on-surface-variant">
                  Sube un PDF y la IA creará tu cronograma con flashcards y quizzes.
                </p>
              </div>
            </div>
            <Link
              href="/syllabus"
              aria-label="Ir a subir temario"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-transform duration-[120ms] ease-out active:scale-95"
            >
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Card>
        )}
      </section>

      {/* Resúmenes planificados */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[20px] font-semibold leading-[26px] tracking-[-0.2px] text-on-surface">
            Resúmenes planificados
          </h2>
          <Link
            href="/syllabus"
            className="text-sm font-semibold text-primary transition-opacity duration-[120ms] hover:opacity-80"
          >
            Ver temario
          </Link>
        </div>

        {plannedSummaries.length === 0 ? (
          <Link href="/syllabus" className="block">
            <Card variant="tonalLow" className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-accent-container text-on-accent-container">
                <BookOpen className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-[16px] font-semibold leading-[22px] text-on-surface">
                  Organiza tus lecturas
                </p>
                <p className="text-sm leading-5 text-on-surface-variant">
                  Genera resúmenes de tu temario y planifícalos por días o semanas.
                </p>
              </div>
            </Card>
          </Link>
        ) : (
          <div className="space-y-2.5">
            {plannedSummaries.map((summary) => {
              const scheduleLabel =
                summary.planGranularity === "day" && summary.scheduledDate
                  ? formatShortDateEs(summary.scheduledDate)
                  : summary.scheduledWeek
                    ? `Semana ${summary.scheduledWeek}`
                    : "Planificado";

              return (
                <Link
                  key={summary.id}
                  href={`/syllabus/${summary.documentId}`}
                  className="block"
                >
                  <Card
                    variant="tonal"
                    className="flex items-center justify-between gap-3 transition-transform duration-[120ms] ease-out active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-accent-container text-on-accent-container">
                        <BookOpen className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <p className="truncate text-sm font-semibold text-on-surface">
                          {summary.title}
                        </p>
                        <Badge
                          variant={summary.isReviewed ? "success" : "accent"}
                          className="py-0.5 font-mono text-[11px] tabular-nums"
                        >
                          {scheduleLabel}
                        </Badge>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-on-surface-variant" />
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
