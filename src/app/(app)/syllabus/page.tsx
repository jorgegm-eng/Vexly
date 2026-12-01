import { desc, eq } from "drizzle-orm";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarRange,
  CheckCircle2,
  Clock,
  FileText,
} from "lucide-react";
import Link from "next/link";
import { DeleteDocumentButton } from "@/components/syllabus/delete-document-button";
import { PdfUploader } from "@/components/syllabus/pdf-uploader";
import { Badge, Card } from "@/components/ui/card";
import { getDb } from "@/db";
import { documents, summaries } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { formatShortDateEs } from "@/lib/utils/dates";

export const dynamic = "force-dynamic";

export default async function SyllabusPage() {
  let userDocs: Array<typeof documents.$inferSelect> = [];
  let userSummaries: Array<typeof summaries.$inferSelect> = [];

  try {
    const supabase = await createClient();
    const user = supabase ? (await supabase.auth.getUser()).data.user : null;

    if (user && process.env.DATABASE_URL) {
      const db = getDb();
      const [docsList, summariesList] = await Promise.all([
        db
          .select()
          .from(documents)
          .where(eq(documents.userId, user.id))
          .orderBy(desc(documents.createdAt)),
        db
          .select()
          .from(summaries)
          .where(eq(summaries.userId, user.id))
          .orderBy(desc(summaries.createdAt)),
      ]);

      userDocs = docsList;
      userSummaries = summariesList;
    }
  } catch {
    // Render limpio si la BD no responde
  }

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
        <Badge variant="primary" className="font-mono tabular-nums">
          {userDocs.length} PDF
        </Badge>
      </header>

      {/* Subida y análisis real de PDF */}
      <PdfUploader />

      {/* Documentos subidos */}
      <section className="space-y-3">
        <h2 className="font-display text-[20px] font-semibold leading-[26px] tracking-[-0.2px] text-on-surface">
          Documentos subidos
        </h2>

        {userDocs.length === 0 ? (
          <Card variant="tonalLow" className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-surface-container text-on-surface-variant">
              <FileText className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[16px] font-semibold leading-[22px] text-on-surface">
                Biblioteca vacía
              </p>
              <p className="text-sm leading-5 text-on-surface-variant">
                Sube tu primer PDF arriba y aparecerá aquí con su índice, visor y resúmenes.
              </p>
            </div>
          </Card>
        ) : (
          <div className="space-y-3">
            {userDocs.map((doc) => {
              const isReady = doc.status === "ready";
              const isFailed = doc.status === "failed";

              return (
                <Card
                  key={doc.id}
                  variant="tonal"
                  className="flex items-center justify-between gap-3"
                >
                  <Link
                    href={`/syllabus/${doc.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3.5"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-secondary-container text-primary">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-[15px] font-semibold leading-5 text-on-surface">
                        {doc.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] tabular-nums text-on-surface-variant">
                          {doc.pageCount ?? "—"} págs
                        </span>
                        {isReady && (
                          <Badge
                            variant="success"
                            className="py-0.5 text-[11px]"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Listo
                          </Badge>
                        )}
                        {!isReady && !isFailed && (
                          <Badge
                            variant="warning"
                            className="py-0.5 text-[11px]"
                          >
                            <Clock className="h-3 w-3" />
                            Analizando
                          </Badge>
                        )}
                        {isFailed && (
                          <Badge variant="error" className="py-0.5 text-[11px]">
                            <AlertCircle className="h-3 w-3" />
                            Error
                          </Badge>
                        )}
                      </div>
                    </div>
                  </Link>

                  <div className="flex shrink-0 items-center gap-2">
                    <DeleteDocumentButton
                      documentId={doc.id}
                      title={doc.title}
                    />
                    <Link
                      href={`/syllabus/${doc.id}`}
                      aria-label={`Ver temario y resúmenes de ${doc.title}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-primary transition-transform duration-[120ms] ease-out active:scale-95"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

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

        {userSummaries.length === 0 ? (
          <Card variant="tonalLow" className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-accent-container text-on-accent-container">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[16px] font-semibold leading-[22px] text-on-surface">
                Sin resúmenes todavía
              </p>
              <p className="text-sm leading-5 text-on-surface-variant">
                Abre cualquiera de tus PDFs arriba para generar resúmenes con IA
                y agendarlos por día o semana.
              </p>
            </div>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {userSummaries.map((summary) => {
              const scheduleLabel =
                summary.planGranularity === "day" && summary.scheduledDate
                  ? formatShortDateEs(summary.scheduledDate)
                  : summary.scheduledWeek
                    ? `Semana ${summary.scheduledWeek}`
                    : "Sin fecha";

              return (
                <Link
                  key={summary.id}
                  href={`/syllabus/${summary.documentId}`}
                  className="block"
                >
                  <Card
                    variant="tonal"
                    className="flex items-center justify-between gap-3 transition-transform duration-[120ms] ease-out active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-accent-container text-on-accent-container">
                        <BookOpen className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <p className="truncate text-sm font-semibold text-on-surface">
                          {summary.title}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant={summary.isReviewed ? "success" : "accent"}
                            className="py-0.5 font-mono text-[11px] tabular-nums"
                          >
                            {scheduleLabel}
                          </Badge>
                          {summary.isReviewed && (
                            <Badge
                              variant="success"
                              className="py-0.5 text-[11px]"
                            >
                              Repasado
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-on-surface-variant" />
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
