import {
  CheckCircle2,
  Clock,
  FileUp,
  Layers,
  ListChecks,
  MessageSquareText,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";

const TASK_TYPES = [
  { label: "Flashcards", icon: Layers },
  { label: "Verdadero y falso", icon: CheckCircle2 },
  { label: "Múltiple elección", icon: ListChecks },
  { label: "Pregunta corta", icon: MessageSquareText },
];

export default function PlansPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-[30px] font-bold leading-[36px] tracking-[-0.5px] text-on-surface">
          Planes de estudio
        </h1>
        <p className="text-sm leading-5 text-on-surface-variant">
          Plazos estimados y tareas interactivas adaptadas a tu ritmo.
        </p>
      </header>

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
    </div>
  );
}
