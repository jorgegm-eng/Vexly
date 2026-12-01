import {
  BookOpen,
  CalendarRange,
  FileText,
  FileUp,
  Sparkles,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/card";

export default function SyllabusPage() {
  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-[30px] font-bold leading-[36px] tracking-[-0.5px] text-on-surface">
            Temario
          </h1>
          <p className="text-sm leading-5 text-on-surface-variant">
            Tus PDFs subidos y resúmenes planificados por días o semanas.
          </p>
        </div>
        <Badge variant="primary" className="font-mono">
          PDF
        </Badge>
      </header>

      {/* Zona Liquid Glass para subir PDF (se conecta en Fase 2) */}
      <Card
        variant="glass"
        className="border-dashed border-primary/40 text-center"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[16px] bg-gradient-to-br from-[#2D47D9] to-[#0028C2] text-white shadow-[0_10px_24px_-8px_rgba(0,40,194,0.45)]">
          <FileUp className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-display text-[20px] font-semibold leading-[26px] tracking-[-0.2px] text-on-surface">
          Subir temario en PDF
        </h2>
        <p className="mt-1.5 text-sm leading-5 text-on-surface-variant">
          La IA dividirá tu documento en temas, estimará plazos y te permitirá
          generar resúmenes a medida.
        </p>
        <div className="mt-4 flex justify-center">
          <Badge variant="accent">
            <Sparkles className="h-3.5 w-3.5" />
            Próximo paso: Fase 2 · Motor PDF + Gemini
          </Badge>
        </div>
      </Card>

      {/* Resúmenes planificados */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[20px] font-semibold leading-[26px] tracking-[-0.2px] text-on-surface">
            Resúmenes planificados
          </h2>
          <Badge variant="tonal" shape="rounded">
            <CalendarRange className="h-3.5 w-3.5" />
            Días / Semanas
          </Badge>
        </div>

        <Card variant="tonal" className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-accent-container text-on-accent-container">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <p className="text-[16px] font-semibold leading-[22px] text-on-surface">
              Sin resúmenes todavía
            </p>
            <p className="text-sm leading-5 text-on-surface-variant">
              Selecciona temas de tu PDF para generar resúmenes y agendar su repaso.
            </p>
          </div>
        </Card>
      </section>

      {/* Documentos subidos */}
      <section className="space-y-3">
        <h2 className="font-display text-[20px] font-semibold leading-[26px] tracking-[-0.2px] text-on-surface">
          Documentos subidos
        </h2>
        <Card variant="tonalLow" className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-surface-container text-on-surface-variant">
            <FileText className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <p className="text-[16px] font-semibold leading-[22px] text-on-surface">
              Biblioteca vacía
            </p>
            <p className="text-sm leading-5 text-on-surface-variant">
              Aquí aparecerán tus temarios con su índice interactivo y visor.
            </p>
          </div>
        </Card>
      </section>
    </div>
  );
}
