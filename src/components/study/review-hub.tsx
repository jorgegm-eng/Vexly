"use client";

import {
  ArrowLeft,
  Layers,
  RotateCcw,
  Shuffle,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  StudySessionRunner,
  type SessionTask,
} from "@/components/study/study-session-runner";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type ReviewFilter = "needs_review" | "flashcards" | "all";

export function ReviewHub({
  planId,
  planTitle,
  allTasks,
}: {
  planId: string;
  planTitle: string;
  allTasks: SessionTask[];
}) {
  const [filter, setFilter] = useState<ReviewFilter>("needs_review");
  const [started, setStarted] = useState(false);

  const counts = useMemo(
    () => ({
      needs_review: allTasks.filter((t) => t.status !== "completed").length,
      flashcards: allTasks.filter((t) => t.taskType === "flashcard").length,
      all: allTasks.length,
    }),
    [allTasks]
  );

  const selectedTasks = useMemo(() => {
    if (filter === "needs_review") {
      return allTasks.filter((t) => t.status !== "completed");
    }
    if (filter === "flashcards") {
      return allTasks.filter((t) => t.taskType === "flashcard");
    }
    return allTasks;
  }, [allTasks, filter]);

  if (started && selectedTasks.length > 0) {
    return (
      <StudySessionRunner
        planId={planId}
        dayNumber={0}
        focusTitle={planTitle}
        headerLabel={`Repaso libre · ${planTitle}`}
        backHref={`/plans/${planId}`}
        initialTasks={selectedTasks}
        tasksGenerated={true}
      />
    );
  }

  const options: Array<{
    id: ReviewFilter;
    title: string;
    desc: string;
    count: number;
    icon: typeof RotateCcw;
  }> = [
    {
      id: "needs_review",
      title: "Pendientes y falladas",
      desc: "Refuerza solo las preguntas o tarjetas que aún no dominas.",
      count: counts.needs_review,
      icon: RotateCcw,
    },
    {
      id: "flashcards",
      title: "Solo flashcards",
      desc: "Repaso rápido de conceptos clave para memorizar en minutos.",
      count: counts.flashcards,
      icon: Layers,
    },
    {
      id: "all",
      title: "Todo el plan mezclado",
      desc: "Repasa todas las tareas generadas del temario sin límite de día.",
      count: counts.all,
      icon: Shuffle,
    },
  ];

  return (
    <div className="animate-surface-enter mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pt-4 pb-10">
      <header className="flex items-center gap-3">
        <Link
          href={`/plans/${planId}`}
          aria-label="Volver al plan"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-on-surface-variant">
            Módulo de repaso libre
          </p>
          <h1 className="truncate font-display text-[22px] font-bold text-on-surface">
            {planTitle}
          </h1>
        </div>
      </header>

      <div className="mt-6 flex-1 space-y-4">
        <p className="text-sm leading-5 text-on-surface-variant">
          Elige qué quieres repasar hoy, independientemente del día de tu plan.
        </p>

        <div className="space-y-3">
          {options.map(({ id, title, desc, count, icon: Icon }) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className="block w-full text-left cursor-pointer"
              >
                <Card
                  variant={active ? "glass" : "tonal"}
                  className={cn(
                    "flex items-center justify-between gap-3 transition-all duration-[120ms] ease-out active:scale-[0.99]",
                    active && "ring-2 ring-primary/50"
                  )}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]",
                        active
                          ? "bg-primary text-on-primary"
                          : "bg-secondary-container text-primary"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-[15px] font-semibold text-on-surface">
                        {title}
                      </p>
                      <p className="text-xs leading-4 text-on-surface-variant">
                        {desc}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={active ? "accent" : "tonal"}
                    className="shrink-0 font-mono tabular-nums"
                  >
                    {count}
                  </Badge>
                </Card>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-6 pb-safe">
        <Button
          size="lg"
          className="w-full"
          disabled={selectedTasks.length === 0}
          onClick={() => setStarted(true)}
        >
          <Sparkles className="h-4 w-4" />
          {selectedTasks.length > 0
            ? `Iniciar repaso (${selectedTasks.length})`
            : "No hay tareas en esta selección"}
        </Button>
      </div>
    </div>
  );
}
