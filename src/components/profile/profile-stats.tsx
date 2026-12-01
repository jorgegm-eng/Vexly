"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  Clock,
  FileText,
  Flame,
  ListChecks,
  Trophy,
} from "lucide-react";
import { useState } from "react";
import { Badge, Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type DailyBarPoint = {
  iso: string;
  label: string;
  tasks: number;
  minutes: number;
  missionCompleted: boolean;
};

export type TaskTypeStat = {
  type: "flashcard" | "true_false" | "multiple_choice" | "short_answer";
  label: string;
  attempts: number;
  accuracy: number; // 0-100
};

export type ProfileStatsData = {
  currentStreak: number;
  longestStreak: number;
  completedMissionDays: number;
  totalAttempts: number;
  overallAccuracy: number;
  totalMinutes: number;
  documentsCount: number;
  plansCount: number;
  summariesReviewed: number;
  summariesTotal: number;
  last7Days: DailyBarPoint[];
  byTaskType: TaskTypeStat[];
};

function AccuracyRing({ percentage }: { percentage: number }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          className="text-surface-container-high"
        />
        <motion.circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="url(#vexlyRingGrad)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.7, ease: [0.2, 0, 0, 1] }}
        />
        <defs>
          <linearGradient id="vexlyRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2D47D9" />
            <stop offset="100%" stopColor="#00A896" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute font-mono text-xs font-bold tabular-nums text-on-surface">
        {clamped}%
      </span>
    </div>
  );
}

export function ProfileStats({ stats }: { stats: ProfileStatsData }) {
  const [open, setOpen] = useState(false);

  const maxTasksInWeek = Math.max(
    1,
    ...stats.last7Days.map((d) => d.tasks)
  );

  return (
    <Card variant="tonal" className="space-y-0 overflow-hidden">
      {/* Cabecera del desplegable */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-accent-container text-accent">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-[17px] font-bold text-on-surface">
              Estadísticas de estudio
            </p>
            <p className="font-mono text-[11px] tabular-nums text-on-surface-variant">
              {stats.totalAttempts} tareas · {stats.overallAccuracy}% precisión ·{" "}
              {stats.totalMinutes} min
            </p>
          </div>
        </div>

        <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-surface-container-low px-3 text-xs font-semibold text-on-surface-variant transition-transform duration-[120ms] active:scale-95">
          <span>{open ? "Ocultar" : "Ver"}</span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-[200ms]",
              open && "rotate-180"
            )}
          />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="profile-stats-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-5 space-y-5 border-t border-outline-variant/40 pt-5">
              {/* Anillo de precisión global + resumen rápido */}
              <div className="flex items-center gap-4 rounded-[16px] bg-surface-container-low p-4">
                <AccuracyRing percentage={stats.overallAccuracy} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-on-surface">
                      Precisión global
                    </p>
                    <Badge variant="accent" className="font-mono tabular-nums">
                      {stats.completedMissionDays} días cumplidos
                    </Badge>
                  </div>
                  <p className="text-xs leading-4 text-on-surface-variant">
                    {stats.totalAttempts > 0
                      ? `Basado en tus ${stats.totalAttempts} ejercicios resueltos hasta ahora.`
                      : "Completa tus primeras tareas para calcular tu precisión."}
                  </p>
                </div>
              </div>

              {/* KPIs en cuadrícula 2x2 */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-[16px] border border-outline-variant/40 bg-surface-container-lowest p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <Flame className="h-3.5 w-3.5 text-accent" />
                    <span>Racha / Récord</span>
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-on-surface">
                    {stats.currentStreak}{" "}
                    <span className="text-xs font-normal text-on-surface-variant">
                      / {stats.longestStreak} d
                    </span>
                  </p>
                </div>

                <div className="rounded-[16px] border border-outline-variant/40 bg-surface-container-lowest p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    <span>Tiempo estudio</span>
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-on-surface">
                    {stats.totalMinutes}{" "}
                    <span className="text-xs font-normal text-on-surface-variant">
                      min
                    </span>
                  </p>
                </div>

                <div className="rounded-[16px] border border-outline-variant/40 bg-surface-container-lowest p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <FileText className="h-3.5 w-3.5 text-primary" />
                    <span>Temarios / Planes</span>
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-on-surface">
                    {stats.documentsCount}{" "}
                    <span className="text-xs font-normal text-on-surface-variant">
                      / {stats.plansCount}
                    </span>
                  </p>
                </div>

                <div className="rounded-[16px] border border-outline-variant/40 bg-surface-container-lowest p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                    <BookOpen className="h-3.5 w-3.5 text-accent" />
                    <span>Resúmenes</span>
                  </div>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-on-surface">
                    {stats.summariesReviewed}{" "}
                    <span className="text-xs font-normal text-on-surface-variant">
                      / {stats.summariesTotal}
                    </span>
                  </p>
                </div>
              </div>

              {/* Gráfica 1: Actividad de los últimos 7 días */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                    Actividad últimos 7 días
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] text-on-surface-variant">
                    <Trophy className="h-3 w-3 text-accent" />
                    Verde = misión cumplida
                  </span>
                </div>

                <div className="rounded-[16px] bg-surface-container-low p-4">
                  <div className="grid h-32 grid-cols-7 items-end gap-2">
                    {stats.last7Days.map((day, idx) => {
                      const heightPct =
                        day.tasks > 0
                          ? Math.max(14, Math.round((day.tasks / maxTasksInWeek) * 100))
                          : 6;

                      return (
                        <div
                          key={day.iso}
                          className="flex h-full flex-col items-center justify-end gap-1.5"
                        >
                          <span className="font-mono text-[10px] font-bold tabular-nums text-on-surface-variant">
                            {day.tasks > 0 ? day.tasks : ""}
                          </span>
                          <div className="flex h-20 w-full items-end justify-center">
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${heightPct}%` }}
                              transition={{
                                duration: 0.45,
                                delay: idx * 0.04,
                                ease: [0.2, 0, 0, 1],
                              }}
                              className={cn(
                                "w-full max-w-6 rounded-t-[8px] rounded-b-[4px]",
                                day.missionCompleted
                                  ? "bg-accent"
                                  : day.tasks > 0
                                    ? "bg-primary"
                                    : "bg-surface-container-highest"
                              )}
                            />
                          </div>
                          <span className="font-mono text-[10px] font-semibold uppercase text-on-surface-variant">
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Gráfica 2: Rendimiento por tipo de ejercicio */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                  <ListChecks className="h-3.5 w-3.5 text-primary" />
                  <span>Rendimiento por formato</span>
                </div>

                <div className="space-y-2.5">
                  {stats.byTaskType.map((item) => (
                    <div key={item.type} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-on-surface">
                          {item.label}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-on-surface-variant">
                          {item.attempts > 0
                            ? `${item.accuracy}% (${item.attempts})`
                            : "Sin datos"}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{
                            width: item.attempts > 0 ? `${item.accuracy}%` : "0%",
                          }}
                          transition={{ duration: 0.5, ease: [0.2, 0, 0, 1] }}
                          className={cn(
                            "h-full rounded-full",
                            item.accuracy >= 75
                              ? "bg-accent"
                              : item.accuracy >= 50
                                ? "bg-primary"
                                : "bg-warning"
                          )}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
