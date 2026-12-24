// Urdu voice: Gemini when online, then the phone's own Urdu voice, then text only.
import { spoken, type Speech } from './words.ts';

let audio: HTMLAudioElement | null = null;
const made = new Map<string, string>(); // sentences already fetched, so a repeat plays at once

export function stopVoice() {
  audio?.pause();
  audio = null;
  window.speechSynthesis?.cancel();
}

async function gemini(what: Speech) {
  if (!navigator.onLine) throw new Error('offline');
  const id = JSON.stringify(what);
  let url = made.get(id);
  if (!url) {
    const res = await fetch('/api/speak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: id, signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(`voice ${res.status}`);
    url = URL.createObjectURL(await res.blob());
    made.set(id, url);
  }
  const player = new Audio(url);
  audio = player;
  await player.play();
  await new Promise((done) => { player.onended = done; player.onpause = done; });
}

async function deviceVoice() {
  const synth = window.speechSynthesis;
  if (!synth) return null;
  if (!synth.getVoices().length) {
    await new Promise((done) => { synth.addEventListener('voiceschanged', done, { once: true }); setTimeout(done, 700); });
  }
  return synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('ur')) ?? null;
}

async function phone(what: Speech) {
  const voice = await deviceVoice();
  const text = spoken(what);
  if (!voice || !text) throw new Error('no Urdu voice');
  await new Promise<void>((done, fail) => {
    const line = new SpeechSynthesisUtterance(text);
    line.voice = voice;
    line.lang = voice.lang;
    line.rate = 0.92;
    line.onend = () => done();
    line.onerror = (e) => (e.error === 'canceled' || e.error === 'interrupted' ? done() : fail(new Error(e.error)));
    window.speechSynthesis.speak(line);
  });
}

/** Resolves true when something was heard, false when only text is possible. */
export async function speak(what: Speech): Promise<boolean> {
  stopVoice();
  for (const way of [gemini, phone]) {
    try { await way(what); return true; } catch { /* try the next one */ }
  }
  return false;
}
