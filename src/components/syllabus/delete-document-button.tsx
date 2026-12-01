"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteDocumentButton({
  documentId,
  title,
}: {
  documentId: string;
  title: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/documents/${documentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  }

  if (confirming) {
    return (
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          disabled={deleting}
          onClick={handleDelete}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-error px-3 text-xs font-semibold text-on-error transition-transform duration-[120ms] ease-out active:scale-95 disabled:opacity-60 cursor-pointer"
        >
          {deleting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            "Borrar"
          )}
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={() => setConfirming(false)}
          className="inline-flex h-9 items-center rounded-full bg-surface-container-low px-2.5 text-xs font-semibold text-on-surface-variant hover:text-on-surface cursor-pointer"
        >
          No
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label={`Eliminar ${title}`}
      title="Eliminar documento"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant transition-colors duration-[120ms] ease-out hover:bg-error-container hover:text-on-error-container active:scale-95 cursor-pointer"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
