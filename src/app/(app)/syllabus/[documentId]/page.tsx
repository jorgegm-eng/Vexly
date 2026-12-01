import { and, asc, desc, eq } from "drizzle-orm";
import { ArrowLeft, Sparkles } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentDetailTabs } from "@/components/syllabus/document-detail-tabs";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/card";
import { getDb } from "@/db";
import {
  documents,
  documentSections,
  studyPlans,
  summaries,
} from "@/db/schema";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = await params;

  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  if (!user || !process.env.DATABASE_URL) {
    notFound();
  }

  const db = getDb();
  const [doc] = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, documentId), eq(documents.userId, user.id)))
    .limit(1);

  if (!doc) {
    notFound();
  }

  const [sections, docSummaries, [relatedPlan]] = await Promise.all([
    db
      .select()
      .from(documentSections)
      .where(eq(documentSections.documentId, doc.id))
      .orderBy(asc(documentSections.orderIndex)),
    db
      .select()
      .from(summaries)
      .where(and(eq(summaries.documentId, doc.id), eq(summaries.userId, user.id)))
      .orderBy(desc(summaries.createdAt)),
    db
      .select({ id: studyPlans.id })
      .from(studyPlans)
      .where(
        and(eq(studyPlans.documentId, doc.id), eq(studyPlans.userId, user.id))
      )
      .orderBy(desc(studyPlans.createdAt))
      .limit(1),
  ]);

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/syllabus"
            aria-label="Volver al temario"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant/60 bg-surface-container-lowest text-on-surface"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          {relatedPlan && (
            <Link
              href={`/plans/${relatedPlan.id}`}
              className={buttonVariants({ variant: "tonal", size: "sm" })}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Ir a su plan
            </Link>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary" className="font-mono tabular-nums">
              {doc.pageCount ?? "—"} págs
            </Badge>
            <Badge variant="tonal" className="font-mono tabular-nums">
              {sections.length} temas
            </Badge>
          </div>
          <h1 className="font-display text-[26px] font-bold leading-[32px] tracking-[-0.3px] text-on-surface">
            {doc.title}
          </h1>
        </div>
      </header>

      <DocumentDetailTabs
        documentId={doc.id}
        documentTitle={doc.title}
        sections={sections}
        initialSummaries={docSummaries}
      />
    </div>
  );
}
