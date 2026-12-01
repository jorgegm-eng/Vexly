"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  HelpCircle,
  Layers,
  ListChecks,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge, Card, ProgressBar } from "@/components/ui/card";
import type {
  FlashcardPayload,
  MultipleChoicePayload,
  ShortAnswerPayload,
  StudyTaskPayload,
  TrueFalsePayload,
} from "@/db/schema";
import { cn } from "@/lib/utils";

export type SessionTask = {
  id: string;
  orderIndex: number;
  taskType: "flashcard" | "true_false" | "multiple_choice" | "short_answer";
  payload: StudyTaskPayload;
  status: "pending" | "completed" | "needs_review";
};

type AttemptFeedback = {
  isCorrect: boolean;
  score: number;
  feedback: string;
};

type PendingShortAnswer = {
  taskId: string;
  question: string;
  answer: string;
  durationSeconds: number;
};

type BatchEvaluationResult = {
  taskId: string;
  question: string;
  userAnswer: string;
  isCorrect: boolean;
  score: number;
  matchedPoints: string[];
  missingPoints: string[];
  feedback: string;
};

const TASK_META = {
  flashcard: { label: "Flashcard", icon: Layers },
  true_false: { label: "Verdadero y falso", icon: CheckCircle2 },
  multiple_choice: { label: "Múltiple elección", icon: ListChecks },
  short_answer: { label: "Pregunta corta", icon: MessageSquareText },
} as const;

