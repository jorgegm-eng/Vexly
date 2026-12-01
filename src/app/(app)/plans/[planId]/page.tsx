import { asc, eq } from "drizzle-orm";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card, ProgressBar } from "@/components/ui/card";
import { getDb } from "@/db";
import {
  documentSections,
  studyPlanDays,
  studyPlans,
  studyTasks,
} from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { formatShortDateEs } from "@/lib/utils/dates";

export const dynamic = "force-dynamic";

export default async function PlanDetailPage({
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

  const [days, sections] = await Promise.all([
    db
      .select()
      .from(studyPlanDays)
      .where(eq(studyPlanDays.planId, plan.id))
      .orderBy(asc(studyPlanDays.dayNumber)),
    db
      .select()
      .from(documentSections)
      .where(eq(documentSections.documentId, plan.documentId))
      .orderBy(asc(documentSections.orderIndex)),
  ]);

  const regularDays = days.filter((d) => d.dayNumber > 0);
  const finalDay = days.find((d) => d.dayNumber === 0);

  const daysWithCounts = await Promise.all(
    regularDays.map(async (day) => {
      const tasks = await db
        .select({ id: studyTasks.id, status: studyTasks.status })
        .from(studyTasks)
        .where(eq(studyTasks.planDayId, day.id));
      return {
        day,
        totalTasks: tasks.length,
        completedTasks: tasks.filter((t) => t.status === "completed").length,
      };
    })
  );

  const completedDays = regularDays.filter((d) => d.status === "completed").length;
  const pct =
    regularDays.length > 0
      ? Math.round((completedDays / regularDays.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/plans"
          aria-label="Volver a planes"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <span className="text-sm font-semibold text-on-surface-variant">
          Detalle del plan
        </span>
      </div>

      {/* Hero del plan */}
      <Card variant="hero" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="onHero" className="font-mono tabular-nums">
            <Calendar className="h-3.5 w-3.5" />
            {formatShortDateEs(plan.startDate)} →{" "}
            {formatShortDateEs(plan.targetEndDate)}
          </Badge>
          <Badge variant="onHero" className="font-mono tabular-nums">
            <Clock className="h-3.5 w-3.5" />
            {plan.totalEstimatedMinutes} min
          </Badge>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display text-[26px] font-bold leading-[32px] tracking-[-0.3px] text-white">
            {plan.title}
          </h1>
          {plan.description && (
            <p className="text-sm leading-5 text-white/80">{plan.description}</p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-white/90">
            <span>Progreso del plan</span>
            <span className="font-mono font-bold tabular-nums">
              {completedDays} / {regularDays.length} días · {pct}%
            </span>
          </div>
          <ProgressBar
            value={completedDays}
            max={Math.max(1, regularDays.length)}
            tone="onHero"
          />
        </div>
      </Card>

      {/* Modos libres: Repaso cuando quieras + Módulo final Tema completo */}
      <section className="grid grid-cols-2 gap-3">
        <Link href={`/session/review/${plan.id}`} className="block">
          <Card
            variant="glass"
            className="flex h-full flex-col justify-between gap-3 p-4 transition-transform duration-[120ms] ease-out active:scale-[0.98]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-accent-container text-accent">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-on-surface">Repaso libre</p>
              <p className="text-xs leading-4 text-on-surface-variant">
                Repasa falladas, flashcards o todo el plan cuando quieras.
              </p>
            </div>
          </Card>
        </Link>

        <Link href={`/session/final/${plan.id}`} className="block">
          <Card
            variant="tonal"
            className="flex h-full flex-col justify-between gap-3 border-primary/30 p-4 transition-transform duration-[120ms] ease-out active:scale-[0.98]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-secondary-container text-primary">
                <GraduationCap className="h-5 w-5" />
              </div>
              {finalDay?.status === "completed" && (
                <CheckCircle2 className="h-4 w-4 text-success" />
              )}
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-on-surface">Tema completo</p>
              <p className="text-xs leading-4 text-on-surface-variant">
                Módulo final integrador con todas las secciones del PDF.
              </p>
            </div>
          </Card>
        </Link>
      </section>

      {/* Cronograma de días */}
      <section className="space-y-3">
        <h2 className="font-display text-[20px] font-semibold leading-[26px] tracking-[-0.2px] text-on-surface">
          Cronograma por días
        </h2>

        <div className="space-y-3">
          {daysWithCounts.map(({ day, totalTasks, completedTasks }) => {
            const isCompleted = day.status === "completed";
            return (
              <Card key={day.id} variant="tonal" className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={isCompleted ? "success" : "primary"}
                        className="font-mono tabular-nums"
                      >
                        Día {day.dayNumber}
                      </Badge>
                      <span className="font-mono text-xs tabular-nums text-on-surface-variant">
                        {formatShortDateEs(day.scheduledDate)} · ~
                        {day.estimatedMinutes} min
                      </span>
                    </div>
                    <h3 className="text-[16px] font-semibold leading-[22px] text-on-surface">
                      {day.focusTitle}
                    </h3>
                  </div>

                  {isCompleted && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {day.tasksGenerated ? (
                    <Badge
                      variant="accent"
                      shape="rounded"
                      className="font-mono tabular-nums"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {completedTasks}/{totalTasks} tareas
                    </Badge>
                  ) : (
                    <Badge variant="tonal" shape="rounded">
                      Listo para generar
                    </Badge>
                  )}

                  <Link
                    href={`/session/${day.id}`}
                    className={buttonVariants({
                      variant: isCompleted
                        ? "tonal"
                        : day.tasksGenerated
                          ? "default"
                          : "outline",
                      size: "sm",
                    })}
                  >
                    {isCompleted
                      ? "Repasar"
                      : completedTasks > 0
                        ? "Continuar"
                        : day.tasksGenerated
                          ? "Iniciar sesión"
                          : "Preparar y estudiar"}
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Temas detectados en el PDF */}
      {sections.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-[20px] font-semibold leading-[26px] tracking-[-0.2px] text-on-surface">
            Temas detectados ({sections.length})
          </h2>

          <div className="space-y-2.5">
            {sections.map((section) => (
              <Card key={section.id} variant="tonalLow" className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 shrink-0 text-primary" />
                    <p className="text-sm font-semibold text-on-surface">
                      {section.orderIndex}. {section.title}
                    </p>
                  </div>
                  {section.pageStart && section.pageEnd && (
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-on-surface-variant">
                      p. {section.pageStart}–{section.pageEnd}
                    </span>
                  )}
                </div>

                {section.keyConcepts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {section.keyConcepts.slice(0, 5).map((concept) => (
                      <Badge key={concept} variant="tonal" shape="rounded">
                        {concept}
                      </Badge>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
