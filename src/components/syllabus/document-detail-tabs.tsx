"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Calendar,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { MarkdownView } from "@/components/syllabus/markdown-view";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatIsoDate, formatShortDateEs } from "@/lib/utils/dates";

export type SectionItem = {
  id: string;
  orderIndex: number;
  title: string;
  content: string;
  pageStart: number | null;
  pageEnd: number | null;
  estimatedMinutes: number;
  keyConcepts: string[];
};

export type SummaryItem = {
  id: string;
  sectionId: string | null;
  title: string;
  contentMarkdown: string;
  lengthPreset: "brief" | "medium" | "detailed";
  planGranularity: "day" | "week";
  scheduledDate: string | null;
  scheduledWeek: number | null;
  scheduledWeekStart: string | null;
  isReviewed: boolean;
};

const LENGTH_OPTIONS = [
  { value: "brief", label: "Breve" },
  { value: "medium", label: "Medio" },
  { value: "detailed", label: "Detallado" },
] as const;

const WEEK_OPTIONS = [
  { offset: 0, label: "Esta semana" },
  { offset: 1, label: "Próx. semana" },
  { offset: 2, label: "En 2 sem." },
  { offset: 3, label: "En 3 sem." },
] as const;

export function DocumentDetailTabs({
  documentId,
  documentTitle,
  sections,
  initialSummaries,
}: {
  documentId: string;
  documentTitle: string;
  sections: SectionItem[];
  initialSummaries: SummaryItem[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"sections" | "summaries">(
    "sections"
  );
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(
    sections[0]?.id ?? null
  );

  // Estado del visor de PDF original
  const [openingPdf, setOpeningPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Estado del generador de resúmenes
  const [summaries, setSummaries] = useState<SummaryItem[]>(initialSummaries);
  const [expandedSummaryId, setExpandedSummaryId] = useState<string | null>(
    initialSummaries[0]?.id ?? null
  );
  const [selectedSectionId, setSelectedSectionId] = useState<string>("all");
  const [lengthPreset, setLengthPreset] = useState<
    "brief" | "medium" | "detailed"
  >("medium");
  const [planGranularity, setPlanGranularity] = useState<"day" | "week">("day");
  const [scheduledDate, setScheduledDate] = useState<string>(() =>
    formatIsoDate(new Date())
  );
  const [weekOffset, setWeekOffset] = useState<number>(0);

  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  async function handleOpenPdf() {
    setOpeningPdf(true);
    setPdfError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/url`);
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setPdfError(data.error || "No se pudo abrir el PDF original.");
        return;
      }
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch {
      setPdfError("Error de conexión al solicitar el PDF.");
    } finally {
      setOpeningPdf(false);
    }
  }

  function jumpToSummarizeSection(sectionId: string) {
    setSelectedSectionId(sectionId);
    setActiveTab("summaries");
  }

  async function handleGenerateSummary(e: FormEvent) {
    e.preventDefault();
    setGenerating(true);
    setGenError(null);

    try {
      const res = await fetch("/api/ai/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId,
          sectionId: selectedSectionId === "all" ? null : selectedSectionId,
          lengthPreset,
          planGranularity,
          scheduledDate: planGranularity === "day" ? scheduledDate : null,
          scheduledWeekOffset: planGranularity === "week" ? weekOffset : 0,
        }),
      });

      const data = (await res.json()) as {
        summary?: SummaryItem;
        error?: string;
      };

      if (!res.ok || !data.summary) {
        setGenError(data.error || "No se pudo generar el resumen.");
        return;
      }

      setSummaries((prev) => [data.summary!, ...prev]);
      setExpandedSummaryId(data.summary.id);
      router.refresh();
    } catch {
      setGenError("Error de conexión al generar el resumen.");
    } finally {
      setGenerating(false);
    }
  }

  async function toggleReviewed(summary: SummaryItem) {
    const nextVal = !summary.isReviewed;
    setSummaries((prev) =>
      prev.map((s) => (s.id === summary.id ? { ...s, isReviewed: nextVal } : s))
    );

    const res = await fetch(`/api/summaries/${summary.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isReviewed: nextVal }),
    });

    if (!res.ok) {
      setSummaries((prev) =>
        prev.map((s) =>
          s.id === summary.id ? { ...s, isReviewed: summary.isReviewed } : s
        )
      );
    } else {
      router.refresh();
    }
  }

  async function deleteSummary(summaryId: string) {
    setSummaries((prev) => prev.filter((s) => s.id !== summaryId));
    await fetch(`/api/summaries/${summaryId}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {/* Botón abrir PDF original */}
      <div className="space-y-2">
        <Button
          type="button"
          variant="glass"
          className="w-full"
          disabled={openingPdf}
          onClick={handleOpenPdf}
        >
          {openingPdf ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ExternalLink className="h-4 w-4 text-primary" />
          )}
          Ver PDF original ({documentTitle})
        </Button>
        {pdfError && (
          <p className="rounded-[12px] bg-error-container px-3.5 py-2 text-xs font-medium text-on-error-container">
            {pdfError}
          </p>
        )}
      </div>

      {/* Tabs horizontales con indicador animado Material 3 */}
      <div className="grid grid-cols-2 rounded-full border border-outline-variant/50 bg-surface-container-low p-1">
        {[
          {
            id: "sections" as const,
            label: `Temas (${sections.length})`,
            icon: FileText,
          },
          {
            id: "summaries" as const,
            label: `Resúmenes (${summaries.length})`,
            icon: BookOpen,
          },
        ].map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={cn(
                "relative flex h-10 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors duration-[120ms] cursor-pointer",
                active ? "text-on-primary" : "text-on-surface-variant"
              )}
            >
              {active && (
                <motion.span
                  layoutId="doc-tabs-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-primary"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Contenido de pestañas */}
      <AnimatePresence mode="wait">
        {activeTab === "sections" ? (
          <motion.div
            key="sections"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="space-y-3"
          >
            {sections.length === 0 ? (
              <Card variant="tonalLow" className="text-center text-sm text-on-surface-variant">
                No se detectaron secciones en este documento.
              </Card>
            ) : (
              sections.map((section) => {
                const expanded = expandedSectionId === section.id;
                return (
                  <Card key={section.id} variant="tonal" className="space-y-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSectionId(expanded ? null : section.id)
                      }
                      className="flex w-full items-start justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="primary"
                            className="font-mono tabular-nums"
                          >
                            Tema {section.orderIndex}
                          </Badge>
                          {section.pageStart && section.pageEnd && (
                            <span className="font-mono text-[11px] tabular-nums text-on-surface-variant">
                              p. {section.pageStart}–{section.pageEnd} · ~
                              {section.estimatedMinutes} min
                            </span>
                          )}
                        </div>
                        <h3 className="text-[16px] font-semibold leading-[22px] text-on-surface">
                          {section.title}
                        </h3>
                      </div>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant">
                        {expanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </span>
                    </button>

                    {section.keyConcepts.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {section.keyConcepts.map((c) => (
                          <Badge key={c} variant="tonal" shape="rounded">
                            {c}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {expanded && (
                      <div className="space-y-3 border-t border-outline-variant/40 pt-3">
                        <p className="max-h-64 overflow-y-auto whitespace-pre-line rounded-[14px] bg-surface-container-low p-3.5 text-xs leading-5 text-on-surface-variant">
                          {section.content}
                        </p>
                        <Button
                          type="button"
                          variant="tonal"
                          size="sm"
                          className="w-full"
                          onClick={() => jumpToSummarizeSection(section.id)}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Resumir este tema con IA
                        </Button>
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </motion.div>
        ) : (
          <motion.div
            key="summaries"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="space-y-5"
          >
            {/* Generador de resúmenes con planificación */}
            <Card variant="glass">
              <form onSubmit={handleGenerateSummary} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[18px] font-semibold text-on-surface">
                    Generar resumen con IA
                  </h2>
                  <Badge variant="accent">Planificable</Badge>
                </div>

                {/* Alcance */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="summary-scope"
                    className="block text-xs font-semibold text-on-surface-variant"
                  >
                    Qué quieres resumir
                  </label>
                  <select
                    id="summary-scope"
                    disabled={generating}
                    value={selectedSectionId}
                    onChange={(e) => setSelectedSectionId(e.target.value)}
                    className="h-11 w-full rounded-[14px] border border-outline-variant/70 bg-surface-container-lowest px-3.5 text-sm text-on-surface outline-none focus:border-primary"
                  >
                    <option value="all">Documento completo</option>
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        Tema {s.orderIndex}: {s.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Extensión */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-on-surface-variant">
                    Extensión
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {LENGTH_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={generating}
                        onClick={() => setLengthPreset(opt.value)}
                        className={cn(
                          "h-10 rounded-[12px] text-xs font-semibold transition-all duration-[120ms] cursor-pointer",
                          lengthPreset === opt.value
                            ? "bg-primary text-on-primary"
                            : "border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Planificación por días o semanas */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-on-surface-variant">
                    Planificar lectura
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "day" as const, label: "Por día", icon: Calendar },
                      {
                        id: "week" as const,
                        label: "Por semana",
                        icon: CalendarRange,
                      },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        disabled={generating}
                        onClick={() => setPlanGranularity(id)}
                        className={cn(
                          "flex h-10 items-center justify-center gap-1.5 rounded-[12px] text-xs font-semibold transition-all duration-[120ms] cursor-pointer",
                          planGranularity === id
                            ? "bg-accent text-on-accent"
                            : "border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>

                  {planGranularity === "day" ? (
                    <input
                      type="date"
                      disabled={generating}
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="h-11 w-full rounded-[14px] border border-outline-variant/70 bg-surface-container-lowest px-3.5 font-mono text-xs text-on-surface outline-none focus:border-primary"
                    />
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {WEEK_OPTIONS.map((w) => (
                        <button
                          key={w.offset}
                          type="button"
                          disabled={generating}
                          onClick={() => setWeekOffset(w.offset)}
                          className={cn(
                            "h-9 rounded-[12px] text-xs font-semibold transition-all duration-[120ms] cursor-pointer",
                            weekOffset === w.offset
                              ? "bg-secondary-container text-on-secondary-container ring-1 ring-primary/40"
                              : "border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant"
                          )}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {genError && (
                  <p className="rounded-[12px] bg-error-container px-3.5 py-2.5 text-xs font-medium text-on-error-container">
                    {genError}
                  </p>
                )}

                {generating ? (
                  <div className="space-y-2.5 rounded-[14px] bg-secondary-container/60 p-3.5 text-center">
                    <div className="flex items-center justify-center gap-2 text-xs font-semibold text-primary">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Redactando resumen con IA...</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
                      <motion.div
                        className="h-full w-2/5 rounded-full bg-gradient-to-r from-[#2D47D9] via-[#00A896] to-[#2D47D9]"
                        animate={{ x: ["-100%", "260%"] }}
                        transition={{
                          repeat: Infinity,
                          duration: 1.35,
                          ease: [0.4, 0, 0.2, 1],
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <Button type="submit" size="lg" className="w-full">
                    <Sparkles className="h-4 w-4" />
                    Generar resumen
                  </Button>
                )}
              </form>
            </Card>

            {/* Lista de resúmenes guardados */}
            <div className="space-y-3">
              {summaries.length === 0 ? (
                <Card
                  variant="tonalLow"
                  className="text-center text-sm text-on-surface-variant"
                >
                  Aún no has creado resúmenes para este documento.
                </Card>
              ) : (
                summaries.map((summary) => {
                  const expanded = expandedSummaryId === summary.id;
                  const scheduleLabel =
                    summary.planGranularity === "day" && summary.scheduledDate
                      ? formatShortDateEs(summary.scheduledDate)
                      : summary.scheduledWeek
                        ? `Semana ${summary.scheduledWeek}`
                        : "Sin fecha";

                  return (
                    <Card
                      key={summary.id}
                      variant="tonal"
                      className={cn(
                        "space-y-3",
                        summary.isReviewed && "border-success/40"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSummaryId(expanded ? null : summary.id)
                        }
                        className="flex w-full items-start justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant={summary.isReviewed ? "success" : "accent"}
                              className="font-mono tabular-nums"
                            >
                              {scheduleLabel}
                            </Badge>
                            {summary.isReviewed && (
                              <Badge variant="success">Repasado</Badge>
                            )}
                          </div>
                          <h3 className="text-[15px] font-semibold leading-5 text-on-surface">
                            {summary.title}
                          </h3>
                        </div>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant">
                          {expanded ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </span>
                      </button>

                      {expanded && (
                        <div className="space-y-4 border-t border-outline-variant/40 pt-3">
                          <MarkdownView content={summary.contentMarkdown} />

                          <div className="flex items-center gap-2 pt-2">
                            <Button
                              type="button"
                              variant={summary.isReviewed ? "tonal" : "accent"}
                              size="sm"
                              className="flex-1"
                              onClick={() => void toggleReviewed(summary)}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              {summary.isReviewed
                                ? "Marcado como repasado"
                                : "Marcar como repasado"}
                            </Button>

                            <button
                              type="button"
                              onClick={() => void deleteSummary(summary.id)}
                              aria-label="Eliminar resumen"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant hover:bg-error-container hover:text-on-error-container cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </Card>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
