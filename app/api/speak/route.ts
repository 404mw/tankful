import { ask, hasKey } from '@/lib/gemini';
import { tooMany } from '@/lib/limit';
import { spoken } from '@/lib/words';

// The request names a sentence. It never carries text, so nobody can make the voice say something else.
export async function POST(req: Request) {
  if (!hasKey()) return Response.json({ error: 'The voice is not set up' }, { status: 503 });
  if (tooMany(req)) return Response.json({ error: 'Too many requests' }, { status: 429 });

  const what = await req.json().catch(() => null);
  const text = what && typeof what === 'object' ? spoken(what) : null;
  if (!text) return Response.json({ error: 'Unknown sentence' }, { status: 400 });

  try {
    const part = await ask({
      model: process.env.GEMINI_VOICE_MODEL || 'gemini-3.8-flash-tts',
      input: [{
        type: 'user_input',
        content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style: 'warm, clear and unhurried, in Pakistani Urdu' }] }],
      }],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice: process.env.GEMINI_VOICE || 'Kore' }] },
    }, 'audio', 20000);
    return new Response(Buffer.from(part.data ?? '', 'base64'), { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('speak', error);
    return Response.json({ error: 'The voice is not available' }, { status: 502 });
  }
}
