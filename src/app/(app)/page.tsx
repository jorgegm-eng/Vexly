import {
  ArrowRight,
  BookOpen,
  FileUp,
  Flame,
  Sparkles,
  Target,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card, ProgressBar } from "@/components/ui/card";

export default function HomePage() {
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
            <Badge variant="onHero">
              <Target className="h-3.5 w-3.5" />
              Misión diaria
            </Badge>
            <h2 className="font-display text-[24px] font-bold leading-[30px] tracking-[-0.25px] text-white">
              Completa 5 tareas hoy
            </h2>
            <p className="text-sm leading-5 text-white/80">
              Cumple tu meta para registrar el día en tu calendario y mantener tu racha activa.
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
              0 / 5 · 0%
            </span>
          </div>
          <ProgressBar value={0} max={5} tone="onHero" />
        </div>

        <div className="relative mt-5">
          <Link
            href="/syllabus"
            className={buttonVariants({
              variant: "onHero",
              size: "lg",
              className: "w-full",
            })}
          >
            <FileUp className="h-4 w-4" />
            Subir temario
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
      </section>

      {/* Resúmenes planificados */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[20px] font-semibold leading-[26px] tracking-[-0.2px] text-on-surface">
            Resúmenes planificados
          </h2>
          <Badge variant="accent">IA</Badge>
        </div>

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
      </section>
    </div>
  );
}
