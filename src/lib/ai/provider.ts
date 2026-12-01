import { google } from "@ai-sdk/google";
import { generateObject, generateText } from "ai";
import type { z } from "zod";

const DEFAULT_MODEL_CHAIN = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];

export function getCandidateModelIds(): string[] {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error(
      "Falta GOOGLE_GENERATIVE_AI_API_KEY en .env.local. Obtén una clave gratuita en Google AI Studio."
    );
  }

  const custom = process.env.GEMINI_MODEL?.trim();
  if (custom) {
    return [custom, ...DEFAULT_MODEL_CHAIN.filter((id) => id !== custom)];
  }
  return DEFAULT_MODEL_CHAIN;
}

export function getPrimaryModel() {
  const [first] = getCandidateModelIds();
  return google(first);
}

function isRetryableModelError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : "";
  return (
    msg.includes("503") ||
    msg.includes("high demand") ||
    msg.includes("overloaded") ||
    msg.includes("unavailable") ||
    msg.includes("429") ||
    msg.includes("quota") ||
    msg.includes("rate limit") ||
    msg.includes("404") ||
    msg.includes("no longer available")
  );
}

export async function generateObjectWithFallback<T extends z.ZodTypeAny>(params: {
  schema: T;
  system: string;
  prompt: string;
  temperature?: number;
}): Promise<z.infer<T>> {
  const modelIds = getCandidateModelIds();
  let lastError: unknown;

  for (let i = 0; i < modelIds.length; i++) {
    const modelId = modelIds[i];
    try {
      const { object } = await generateObject({
        model: google(modelId),
        schema: params.schema,
        system: params.system,
        prompt: params.prompt,
        temperature: params.temperature ?? 0.3,
        maxRetries: 1,
      });
      return object;
    } catch (err) {
      lastError = err;
      const hasNext = i < modelIds.length - 1;
      if (!hasNext || !isRetryableModelError(err)) {
        throw err;
      }
    }
  }

  throw lastError;
}

export async function generateTextWithFallback(params: {
  system: string;
  prompt: string;
  temperature?: number;
}): Promise<string> {
  const modelIds = getCandidateModelIds();
  let lastError: unknown;

  for (let i = 0; i < modelIds.length; i++) {
    const modelId = modelIds[i];
    try {
      const { text } = await generateText({
        model: google(modelId),
        system: params.system,
        prompt: params.prompt,
        temperature: params.temperature ?? 0.35,
        maxRetries: 1,
      });
      return text.trim();
    } catch (err) {
      lastError = err;
      const hasNext = i < modelIds.length - 1;
      if (!hasNext || !isRetryableModelError(err)) {
        throw err;
      }
    }
  }

  throw lastError;
}
