import 'server-only';

// Gemini Interactions API: https://aistudio.google.com/docs
const URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';

export const hasKey = () => Boolean(process.env.GEMINI_API_KEY);

type Part = { type?: string; text?: string; data?: string };
type Interaction = { steps?: { type?: string; content?: Part[] }[] };

/** Gemini said no. Carries only its status, never the key or the full message. */
export class GeminiError extends Error {
  constructor(readonly status: number, detail: string) { super(`Gemini ${status}: ${detail}`); }
}

/** Sends one request and returns the last piece of the wanted type from the model's answer. */
export async function ask(body: object, want: 'text' | 'audio', ms: number): Promise<Part> {
  const res = await fetch(URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
    body: JSON.stringify({ ...body, store: false }),
    signal: AbortSignal.timeout(ms),
    cache: 'no-store',
  });
  if (!res.ok) throw new GeminiError(res.status, (await res.text()).slice(0, 300));
  const answer = (await res.json()) as Interaction;
  const part = answer.steps?.filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []).filter((c) => c.type === want).at(-1);
  if (!part) throw new Error(`Gemini returned no ${want}`);
  return part;
}
