'use client';

import { useSyncExternalStore } from 'react';
import {
  RULES, TABLET_SIZES, afterCheck, areaAlert, checkVolume, doseStep, stripLevel, volumeLitres,
  type Kind, type Product, type Refusal, type StripLevel, type Tank,
} from './dose';
import { blankProduct, SAMPLES, readLabel, toProduct, type Reading, type SampleKey } from './reader';
import { stopVoice } from './voice';
import { WORDS, fill, type Lang } from './words';

export type Step =
  | 'home' | 'tank' | 'product' | 'reading' | 'label' | 'water' | 'dose' | 'wait' | 'test'
  | 'done' | 'nothing' | 'clean' | 'high' | 'refuse' | 'area';
export type Method = 'smell' | 'strip';

export interface State {
  lang: Lang;
  step: Step;
  before: Step; // screen to return to from the area list
  tank: Tank;
  product: Product;
  photo: string | null;
  reading: Reading | null;
  saved: boolean; // the reading came from a stored sample, not from AI
  retyped: number | null;
  method: Method;
  strip: number | null; // free chlorine in mg/L, picked by the person
  dosesGiven: number;
  reason: Refusal | null;
  endAt: number;
  message: string;
  myReports: number[];
  loadedAt: number;
}

const fresh = () => ({
  step: 'home' as Step,
  tank: { mode: 'gallons', shape: 'round', gallons: '', litres: '', length: '', width: '', across: '', depth: '' } as Tank,
  product: blankProduct(),
  photo: null, reading: null, saved: false, retyped: null,
  strip: null, dosesGiven: 0, reason: null, endAt: 0, message: '',
});
const initial: State = { ...fresh(), lang: 'en', before: 'home', method: 'smell', myReports: [], loadedAt: 0 };

let state = initial;
const listeners = new Set<() => void>();
const KEY = 'tankful';
const HOUR = 3600e3;

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  const { lang, myReports, method, tank, product, dosesGiven, endAt } = state;
  // A dose already given must survive a closed phone, or someone could add it twice
  const at = state.step === 'area' ? state.before : state.step;
  const wait = dosesGiven && ['wait', 'test', 'dose'].includes(at) ? { tank, product, dosesGiven, endAt } : null;
  try { localStorage.setItem(KEY, JSON.stringify({ lang, myReports, method, wait })); } catch { /* private mode */ }
  listeners.forEach((f) => f());
}

function restore() {
  const now = Date.now();
  const back: Partial<State> = { loadedAt: now };
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (kept.lang === 'en' || kept.lang === 'ur') back.lang = kept.lang;
    if (kept.method === 'smell' || kept.method === 'strip') back.method = kept.method;
    if (Array.isArray(kept.myReports)) back.myReports = kept.myReports.filter(Number.isFinite);
    if (kept.wait?.dosesGiven > 0 && kept.wait.endAt > now - 6 * HOUR && doseStep(volumeLitres(kept.wait.tank), kept.wait.product).ok) {
      const { tank, product, dosesGiven, endAt } = kept.wait;
      Object.assign(back, { tank, product, dosesGiven, endAt, step: 'wait' });
    }
  } catch { /* start fresh */ }
  state = { ...state, ...back };
}

const subscribe = (f: () => void) => {
  if (!state.loadedAt) restore();
  listeners.add(f);
  return () => { listeners.delete(f); };
};
export const useApp = () => useSyncExternalStore(subscribe, () => state, () => initial);

/* Facts worked out from the state */
export const litresOf = (s: State) => volumeLitres(s.tank);
export const doseOf = (s: State) => doseStep(litresOf(s), s.product);

// Sample reports for the demo. The rule that turns them into an alert is real (dose.ts).
const AREAS = [
  { en: 'Naya Nazimabad', ur: 'نیا ناظم آباد', yours: true, hoursAgo: [1, 2, 5, 9] },
  { en: 'Gulshan-e-Iqbal, Block 4', ur: 'گلشنِ اقبال، بلاک 4', yours: false, hoursAgo: [1, 1, 2, 3, 4, 6] },
  { en: 'North Karachi, Sector 11', ur: 'نارتھ کراچی، سیکٹر 11', yours: false, hoursAgo: [3, 20, 40] },
];
export const areasOf = (s: State) => {
  const now = Math.max(s.loadedAt, ...s.myReports);
  return AREAS.map((a) => ({ ...a, ...areaAlert([...a.hoursAgo.map((h) => now - h * HOUR), ...(a.yours ? s.myReports.slice(-1) : [])], now) }));
};
export const reportedToday = (s: State) => s.myReports.some((t) => t > s.loadedAt - 24 * HOUR);

/* Moves */
function show(step: Step, patch: Partial<State> = {}) {
  stopVoice();
  set({ message: '', ...patch, step });
}
const refuse = (reason: Refusal) => show('refuse', { reason });
const words = () => WORDS[state.lang];

