import { desc, eq } from "drizzle-orm";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileUp,
  Layers,
  ListChecks,
  MessageSquareText,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card, ProgressBar } from "@/components/ui/card";
import { getDb } from "@/db";
import { studyPlanDays, studyPlans } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { formatShortDateEs } from "@/lib/utils/dates";

export const dynamic = "force-dynamic";

const TASK_TYPES = [
  { label: "Flashcards", icon: Layers },
  { label: "Verdadero y falso", icon: CheckCircle2 },
  { label: "Múltiple elección", icon: ListChecks },
  { label: "Pregunta corta", icon: MessageSquareText },
];

const DIFFICULTY_TEXT = {
  beginner: "Básico",
  intermediate: "Intermedio",
  advanced: "Avanzado",
} as const;

export default async function PlansPage() {
  let plansWithStats: Array<{
    plan: typeof studyPlans.$inferSelect;
    totalDays: number;
    completedDays: number;
  }> = [];

  try {
    const supabase = await createClient();
    const user = supabase ? (await supabase.auth.getUser()).data.user : null;

    if (user && process.env.DATABASE_URL) {
      const db = getDb();
      const plans = await db
        .select()
        .from(studyPlans)
        .where(eq(studyPlans.userId, user.id))
        .orderBy(desc(studyPlans.createdAt));

      plansWithStats = await Promise.all(
        plans.map(async (plan) => {
          const days = await db
            .select({
              status: studyPlanDays.status,
              dayNumber: studyPlanDays.dayNumber,
            })
            .from(studyPlanDays)
            .where(eq(studyPlanDays.planId, plan.id));

          const regularDays = days.filter((d) => d.dayNumber > 0);
          return {
            plan,
            totalDays: regularDays.length,
            completedDays: regularDays.filter((d) => d.status === "completed")
              .length,
          };
        })
      );
    }
  } catch {
    // Fallback limpio si la BD no está accesible
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-[30px] font-bold leading-[36px] tracking-[-0.5px] text-on-surface">
            Planes de estudio
          </h1>
          <p className="text-sm leading-5 text-on-surface-variant">
            Plazos estimados y tareas interactivas adaptadas a tu ritmo.
          </p>
        </div>
        {plansWithStats.length > 0 && (
          <Link
            href="/syllabus"
            className={buttonVariants({ variant: "tonal", size: "sm" })}
          >
            + Nuevo
          </Link>
        )}
      </header>

      {plansWithStats.length === 0 ? (
        <Card variant="glass" className="space-y-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[16px] bg-secondary-container text-primary">
            <Clock className="h-7 w-7" />
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-[20px] font-semibold leading-[26px] tracking-[-0.2px] text-on-surface">
              Diseña tu primer plan con IA
            </h2>
            <p className="text-sm leading-5 text-on-surface-variant">
              Al subir tu temario en PDF, Vexly calcula el tiempo estimado por
              bloque y crea sesiones diarias equilibradas.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {TASK_TYPES.map(({ label, icon: Icon }) => (
              <Badge key={label} variant="primary" shape="rounded">
                <Icon className="h-3.5 w-3.5" />
                {label}
              </Badge>
            ))}
          </div>

          <Link
            href="/syllabus"
            className={buttonVariants({ size: "lg", className: "w-full" })}
          >
            <FileUp className="h-4 w-4" />
            Analizar temario
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {plansWithStats.map(({ plan, totalDays, completedDays }) => {
            const pct =
              totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;

            return (
              <Link key={plan.id} href={`/plans/${plan.id}`} className="block">
                <Card
                  variant="tonal"
                  className="space-y-4 transition-transform duration-[120ms] ease-out active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="primary">
                          {DIFFICULTY_TEXT[plan.difficulty]}
                        </Badge>
                        <Badge variant="accent" className="font-mono tabular-nums">
                          {totalDays} días
                        </Badge>
                      </div>
                      <h2 className="pt-1 font-display text-[20px] font-semibold leading-[26px] text-on-surface">
                        {plan.title}
                      </h2>
                      {plan.description && (
                        <p className="line-clamp-2 text-sm leading-5 text-on-surface-variant">
                          {plan.description}
                        </p>
                      )}
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-primary">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-on-surface-variant">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatShortDateEs(plan.startDate)} →{" "}
                        {formatShortDateEs(plan.targetEndDate)}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-on-surface">
                        {pct}%
                      </span>
                    </div>
                    <ProgressBar value={completedDays} max={Math.max(1, totalDays)} />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
