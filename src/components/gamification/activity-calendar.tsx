"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  ListChecks,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge, Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type StreakLogItem = {
  activityDate: string;
  missionCompleted: boolean;
  tasksCompleted: number;
  studyMinutes: number;
};

const WEEK_DAYS = ["L", "M", "X", "J", "V", "S", "D"];

function toIso(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatLongDateEs(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function ActivityCalendar({
  todayIso,
  logs,
}: {
  todayIso: string;
  logs: StreakLogItem[];
}) {
  const [todayYear, todayMonth] = todayIso.split("-").map(Number);
  const [viewYear, setViewYear] = useState(todayYear || new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(
    todayMonth ? todayMonth - 1 : new Date().getMonth()
  );
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);

  const logByDate = useMemo(
    () => new Map(logs.map((l) => [l.activityDate, l])),
    [logs]
  );

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString("es-ES", {
        month: "long",
        year: "numeric",
      }),
    [viewYear, viewMonth]
  );

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    return [
      ...Array.from({ length: startOffset }, () => null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
  }, [viewYear, viewMonth]);

  const completedInMonth = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-`;
    return logs.filter(
      (l) => l.activityDate.startsWith(prefix) && l.missionCompleted
    ).length;
  }, [logs, viewYear, viewMonth]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const selectedLog = logByDate.get(selectedIso);

  return (
    <div className="space-y-4">
      <Card variant="tonal" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-[20px] font-semibold capitalize leading-[26px] tracking-[-0.2px] text-on-surface">
              {monthLabel}
            </h2>
            <p className="font-mono text-[11px] tabular-nums text-on-surface-variant">
              {completedInMonth}{" "}
              {completedInMonth === 1 ? "día cumplido" : "días cumplidos"} este mes
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Mes anterior"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-transform duration-[120ms] active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Mes siguiente"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-transform duration-[120ms] active:scale-95 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 text-center">
          {WEEK_DAYS.map((d) => (
            <span
              key={d}
              className="py-1 font-mono text-[11px] font-bold text-on-surface-variant"
            >
              {d}
            </span>
          ))}

          {cells.map((day, idx) => {
            if (day === null) {
              return <div key={`empty-${idx}`} className="aspect-square" />;
            }

            const iso = toIso(viewYear, viewMonth, day);
            const log = logByDate.get(iso);
            const isToday = iso === todayIso;
            const isSelected = iso === selectedIso;
            const isCompleted = Boolean(log?.missionCompleted);
            const hasPartial = Boolean(log && log.tasksCompleted > 0 && !isCompleted);

            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedIso(iso)}
                className={cn(
                  "relative flex aspect-square flex-col items-center justify-center rounded-[12px] font-mono text-[12px] tabular-nums transition-all duration-[120ms] ease-out active:scale-95 cursor-pointer",
                  isCompleted &&
                    "bg-accent font-bold text-on-accent shadow-[0_6px_14px_-6px_rgba(0,168,150,0.55)]",
                  hasPartial &&
                    "bg-secondary-container font-semibold text-on-secondary-container",
                  !isCompleted &&
                    !hasPartial &&
                    "bg-surface-container-low text-on-surface-variant",
                  isToday && "ring-2 ring-primary",
                  isSelected && !isToday && "ring-2 ring-on-surface/50"
                )}
              >
                <span>{day}</span>
                {isCompleted && (
                  <Flame className="h-2.5 w-2.5 fill-current" />
                )}
                {hasPartial && (
                  <span className="mt-0.5 h-1 w-1 rounded-full bg-primary" />
                )}
              </button>
            );
          })}
        </div>

        {/* Leyenda */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-[11px] text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" />
            Misión cumplida
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-secondary-container ring-1 ring-primary/40" />
            Actividad parcial
          </span>
        </div>
      </Card>

      {/* Detalle del día seleccionado */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedIso}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
        >
          <Card variant="glass" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-base font-semibold capitalize text-on-surface">
                {formatLongDateEs(selectedIso)}
              </p>
              {selectedLog?.missionCompleted ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Cumplido
                </Badge>
              ) : selectedLog && selectedLog.tasksCompleted > 0 ? (
                <Badge variant="primary">En progreso</Badge>
              ) : (
                <Badge variant="tonal">Sin actividad</Badge>
              )}
            </div>

            {selectedLog ? (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex items-center gap-2.5 rounded-[14px] bg-surface-container-low px-3.5 py-2.5">
                  <ListChecks className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-[11px] text-on-surface-variant">Tareas</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-on-surface">
                      {selectedLog.tasksCompleted}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-[14px] bg-surface-container-low px-3.5 py-2.5">
                  <Clock className="h-4 w-4 text-accent" />
                  <div>
                    <p className="text-[11px] text-on-surface-variant">Tiempo</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-on-surface">
                      {selectedLog.studyMinutes} min
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs leading-5 text-on-surface-variant">
                No hay sesiones registradas en esta fecha.
              </p>
            )}
          </Card>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
