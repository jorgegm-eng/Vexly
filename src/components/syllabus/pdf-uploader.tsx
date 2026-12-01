"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  FileText,
  FileUp,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const DAY_OPTIONS = [3, 7, 14, 30] as const;
const MINUTE_OPTIONS = [15, 30, 45, 60] as const;
const DIFFICULTY_OPTIONS = [
  { value: "beginner", label: "Básico" },
  { value: "intermediate", label: "Intermedio" },
  { value: "advanced", label: "Avanzado" },
] as const;

const LOADING_STEPS = [
  "Subiendo PDF de forma segura...",
  "Extrayendo el texto del temario...",
  "Analizando temas y estimando plazos con IA...",
  "Creando tu plan y las tareas del Día 1...",
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PdfUploader() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [targetDays, setTargetDays] = useState<number>(7);
  const [dailyMinutes, setDailyMinutes] = useState<number>(30);
  const [difficulty, setDifficulty] = useState<
    "beginner" | "intermediate" | "advanced"
  >("intermediate");

  const [submitting, setSubmitting] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const selected = e.target.files?.[0];
    if (!selected) return;

    const isPdf =
      selected.type === "application/pdf" ||
      selected.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setError("Selecciona un archivo en formato PDF (.pdf).");
      return;
    }

    if (selected.size > 15 * 1024 * 1024) {
      setError("El archivo supera el límite de 15 MB.");
      return;
    }

    setFile(selected);
    if (!customTitle) {
      setCustomTitle(selected.name.replace(/\.pdf$/i, ""));
    }
  }

  function clearFile() {
    setFile(null);
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Primero elige un documento PDF.");
      return;
    }

    setError(null);
    setSubmitting(true);
    setStepIndex(0);

    const timer = window.setInterval(() => {
      setStepIndex((prev) =>
        prev < LOADING_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 2800);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("targetDays", String(targetDays));
      formData.append("dailyMinutes", String(dailyMinutes));
      formData.append("difficulty", difficulty);
      if (customTitle.trim()) {
        formData.append("customTitle", customTitle.trim());
      }

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json()) as {
        planId?: string;
        documentId?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error || "No se pudo analizar el temario.");
        return;
      }

      router.refresh();
      if (data.planId) {
        router.push(`/plans/${data.planId}`);
      } else {
        clearFile();
      }
    } catch {
      setError("Error de conexión al subir el temario. Inténtalo de nuevo.");
    } finally {
      window.clearInterval(timer);
      setSubmitting(false);
    }
  }

  return (
    <Card variant="glass" className="space-y-5">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Selector de archivo PDF */}
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileChange}
          disabled={submitting}
          className="hidden"
          id="pdf-upload-input"
        />

        {!file ? (
          <label
            htmlFor="pdf-upload-input"
            className="flex cursor-pointer flex-col items-center justify-center rounded-[16px] border border-dashed border-primary/45 bg-surface-container-low/70 px-4 py-7 text-center transition-colors duration-[120ms] ease-out hover:bg-secondary-container/40 active:scale-[0.99]"
          >
            <div className="flex h-13 w-13 items-center justify-center rounded-[16px] bg-gradient-to-br from-[#2D47D9] to-[#0028C2] text-white shadow-[0_10px_24px_-8px_rgba(0,40,194,0.45)]">
              <FileUp className="h-6 w-6" />
            </div>
            <p className="mt-3.5 font-display text-[18px] font-semibold text-on-surface">
              Subir temario en PDF
            </p>
            <p className="mt-1 text-xs leading-4 text-on-surface-variant">
              Toca para elegir un archivo · Máximo 15 MB
            </p>
          </label>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-[16px] border border-outline-variant/60 bg-surface-container-lowest p-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-secondary-container text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-on-surface">
                  {file.name}
                </p>
                <p className="font-mono text-[11px] tabular-nums text-on-surface-variant">
                  {formatFileSize(file.size)} · PDF
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearFile}
              disabled={submitting}
              aria-label="Quitar archivo"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant hover:text-on-surface"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Opciones de personalización del plan */}
        {file && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="custom-title"
                className="block text-xs font-semibold tracking-[0.2px] text-on-surface-variant"
              >
                Nombre del temario (opcional)
              </label>
              <input
                id="custom-title"
                type="text"
                maxLength={120}
                disabled={submitting}
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Ej. Biología celular · Tema 3"
                className="h-11 w-full rounded-[16px] border border-outline-variant/70 bg-surface-container-lowest px-4 text-sm text-on-surface outline-none transition-colors duration-[120ms] focus:border-primary"
              />
            </div>

            {/* Plazo estimado */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold tracking-[0.2px] text-on-surface-variant">
                Plazo objetivo
              </span>
              <div className="grid grid-cols-4 gap-2">
                {DAY_OPTIONS.map((days) => {
                  const selected = targetDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      disabled={submitting}
                      onClick={() => setTargetDays(days)}
                      className={cn(
                        "h-10 rounded-[12px] font-mono text-xs font-bold tabular-nums transition-all duration-[120ms] ease-out active:scale-95 cursor-pointer",
                        selected
                          ? "bg-primary text-on-primary shadow-[0_6px_16px_-6px_rgba(0,40,194,0.45)]"
                          : "border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:text-on-surface"
                      )}
                    >
                      {days} d
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tiempo diario */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold tracking-[0.2px] text-on-surface-variant">
                Dedicación diaria
              </span>
              <div className="grid grid-cols-4 gap-2">
                {MINUTE_OPTIONS.map((mins) => {
                  const selected = dailyMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      disabled={submitting}
                      onClick={() => setDailyMinutes(mins)}
                      className={cn(
                        "h-10 rounded-[12px] font-mono text-xs font-bold tabular-nums transition-all duration-[120ms] ease-out active:scale-95 cursor-pointer",
                        selected
                          ? "bg-accent text-on-accent"
                          : "border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:text-on-surface"
                      )}
                    >
                      {mins} m
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nivel */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold tracking-[0.2px] text-on-surface-variant">
                Nivel de profundidad
              </span>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTY_OPTIONS.map((opt) => {
                  const selected = difficulty === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={submitting}
                      onClick={() => setDifficulty(opt.value)}
                      className={cn(
                        "h-10 rounded-[12px] text-xs font-semibold transition-all duration-[120ms] ease-out active:scale-95 cursor-pointer",
                        selected
                          ? "bg-secondary-container text-on-secondary-container ring-1 ring-primary/40"
                          : "border border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:text-on-surface"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-[12px] bg-error-container px-3.5 py-2.5 text-xs font-medium text-on-error-container">
            {error}
          </p>
        )}

        {submitting ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            className="space-y-3 rounded-[16px] border border-primary/25 bg-secondary-container/60 p-4 text-center"
          >
            <div className="flex min-h-6 items-center justify-center gap-2 text-sm font-semibold text-primary">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              <AnimatePresence mode="wait">
                <motion.span
                  key={stepIndex}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                >
                  {LOADING_STEPS[stepIndex]}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
              <motion.div
                className="h-full w-2/5 rounded-full bg-gradient-to-r from-[#2D47D9] via-[#00A896] to-[#2D47D9]"
                animate={{ x: ["-100%", "260%"] }}
                transition={{
                  repeat: Infinity,
                  duration: 1.4,
                  ease: [0.4, 0, 0.2, 1],
                }}
              />
            </div>
            <p className="text-xs text-on-surface-variant">
              Esto suele tardar entre 10 y 25 segundos según el tamaño del PDF.
            </p>
          </motion.div>
        ) : (
          file && (
            <Button type="submit" size="lg" className="w-full">
              <Sparkles className="h-4 w-4" />
              Analizar temario
            </Button>
          )
        )}

        {!file && (
          <div className="flex justify-center">
            <Badge variant="accent">
              <Sparkles className="h-3.5 w-3.5" />
              Gemini Flash · Plan + flashcards + quizzes
            </Badge>
          </div>
        )}
      </form>
    </Card>
  );
}