export function StudySessionRunner({
  planId,
  dayId,
  dayNumber,
  focusTitle,
  headerLabel,
  backHref,
  initialTasks,
  tasksGenerated,
}: {
  planId: string;
  dayId?: string;
  dayNumber: number;
  focusTitle: string;
  headerLabel?: string;
  backHref?: string;
  initialTasks: SessionTask[];
  tasksGenerated: boolean;
}) {
  const router = useRouter();
  const returnHref = backHref ?? `/plans/${planId}`;
  const sessionTitle =
    headerLabel ??
    (dayNumber === 0
      ? `Tema completo · ${focusTitle}`
      : `Día ${dayNumber} · ${focusTitle}`);

  const [tasks, setTasks] = useState<SessionTask[]>(initialTasks);
  const [generating, setGenerating] = useState(
    Boolean(dayId) && !tasksGenerated && initialTasks.length === 0
  );
  const [genError, setGenError] = useState<string | null>(null);

  const [queue, setQueue] = useState<SessionTask[]>(initialTasks);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [finished, setFinished] = useState(false);

  // Estado por tarea
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [selectedTf, setSelectedTf] = useState<boolean | null>(null);
  const [selectedMc, setSelectedMc] = useState<string | null>(null);
  const [shortText, setShortText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<AttemptFeedback | null>(null);

  // Corrección por lote al final de la sesión
  const [pendingShorts, setPendingShorts] = useState<PendingShortAnswer[]>([]);
  const [gradingBatch, setGradingBatch] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [batchResults, setBatchResults] = useState<BatchEvaluationResult[]>([]);

  // Resultados acumulados de esta sesión
  const [results, setResults] = useState<
    Record<string, { isCorrect: boolean; score: number }>
  >({});

  const taskStartedAtRef = useRef<number>(Date.now());
  const generationRequestedRef = useRef(false);

  const triggerGeneration = useCallback(async () => {
    if (!dayId) return;
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch(`/api/plans/days/${dayId}/generate`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        tasks?: SessionTask[];
        error?: string;
      };
      if (!res.ok || !data.tasks) {
        setGenError(
          data.error || "No se pudieron generar las tareas de esta jornada."
        );
        return;
      }
      setTasks(data.tasks);
      setQueue(data.tasks);
      setCurrentIndex(0);
      taskStartedAtRef.current = Date.now();
    } catch {
      setGenError("Error de conexión al preparar las tareas.");
    } finally {
      setGenerating(false);
    }
  }, [dayId]);

  useEffect(() => {
    if (
      dayId &&
      !tasksGenerated &&
      initialTasks.length === 0 &&
      !generationRequestedRef.current
    ) {
      generationRequestedRef.current = true;
      void triggerGeneration();
    }
  }, [dayId, tasksGenerated, initialTasks.length, triggerGeneration]);

  const currentTask = queue[currentIndex];

  function resetTaskState() {
    setFlipped(false);
    setShowHint(false);
    setSelectedTf(null);
    setSelectedMc(null);
    setShortText("");
    setFeedback(null);
    setSubmitError(null);
    taskStartedAtRef.current = Date.now();
  }

  async function finalizeSession(shortsToGrade: PendingShortAnswer[]) {
    setFinished(true);

    if (shortsToGrade.length === 0) {
      router.refresh();
      return;
    }

    setGradingBatch(true);
    setBatchError(null);
    try {
      const res = await fetch("/api/tasks/evaluate-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: shortsToGrade.map((s) => ({
            taskId: s.taskId,
            answer: s.answer,
            durationSeconds: s.durationSeconds,
          })),
        }),
      });

      const data = (await res.json()) as {
        evaluations?: BatchEvaluationResult[];
        error?: string;
      };

      if (!res.ok || !data.evaluations) {
        setBatchError(
          data.error || "No se pudieron corregir las preguntas cortas."
        );
        return;
      }

      setBatchResults(data.evaluations);
      setResults((prev) => {
        const next = { ...prev };
        for (const ev of data.evaluations ?? []) {
          next[ev.taskId] = { isCorrect: ev.isCorrect, score: ev.score };
        }
        return next;
      });
      setTasks((prev) =>
        prev.map((t) => {
          const ev = data.evaluations?.find((e) => e.taskId === t.id);
          if (!ev) return t;
          return {
            ...t,
            status: ev.isCorrect ? "completed" : "needs_review",
          };
        })
      );
      router.refresh();
    } catch {
      setBatchError("Error de conexión al corregir el lote de respuestas cortas.");
    } finally {
      setGradingBatch(false);
    }
  }

  function advanceOrFinish(nextShorts?: PendingShortAnswer[]) {
    const shortsList = nextShorts ?? pendingShorts;
    if (currentIndex + 1 < queue.length) {
      setCurrentIndex((i) => i + 1);
      resetTaskState();
    } else {
      void finalizeSession(shortsList);
    }
  }

  async function submitInstantAttempt(task: SessionTask, answer: unknown) {
    setSubmitting(true);
    setSubmitError(null);
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - taskStartedAtRef.current) / 1000)
    );

    try {
      const res = await fetch(`/api/tasks/${task.id}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer, durationSeconds }),
      });

      const data = (await res.json()) as AttemptFeedback & {
        status?: "completed" | "needs_review";
        error?: string;
      };

      if (!res.ok) {
        setSubmitError(data.error || "No se pudo registrar tu respuesta.");
        return;
      }

      setResults((prev) => ({
        ...prev,
        [task.id]: { isCorrect: data.isCorrect, score: data.score },
      }));

      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? {
                ...t,
                status:
                  data.status ?? (data.isCorrect ? "completed" : "needs_review"),
              }
            : t
        )
      );

      if (task.taskType === "flashcard") {
        advanceOrFinish();
      } else {
        setFeedback({
          isCorrect: data.isCorrect,
          score: data.score,
          feedback: data.feedback,
        });
      }
    } catch {
      setSubmitError("Error de conexión. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  function saveShortAnswerAndContinue(task: SessionTask) {
    const trimmed = shortText.trim();
    if (trimmed.length < 3) {
      setSubmitError("Escribe una respuesta breve antes de continuar.");
      return;
    }

    const payload = task.payload as ShortAnswerPayload;
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - taskStartedAtRef.current) / 1000)
    );

    const updatedShorts: PendingShortAnswer[] = [
      ...pendingShorts.filter((s) => s.taskId !== task.id),
      {
        taskId: task.id,
        question: payload.question,
        answer: trimmed,
        durationSeconds,
      },
    ];
    setPendingShorts(updatedShorts);
    advanceOrFinish(updatedShorts);
  }

  function startReviewMissed() {
    const missed = tasks.filter((t) => {
      const r = results[t.id];
      return r ? !r.isCorrect : t.status !== "completed";
    });
    if (missed.length === 0) return;
    setQueue(missed);
    setCurrentIndex(0);
    setFinished(false);
    setPendingShorts([]);
    setBatchResults([]);
    setBatchError(null);
    resetTaskState();
  }

  // Estado: generando tareas bajo demanda
  if (generating) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-5 py-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
        >
          <Card variant="glass" className="space-y-5 text-center">
            <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 rounded-[20px] bg-primary/20"
                animate={{ scale: [1, 1.22, 1], opacity: [0.55, 0.15, 0.55] }}
                transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
              />
              <div className="relative flex h-14 w-14 items-center justify-center rounded-[16px] bg-secondary-container text-primary">
                <Loader2 className="h-7 w-7 animate-spin" />
              </div>
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-[22px] font-bold text-on-surface">
                {dayNumber === 0
                  ? "Preparando el tema completo"
                  : `Preparando el Día ${dayNumber}`}
              </h1>
              <p className="text-sm text-on-surface-variant">
                La IA está diseñando la mezcla ideal de flashcards y preguntas sobre tu temario...
              </p>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
              <motion.div
                className="h-full w-2/5 rounded-full bg-gradient-to-r from-[#2D47D9] via-[#00A896] to-[#2D47D9]"
                animate={{ x: ["-100%", "260%"] }}
                transition={{ repeat: Infinity, duration: 1.35, ease: [0.4, 0, 0.2, 1] }}
              />
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (genError) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-5 py-10">
        <Card variant="tonal" className="space-y-4 text-center">
          <p className="rounded-[12px] bg-error-container px-4 py-3 text-sm font-medium text-on-error-container">
            {genError}
          </p>
          <div className="flex flex-col gap-2.5">
            {dayId && (
              <Button onClick={triggerGeneration} size="lg" className="w-full">
                <Sparkles className="h-4 w-4" />
                Reintentar generación
              </Button>
            )}
            <Link
              href={returnHref}
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "w-full",
              })}
            >
              Volver al plan
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // Estado: corrigiendo lote de preguntas cortas al final de la sesión
  if (gradingBatch) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-5 py-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
        >
          <Card variant="glass" className="space-y-5 text-center">
            <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 rounded-[20px] bg-accent/25"
                animate={{ scale: [1, 1.22, 1], opacity: [0.6, 0.15, 0.6] }}
                transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
              />
              <div className="relative flex h-14 w-14 items-center justify-center rounded-[16px] bg-accent-container text-accent">
                <Loader2 className="h-7 w-7 animate-spin" />
              </div>
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-[22px] font-bold text-on-surface">
                Corrigiendo tus respuestas cortas
              </h1>
              <p className="text-sm text-on-surface-variant">
                Evaluando {pendingShorts.length}{" "}
                {pendingShorts.length === 1 ? "respuesta" : "respuestas"} en una sola llamada con IA...
              </p>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
              <motion.div
                className="h-full w-2/5 rounded-full bg-gradient-to-r from-[#00A896] via-[#2D47D9] to-[#00A896]"
                animate={{ x: ["-100%", "260%"] }}
                transition={{ repeat: Infinity, duration: 1.35, ease: [0.4, 0, 0.2, 1] }}
              />
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  // Estado: sesión finalizada
  if (finished || !currentTask) {
    const totalAnswered = Object.keys(results).length;
    const totalCorrect = Object.values(results).filter((r) => r.isCorrect).length;
    const accuracy =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 100;
    const toReviewCount = tasks.filter((t) => {
      const r = results[t.id];
      return r ? !r.isCorrect : t.status !== "completed";
    }).length;

    return (
      <div className="animate-surface-enter mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center space-y-5 px-5 py-10">
        <Card variant="hero" className="space-y-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] border border-white/25 bg-white/15 backdrop-blur-md">
            <Trophy className="h-8 w-8 text-[#00E5CC]" />
          </div>

          <div className="space-y-1.5">
            <Badge variant="onHero">
              {dayNumber === 0 ? "Tema completo" : `Día ${dayNumber} completado`}
            </Badge>
            <h1 className="font-display text-[28px] font-bold leading-[34px] text-white">
              ¡Buen trabajo!
            </h1>
            <p className="text-sm text-white/80">{focusTitle}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[16px] border border-white/20 bg-white/10 p-3.5">
              <p className="text-xs text-white/75">Precisión</p>
              <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[#00E5CC]">
                {accuracy}%
              </p>
            </div>
            <div className="rounded-[16px] border border-white/20 bg-white/10 p-3.5">
              <p className="text-xs text-white/75">Dominadas</p>
              <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-white">
                {totalCorrect}/{totalAnswered || tasks.length}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            {toReviewCount > 0 && (
              <Button
                variant="accent"
                size="lg"
                className="w-full"
                onClick={startReviewMissed}
              >
                <RotateCcw className="h-4 w-4" />
                Repasar {toReviewCount} pendientes
              </Button>
            )}
            <Link
              href={returnHref}
              className={buttonVariants({
                variant: "onHero",
                size: "lg",
                className: "w-full",
              })}
            >
              Volver al plan
            </Link>
          </div>
        </Card>

        {batchError && (
          <Card variant="tonal" className="space-y-3">
            <p className="rounded-[12px] bg-error-container px-3.5 py-2.5 text-xs font-medium text-on-error-container">
              {batchError}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => void finalizeSession(pendingShorts)}
            >
              Reintentar corrección por lote
            </Button>
          </Card>
        )}

        {/* Desglose de corrección por lote de preguntas cortas */}
        {batchResults.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[20px] font-semibold text-on-surface">
                Corrección de preguntas cortas
              </h2>
              <Badge variant="accent">IA · 1 lote</Badge>
            </div>

            {batchResults.map((ev, idx) => (
              <Card
                key={ev.taskId}
                variant="tonal"
                className={cn(
                  "space-y-3",
                  ev.isCorrect ? "border-success/40" : "border-warning/40"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold leading-5 text-on-surface">
                    {idx + 1}. {ev.question}
                  </p>
                  <Badge
                    variant={ev.isCorrect ? "success" : "warning"}
                    className="shrink-0 font-mono tabular-nums"
                  >
                    {ev.score}/100
                  </Badge>
                </div>

                <p className="rounded-[12px] bg-surface-container-low px-3 py-2 text-xs text-on-surface-variant">
                  <strong className="text-on-surface">Tu respuesta:</strong>{" "}
                  {ev.userAnswer}
                </p>

                <p className="text-sm leading-5 text-on-surface">{ev.feedback}</p>

                {ev.matchedPoints.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {ev.matchedPoints.map((pt) => (
                      <Badge key={pt} variant="success" shape="rounded">
                        ✓ {pt}
                      </Badge>
                    ))}
                  </div>
                )}

                {ev.missingPoints.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {ev.missingPoints.map((pt) => (
                      <Badge key={pt} variant="warning" shape="rounded">
                        • {pt}
                      </Badge>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </section>
        )}
      </div>
    );
  }

  const MetaIcon = TASK_META[currentTask.taskType].icon;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 pt-4 pb-8">
      {/* Barra superior enfocada */}
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={returnHref}
            aria-label="Salir de la sesión"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-xs font-semibold text-on-surface-variant">
              {sessionTitle}
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-secondary-container px-3 py-1 font-mono text-xs font-bold tabular-nums text-on-secondary-container">
            {currentIndex + 1}/{queue.length}
          </span>
        </div>

        <ProgressBar
          value={currentIndex + (feedback ? 1 : 0)}
          max={queue.length}
        />
      </header>

      {/* Contenido de la tarea actual con transición deslizante Material 3 */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentTask.id}
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -18 }}
          transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
          className="mt-6 flex flex-1 flex-col justify-between gap-6"
        >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="primary" shape="rounded">
              <MetaIcon className="h-3.5 w-3.5" />
              {TASK_META[currentTask.taskType].label}
            </Badge>
            {currentTask.taskType === "short_answer" && (
              <Badge variant="accent" shape="rounded">
                Se corrige al final
              </Badge>
            )}
          </div>

          {/* 1. FLASHCARD */}
          {currentTask.taskType === "flashcard" &&
            (() => {
              const p = currentTask.payload as FlashcardPayload;
              return (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    className="block w-full text-left cursor-pointer"
                  >
                    <Card
                      variant={flipped ? "glass" : "tonal"}
                      className="flex min-h-[260px] flex-col justify-between transition-all duration-[240ms] ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.99]"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant={flipped ? "accent" : "tonal"}>
                          {flipped ? "Respuesta" : "Concepto clave"}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant">
                          <Eye className="h-3.5 w-3.5" />
                          Toca para girar
                        </span>
                      </div>

                      <div className="my-5 space-y-3">
                      <AnimatePresence mode="wait">
                        {!flipped ? (
                          <motion.p
                            key="front"
                            initial={{ opacity: 0, y: 6, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -6, scale: 0.98 }}
                            transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
                            className="font-display text-[22px] font-bold leading-[28px] tracking-[-0.25px] text-on-surface"
                          >
                            {p.front}
                          </motion.p>
                        ) : (
                          <motion.div
                            key="back"
                            initial={{ opacity: 0, y: 6, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -6, scale: 0.98 }}
                            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                            className="space-y-3"
                          >
                            <p className="text-[16px] leading-6 text-on-surface">
                              {p.back}
                            </p>
                            {p.keyPoints?.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-2">
                                {p.keyPoints.map((kp) => (
                                  <Badge
                                    key={kp}
                                    variant="accent"
                                    shape="rounded"
                                  >
                                    {kp}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                      <div className="text-xs text-on-surface-variant">
                        {flipped
                          ? "¿Qué tal te sabías este concepto?"
                          : "Piensa la respuesta antes de girar la tarjeta"}
                      </div>
                    </Card>
                  </button>

                  {!flipped && p.hint && (
                    <div className="text-center">
                      {!showHint ? (
                        <button
                          type="button"
                          onClick={() => setShowHint(true)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary cursor-pointer"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          Ver pista
                        </button>
                      ) : (
                        <p className="rounded-[12px] bg-surface-container-low px-3.5 py-2.5 text-xs text-on-surface-variant">
                          <strong className="text-on-surface">Pista:</strong>{" "}
                          {p.hint}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

          {/* 2. VERDADERO / FALSO */}
          {currentTask.taskType === "true_false" &&
            (() => {
              const p = currentTask.payload as TrueFalsePayload;
              const answered = feedback !== null;
              return (
                <div className="space-y-4">
                  <Card variant="tonal">
                    <p className="font-display text-[20px] font-semibold leading-[28px] text-on-surface">
                      {p.statement}
                    </p>
                  </Card>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: true, label: "Verdadero", icon: Check },
                      { value: false, label: "Falso", icon: X },
                    ].map(({ value, label, icon: Icon }) => {
                      const isSelected = selectedTf === value;
                      const isRightOption = answered && p.correctAnswer === value;
                      const isWrongSelected =
                        answered && isSelected && p.correctAnswer !== value;

                      return (
                        <button
                          key={label}
                          type="button"
                          disabled={answered || submitting}
                          onClick={() => {
                            setSelectedTf(value);
                            void submitInstantAttempt(currentTask, value);
                          }}
                          className={cn(
                            "flex min-h-16 items-center justify-center gap-2 rounded-[16px] border text-base font-semibold transition-all duration-[120ms] ease-out active:scale-[0.98] cursor-pointer disabled:cursor-default",
                            isRightOption &&
                              "border-success bg-success-container text-on-success-container",
                            isWrongSelected &&
                              "border-error bg-error-container text-on-error-container",
                            !isRightOption &&
                              !isWrongSelected &&
                              "border-outline-variant/60 bg-surface-container-lowest text-on-surface hover:bg-secondary-container/40"
                          )}
                        >
                          <Icon className="h-5 w-5" />
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

          {/* 3. MÚLTIPLE ELECCIÓN */}
          {currentTask.taskType === "multiple_choice" &&
            (() => {
              const p = currentTask.payload as MultipleChoicePayload;
              const answered = feedback !== null;
              return (
                <div className="space-y-4">
                  <Card variant="tonal">
                    <p className="font-display text-[20px] font-semibold leading-[28px] text-on-surface">
                      {p.question}
                    </p>
                  </Card>

                  <div className="space-y-2.5">
                    {p.options.map((opt) => {
                      const isSelected = selectedMc === opt.id;
                      const isRightOption =
                        answered && p.correctOptionId === opt.id;
                      const isWrongSelected =
                        answered && isSelected && p.correctOptionId !== opt.id;

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={answered || submitting}
                          onClick={() => {
                            setSelectedMc(opt.id);
                            void submitInstantAttempt(currentTask, opt.id);
                          }}
                          className={cn(
                            "flex min-h-14 w-full items-center gap-3 rounded-[16px] border px-4 py-3 text-left text-sm font-medium transition-all duration-[120ms] ease-out active:scale-[0.99] cursor-pointer disabled:cursor-default",
                            isRightOption &&
                              "border-success bg-success-container text-on-success-container",
                            isWrongSelected &&
                              "border-error bg-error-container text-on-error-container",
                            !isRightOption &&
                              !isWrongSelected &&
                              "border-outline-variant/60 bg-surface-container-lowest text-on-surface hover:bg-secondary-container/35"
                          )}
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-surface-container font-mono text-xs font-bold uppercase text-on-surface">
                            {opt.id}
                          </span>
                          <span className="leading-5">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

          {/* 4. PREGUNTA CORTA (Guardada para corregir por lote al final) */}
          {currentTask.taskType === "short_answer" &&
            (() => {
              const p = currentTask.payload as ShortAnswerPayload;
              return (
                <div className="space-y-4">
                  <Card variant="tonal">
                    <p className="font-display text-[20px] font-semibold leading-[28px] text-on-surface">
                      {p.question}
                    </p>
                  </Card>

                  <div className="space-y-2">
                    <label
                      htmlFor="short-answer-input"
                      className="block text-xs font-semibold text-on-surface-variant"
                    >
                      Tu respuesta (se corregirá junto con el resto al finalizar)
                    </label>
                    <textarea
                      id="short-answer-input"
                      rows={4}
                      value={shortText}
                      onChange={(e) => {
                        setShortText(e.target.value);
                        if (submitError) setSubmitError(null);
                      }}
                      placeholder="Explica con tus palabras la respuesta..."
                      className="w-full resize-none rounded-[16px] border border-outline-variant/70 bg-surface-container-lowest p-4 text-sm leading-5 text-on-surface outline-none transition-colors duration-[120ms] focus:border-primary"
                    />
                  </div>
                </div>
              );
            })()}

          {submitError && (
            <p className="rounded-[12px] bg-error-container px-3.5 py-2.5 text-xs font-medium text-on-error-container">
              {submitError}
            </p>
          )}

          {/* Feedback semántico para V/F y Opción Múltiple */}
          {feedback && (
            <Card
              variant="tonal"
              className={cn(
                "animate-surface-enter space-y-2",
                feedback.isCorrect
                  ? "border-success/40 bg-success-container/60"
                  : "border-error/40 bg-error-container/60"
              )}
            >
              <div className="flex items-center gap-2">
                {feedback.isCorrect ? (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                ) : (
                  <XCircle className="h-5 w-5 text-error" />
                )}
                <span className="font-display text-base font-bold text-on-surface">
                  {feedback.isCorrect ? "¡Correcto!" : "Para repasar"}
                </span>
              </div>
              <p className="text-sm leading-5 text-on-surface">
                {feedback.feedback}
              </p>
            </Card>
          )}
        </div>

        {/* Acciones inferiores */}
        <div className="pt-2 pb-safe">
          {currentTask.taskType === "flashcard" && flipped && (
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={submitting}
                onClick={() =>
                  void submitInstantAttempt(currentTask, { mastered: false })
                }
              >
                Necesito repasar
              </Button>
              <Button
                type="button"
                variant="accent"
                size="lg"
                disabled={submitting}
                onClick={() =>
                  void submitInstantAttempt(currentTask, { mastered: true })
                }
              >
                La domino
              </Button>
            </div>
          )}

          {currentTask.taskType === "flashcard" && !flipped && (
            <Button
              type="button"
              variant="tonal"
              size="lg"
              className="w-full"
              onClick={() => setFlipped(true)}
            >
              Mostrar respuesta
            </Button>
          )}

          {currentTask.taskType === "short_answer" && (
            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={shortText.trim().length < 3}
              onClick={() => saveShortAnswerAndContinue(currentTask)}
            >
              {currentIndex + 1 < queue.length
                ? "Guardar y continuar"
                : "Finalizar y corregir"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}

          {(currentTask.taskType === "true_false" ||
            currentTask.taskType === "multiple_choice") &&
            feedback && (
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={() => advanceOrFinish()}
              >
                {currentIndex + 1 < queue.length
                  ? "Siguiente tarea"
                  : pendingShorts.length > 0
                    ? "Finalizar y corregir"
                    : "Finalizar sesión"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
        </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