const BACK: Partial<Record<Step, Step>> = {
  tank: 'home', product: 'tank', reading: 'product', label: 'product', water: 'label', dose: 'water', refuse: 'product', nothing: 'water', high: 'water',
};
export function canGoBack(s: State) {
  if (s.step === 'area') return true;
  return s.step in BACK && !(s.dosesGiven && ['dose', 'high'].includes(s.step));
}

let turn = 0; // only the newest photo may answer

export const act = {
  start: () => show('tank'),
  again: () => show('tank', fresh()),
  back(): Step {
    if (canGoBack(state)) show(state.step === 'area' ? state.before : BACK[state.step]!);
    return state.step;
  },
  lang: () => { stopVoice(); set({ lang: state.lang === 'en' ? 'ur' : 'en', message: '' }); },

  tank: (patch: Partial<Tank>) => set({ tank: { ...state.tank, ...patch }, message: '' }),
  tankDone() {
    const check = checkVolume(litresOf(state));
    if (!check.ok) return set({ message: words()[check.reason] });
    show('product', { dosesGiven: 0, strip: null });
  },

  async photo(blob: Blob | null, sample: SampleKey | null) {
    const mine = ++turn;
    const photo = sample ? SAMPLES[sample].src : URL.createObjectURL(blob!);
    show('reading', { photo, reading: null, saved: false, retyped: null });
    if (!sample && !navigator.onLine) return act.byHand(words().readOffline);
    const stale = () => mine !== turn || state.step !== 'reading';
    try {
      const image = blob ?? (await (await fetch(photo)).blob());
      const { reading, saved } = await readLabel(image, sample);
      if (stale()) return;
      if (reading.kind === 'unclear' && !reading.product_name) return show('product', { reading: null, message: words().readFailed });
      const product = toProduct(reading);
      set({ reading, saved, product });
      // Clear reasons to refuse need no more questions
      if (product.scented === 'yes') return refuse('scented');
      if (product.kind === 'other') return refuse('notChlorine');
      if (product.forWater === 'no') return refuse('purpose');
      show('label');
    } catch {
      if (!stale()) show('product', { message: words().readFailed });
    }
  },
  byHand: (message = '') => show('label', { product: blankProduct(), reading: null, photo: null, saved: false, retyped: null, message }),
  kind: (kind: Kind) => set({ product: { ...state.product, kind }, message: '' }),
  product: (patch: Partial<Product>) => set({ product: { ...state.product, ...patch }, message: '' }),
  noStrength: () => refuse('noStrength'),
  anotherProduct: () => show('product', { product: blankProduct(), reading: null, photo: null }),
  wrongRead() {
    const p = state.product;
    show('label', { product: { ...p, scented: null, forWater: null, kind: p.kind === 'other' ? null : p.kind } });
  },

  /** The person's number must match the label, not only the AI. */
  productDone() {
    const w = words(), r = state.reading;
    const p = { ...state.product };
    if (p.kind === 'other') return refuse('notChlorine');
    if (!p.kind) return set({ message: w.answerAll });
    const isBleach = p.kind === 'bleach';
    if (!isBleach && p.tabletSize !== 'other') p.tabletMg = TABLET_SIZES[p.tabletSize ?? ''] ?? '';
    const typed = Number(isBleach ? p.pct : p.tabletMg);
    if (!typed || !p.old || !(isBleach ? p.scented : p.forWater)) return set({ message: w.answerAll });
    const seen = !r ? null : isBleach ? r.strength_percent : r.available_chlorine_mg ?? TABLET_SIZES[String(r.tablet_grams)] ?? null;
    if (seen && seen !== typed && state.retyped !== typed) {
      const message = isBleach
        ? fill(w.mismatch, { ai: seen, typed })
        : fill(w.mismatchTablet, { ai: seen.toLocaleString('en-US'), typed: typed.toLocaleString('en-US') });
      return set({ retyped: typed, message, product: isBleach ? { ...p, pct: '' } : { ...p, tabletSize: null, tabletMg: '' } });
    }
    const result = doseStep(litresOf(state), p);
    if (!result.ok) return refuse(result.reason as Refusal);
    show('water', { product: p, dosesGiven: 0, strip: null });
  },

  method: (method: Method) => { stopVoice(); set({ method, message: '' }); },
  strip: (strip: number) => set({ strip, message: '' }),
  /** Smell gives a rough level. A strip gives a number. Both follow the same rule. */
  checked(level: StripLevel) { show(afterCheck(level, state.dosesGiven), { strip: null }); },
  stripDone() {
    if (state.strip === null) return set({ message: words().stripNone });
    show(afterCheck(stripLevel(state.strip), state.dosesGiven));
  },
  testAgain: () => show(state.dosesGiven ? 'test' : 'water', { method: 'strip', strip: null }),

  dosed: () => show('wait', { dosesGiven: state.dosesGiven + 1, endAt: Date.now() + RULES.waitMinutes * 60e3, strip: null }),
  waited: () => { if (state.step === 'wait') show('test', { strip: null }); },

  area() {
    if (state.step === 'area') return;
    show('area', { before: ['reading', 'done'].includes(state.step) ? 'home' : state.step });
  },
  report: () => set({ myReports: [...state.myReports, Date.now()] }),
};
