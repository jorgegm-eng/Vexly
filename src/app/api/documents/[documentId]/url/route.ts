import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { documents } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ documentId: string }> }
) {
  try {
    const { documentId } = await context.params;
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase no está configurado." },
        { status: 500 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Debes iniciar sesión." },
        { status: 401 }
      );
    }

    const db = getDb();
    const [doc] = await db
      .select({ id: documents.id, storagePath: documents.storagePath })
      .from(documents)
      .where(and(eq(documents.id, documentId), eq(documents.userId, user.id)))
      .limit(1);

    if (!doc) {
      return NextResponse.json(
        { error: "Documento no encontrado." },
        { status: 404 }
      );
    }

    // URL firmada temporal (5 minutos) para leer el PDF privado en el móvil
    const { data, error } = await supabase.storage
      .from("documents")
      .createSignedUrl(doc.storagePath, 300);

    if (error || !data?.signedUrl) {
      return NextResponse.json(
        { error: "No se pudo generar el enlace seguro del PDF." },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: data.signedUrl });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al obtener el PDF.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
