import { extractText } from "unpdf";

export type ExtractedPdf = {
  pageCount: number;
  pages: string[];
  fullText: string;
  annotatedText: string;
};

const MIN_CHARS_PER_PAGE = 25;
const MAX_AI_CONTEXT_CHARS = 120_000;

function cleanPageText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractPdfContent(
  buffer: ArrayBuffer
): Promise<ExtractedPdf> {
  const { totalPages, text } = await extractText(new Uint8Array(buffer), {
    mergePages: false,
  });

  const rawPages = Array.isArray(text) ? text : [String(text ?? "")];
  const pages = rawPages.map(cleanPageText);
  const fullText = pages.filter(Boolean).join("\n\n");

  const avgChars = totalPages > 0 ? fullText.length / totalPages : 0;
  if (!fullText || avgChars < MIN_CHARS_PER_PAGE) {
    throw new Error(
      "No se pudo extraer texto suficiente de este PDF. Parece un documento escaneado como imagen; sube un PDF con texto seleccionable."
    );
  }

  const annotatedParts: string[] = [];
  let accumulated = 0;

  for (let i = 0; i < pages.length; i++) {
    const pageText = pages[i];
    if (!pageText) continue;

    const block = `[Página ${i + 1}]\n${pageText}`;
    if (accumulated + block.length > MAX_AI_CONTEXT_CHARS) {
      const remaining = MAX_AI_CONTEXT_CHARS - accumulated;
      if (remaining > 500) {
        annotatedParts.push(block.slice(0, remaining) + "\n[...contenido truncado por extensión...]");
      }
      break;
    }

    annotatedParts.push(block);
    accumulated += block.length + 2;
  }

  return {
    pageCount: totalPages || pages.length,
    pages,
    fullText,
    annotatedText: annotatedParts.join("\n\n"),
  };
}

export function sliceSectionText(
  pages: string[],
  pageStart: number,
  pageEnd: number
): string {
  const safeStart = Math.max(1, Math.min(pageStart, pages.length));
  const safeEnd = Math.max(safeStart, Math.min(pageEnd, pages.length));
  const content = pages
    .slice(safeStart - 1, safeEnd)
    .filter(Boolean)
    .join("\n\n");

  return content || pages[0] || "";
}
