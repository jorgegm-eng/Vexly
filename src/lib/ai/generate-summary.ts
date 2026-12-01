import { generateTextWithFallback } from "./provider";

export type SummaryLengthPreset = "brief" | "medium" | "detailed";

const LENGTH_GUIDANCE: Record<SummaryLengthPreset, string> = {
  brief:
    "Breve y esquemático (~180-280 palabras): ideal para un repaso relámpago de 2 minutos en móvil.",
  medium:
    "Equilibrado (~350-550 palabras): desarrolla las ideas principales, relaciones clave y ejemplos esenciales.",
  detailed:
    "Detallado (~650-950 palabras): cubre en profundidad todos los conceptos, definiciones, clasificaciones y matices del texto.",
};

export async function generateStudySummary(params: {
  title: string;
  content: string;
  lengthPreset: SummaryLengthPreset;
}): Promise<string> {
  const { title, content, lengthPreset } = params;

  return generateTextWithFallback({
    temperature: 0.3,
    system: `Eres un tutor pedagógico de Vexly especializado en crear resúmenes claros y memorables para leer desde el móvil.
Reglas estrictas:
- Basa el resumen EXCLUSIVAMENTE en el texto del temario proporcionado. No inventes información externa.
- Idioma: español (manteniendo términos técnicos del temario si están en otro idioma).
- Extensión solicitada: ${LENGTH_GUIDANCE[lengthPreset]}
- Formato Markdown limpio (sin bloques de código ni tablas complejas):
  ## Idea principal
  (1 párrafo corto)

  ## Puntos clave
  - **Concepto:** explicación clara y directa
  - ...

  ## Definiciones o datos esenciales
  - ...

  ## Checklist de repaso rápido
  - [ ] Pregunta o verificación rápida 1
  - [ ] Pregunta o verificación rápida 2`,
    prompt: `Tema a resumir: ${title}

Contenido del temario:
${content.slice(0, 65_000)}`,
  });
}
