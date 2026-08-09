import { GoogleGenAI, ThinkingLevel, ApiError } from "@google/genai";

// Single shared client. Every AI feature (summaries, categorization, chat,
// voice-command parsing) should call `askClaude` below instead of hitting
// the API directly, so retries/error-handling/model choice live in one place.
//
// NOTE: this uses Google's Gemini API (free tier, no card required) via the
// current `@google/genai` SDK -- the older `@google/generative-ai` package
// is legacy and doesn't expose thinking controls for newer models. The
// function is still named `askClaude` so ai-actions.ts and every future AI
// feature built on top of it don't need to change if we ever swap providers
// again -- only this file would.
let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to .env.local (see .env.local.example)."
    );
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return client;
}

// Model kept in one place so it's easy to bump later.
// NOTE: gemini-2.5-flash returns 404 for newly created API keys/projects as
// of mid-2026 (Google is phasing it out for new users ahead of its official
// Oct 2026 shutdown). gemini-3.5-flash is the current successor and is free
// on the same tier. If this ever 404s again, check
// https://ai.google.dev/gemini-api/docs/deprecations for the current model.
const MODEL = "gemini-3.5-flash";

/**
 * Sends a single prompt to Gemini and returns the plain-text reply.
 * Keep prompts short and specific -- this is meant for small, fast
 * task-related asks (summarizing, categorizing, parsing a voice command),
 * not open-ended chat with history (that gets its own function later).
 *
 * IMPORTANT: gemini-3.5-flash is a reasoning model -- its internal "thinking"
 * tokens count against the SAME maxOutputTokens budget as the visible
 * answer. Without thinkingLevel set low, it can burn the entire budget on
 * invisible reasoning and return a truncated (or empty) answer with no
 * error. See https://ai.google.dev/gemini-api/docs/generate-content/thinking
 */
export async function askClaude(params: {
  system?: string;
  prompt: string;
  maxTokens?: number;
}): Promise<string> {
  const { system, prompt, maxTokens = 1024 } = params;

  const ai = getClient();

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      systemInstruction: system,
      maxOutputTokens: maxTokens,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.MINIMAL,
      },
    },
  });

  return (response.text ?? "").trim();
}

/**
 * Gemini's free tier has a per-day request cap per model (currently 20/day
 * for gemini-3.5-flash on new projects -- Google has been tightening free
 * quotas repeatedly through 2026, so treat this as a fact of the free tier
 * rather than a bug). When it's hit, the SDK throws an ApiError with
 * status 429. Every AI feature should show a clear, honest message for
 * this specific case rather than a generic "something went wrong" -- the
 * app isn't broken, the free quota is just used up for now.
 *
 * Use this in every ai-actions.ts catch block:
 *   catch (err) {
 *     return { ok: false, error: describeAiError(err) };
 *   }
 */
export function describeAiError(err: unknown): string {
  if (err instanceof ApiError && err.status === 429) {
    return (
      "You've hit the free AI usage limit for today (the Gemini free tier caps " +
      "requests per day). It resets in about 24 hours, or you can add billing " +
      "in Google AI Studio to lift the cap. Everything else in the app still works."
    );
  }
  return "AI is unavailable right now. Try again in a moment.";
}
