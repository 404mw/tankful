import 'server-only';

// A small brake so one visitor cannot use up the Gemini key. It counts per server instance,
// so set a spending limit on the key as well.
const PER_MINUTE = 12;
const seen = new Map<string, number[]>();

export function tooMany(req: Request): boolean {
  const who = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  const now = Date.now();
  if (seen.size > 5000) seen.clear();
  const recent = (seen.get(who) ?? []).filter((t) => t > now - 60e3);
  if (recent.length >= PER_MINUTE) return true;
  seen.set(who, [...recent, now]);
  return false;
}
