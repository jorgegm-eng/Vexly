import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { documents } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";

export async function DELETE(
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

    // 1. Borrar el PDF del bucket privado en Supabase Storage
    await supabase.storage.from("documents").remove([doc.storagePath]);

    // 2. Borrar el documento en PostgreSQL (ON DELETE CASCADE limpia secciones, planes, tareas y resúmenes)
    await db
      .delete(documents)
      .where(and(eq(documents.id, doc.id), eq(documents.userId, user.id)));

    return NextResponse.json({ deleted: true });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo eliminar el documento.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
