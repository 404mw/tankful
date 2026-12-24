'use client';

import { useSyncExternalStore } from 'react';
import { buzz } from './buzz';
import {
  RULES, TABLET_SIZES, afterCheck, areaAlert, checkProduct, checkSoFar, checkVolume, doseStep, newWater, stripLevel, volumeLitres,
  type Kind, type Product, type Refusal, type StripLevel, type Tank,
} from './dose';
import { SAMPLES, blankProduct, readLabel, toProduct, type Reading, type SampleKey } from './reader';
import { stopVoice } from './voice';
import { WORDS, fill, type Lang } from './words';

export type Tab = 'home' | 'area' | 'guide';
export type Step =
  | 'boot' | 'welcome' | Tab
  | 'tank' | 'level' | 'product' | 'reading' | 'label' | 'water' | 'dose' | 'wait' | 'test'
  | 'done' | 'nothing' | 'clean' | 'high' | 'refuse';
export const TABS: Tab[] = ['home', 'area', 'guide'];
export const isTab = (step: Step): step is Tab => (TABS as Step[]).includes(step);
export type Method = 'smell' | 'strip';
export type Ask = 'kind' | 'strength' | 'mg' | 'scented' | 'forWater' | 'old';
export interface PastDose { at: number; litres: number; amount: number; unit: 'ml' | 'tablet' }

export interface State {
  lang: Lang;
  step: Step;
  way: 1 | -1 | 0; // direction the next screen slides in from
  tank: Tank; // size of the whole tank
  hasTank: boolean;
  editing: boolean;
  share: number; // how much of the tank is new water, 0 to 1
  product: Product;
  last: Product | null; // what was added last time
  asks: Ask[]; // questions about the product, one per screen
  at: number;
  photo: string | null;
  reading: Reading | null;
  saved: boolean; // the reading came from a stored sample, not from AI
  retyped: number | null;
  method: Method;
  strip: number | null; // free chlorine in mg/L, picked by the person
  dosesGiven: number; // above 0 while a treatment is under way
  reason: Refusal | null;
  endAt: number;
  message: string;
  toast: { text: string; id: number } | null;
  past: PastDose[];
  myReports: number[];
  loadedAt: number;
}

const blankTank: Tank = { mode: 'gallons', shape: 'round', gallons: '', litres: '', length: '', width: '', across: '', depth: '' };
const noProduct = () => ({ product: blankProduct(), photo: null, reading: null, saved: false, retyped: null, asks: ['kind'] as Ask[], at: 0 });
const over = { dosesGiven: 0, endAt: 0 };
const initial: State = {
  ...noProduct(), ...over, lang: 'en', step: 'boot', way: 0, tank: blankTank, hasTank: false, editing: false, share: 1, last: null,
  method: 'smell', strip: null, reason: null, message: '', toast: null, past: [], myReports: [], loadedAt: 0,
};

let state = initial;
const listeners = new Set<() => void>();
const KEY = 'tankful';
const HOUR = 3600e3;

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  const { lang, myReports, method, tank, hasTank, share, last, past, product, dosesGiven, endAt } = state;
  try {
    localStorage.setItem(KEY, JSON.stringify({
      lang, myReports, method, past, last, share, tank: hasTank ? tank : null,
      // A dose already given must survive a closed phone, or someone could add it twice
      now: dosesGiven ? { product, dosesGiven, endAt } : null,
    }));
  } catch { /* private mode */ }
  listeners.forEach((f) => f());
}

function restore() {
  const now = Date.now();
  const back: Partial<State> = { loadedAt: now, step: 'welcome' };
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (kept.lang === 'en' || kept.lang === 'ur') Object.assign(back, { lang: kept.lang, step: 'home' });
    if (kept.method === 'smell' || kept.method === 'strip') back.method = kept.method;
    if (Array.isArray(kept.myReports)) back.myReports = kept.myReports.filter(Number.isFinite);
    if (Array.isArray(kept.past)) back.past = kept.past.filter((d: PastDose) => d?.at > 0 && d.litres > 0 && d.amount > 0);
    if (kept.last && checkProduct(kept.last).ok) back.last = kept.last;
    if (kept.tank && checkVolume(volumeLitres(kept.tank)).ok) {
      Object.assign(back, { tank: { ...blankTank, ...kept.tank }, hasTank: true });
      if (kept.share > 0 && kept.share <= 1) back.share = kept.share;
      const course = kept.now;
      if (course?.dosesGiven > 0 && course.endAt > now - 6 * HOUR && checkProduct(course.product).ok) Object.assign(back, course);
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
export const sizeOf = (s: State) => volumeLitres(s.tank);
export const litresOf = (s: State) => newWater(sizeOf(s), s.share);
export const doseOf = (s: State) => doseStep(litresOf(s), s.product);
/** Chlorine is in the tank and still needs its check. */
export const underWay = (s: State) => s.dosesGiven > 0;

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
function show(step: Step, patch: Partial<State> = {}, way: State['way'] = 1) {
  stopVoice();
  set({ message: '', way, ...patch, step });
}
const refuse = (reason: Refusal) => { buzz([40, 60, 40]); show('refuse', { reason }); };
const complain = (message: string) => { buzz([20, 40, 20]); set({ message }); };
const words = () => WORDS[state.lang];
const toast = (text: string) => set({ toast: { text, id: Date.now() } });

const BACK: Partial<Record<Step, Step>> = {
  area: 'home', guide: 'home', tank: 'home', level: 'home', product: 'level', reading: 'product', refuse: 'product',
  water: 'label', dose: 'water', wait: 'home', test: 'home', nothing: 'home', done: 'home', clean: 'home', high: 'home',
};
export const canGoBack = (s: State) => s.step === 'label' || s.step in BACK;

/** Opens the check that follows a dose, or the timer if it is still running. */
const resume = () => show(Date.now() < state.endAt ? 'wait' : 'test', { strip: null });

/** Goes to the next question, or on to the water check after the last one. */
function answered(product: Product, asks = state.asks) {
  const soFar = checkSoFar(product);
  set({ product, asks });
  if (!soFar.ok) return refuse(soFar.reason);
  if (state.at < asks.length - 1) return show('label', { at: state.at + 1 });
  const result = doseStep(litresOf(state), product);
  if (!result.ok) return refuse(result.reason as Refusal);
  show('water', { strip: null });
}

/** The number the person types must match the label, not only the AI. */
function agrees(typed: number, isBleach: boolean): boolean {
  const r = state.reading, w = words();
  const seen = !r ? null : isBleach ? r.strength_percent : r.available_chlorine_mg ?? TABLET_SIZES[String(r.tablet_grams)] ?? null;
  if (!seen || seen === typed || state.retyped === typed) return true;
  const nice = (n: number) => n.toLocaleString('en-US');
  set({ retyped: typed, product: { ...state.product, pct: '', tabletSize: null, tabletMg: '' } });
  complain(fill(isBleach ? w.mismatch : w.mismatchTablet, { ai: nice(seen), typed: nice(typed) }));
  return false;
}

const asksFor = (kind: Kind | null, p: Product, first: Ask[] = []): Ask[] => [
  ...first, 'strength',
  ...(kind === 'bleach' && p.scented === null ? ['scented' as Ask] : []),
  ...(kind === 'tablet' && p.forWater === null ? ['forWater' as Ask] : []),
  'old',
];

let turn = 0; // only the newest photo may answer

export const act = {
  choose: (lang: Lang) => show('home', { lang }),
  lang: (lang: Lang = state.lang === 'en' ? 'ur' : 'en') => { stopVoice(); set({ lang, message: '', toast: null }); },
  tab: (tab: Tab) => { if (state.step !== tab) { buzz(); show(tab, {}, 0); } },
  back(): Step {
    if (state.step === 'label' && state.at > 0) show('label', { at: state.at - 1 }, -1);
    else if (state.step === 'label') show('product', {}, -1);
    else if (state.step === 'dose' && state.dosesGiven) show('test', { strip: null }, -1);
    else if (state.step in BACK) show(BACK[state.step]!, { editing: false }, -1);
    return state.step;
  },
  home: () => show('home', {}, -1),

  /** New water came: use the saved tank, or ask for it the first time. */
  begin() {
    if (underWay(state)) return resume();
    show(state.hasTank ? 'level' : 'tank', { editing: false, strip: null });
  },
  editTank: () => { if (!underWay(state)) show('tank', { editing: true }); },
  tank: (patch: Partial<Tank>) => set({ tank: { ...state.tank, ...patch }, message: '' }),
  tankDone() {
    const check = checkVolume(sizeOf(state));
    if (!check.ok) return complain(words()[check.reason]);
    if (!state.editing) return show('level', { hasTank: true, share: 1 });
    show('home', { hasTank: true, editing: false }, -1);
    toast(words().saved);
  },
  share(value: number) {
    const share = Math.min(1, Math.max(0.05, Math.round(value * 20) / 20));
    if (share === state.share) return;
    buzz(4);
    set({ share, message: '' });
  },
  levelDone() {
    const check = checkVolume(litresOf(state));
    if (!check.ok) return complain(words()[check.reason]);
    show('product', noProduct());
  },

  async photo(blob: Blob | null, sample: SampleKey | null) {
    const mine = ++turn;
    const photo = sample ? SAMPLES[sample].src : URL.createObjectURL(blob!);
    show('reading', { ...noProduct(), photo });
    if (!sample && !navigator.onLine) return act.byHand(words().readOffline);
    const stale = () => mine !== turn || state.step !== 'reading';
    try {
      const image = blob ?? (await (await fetch(photo)).blob());
      const { reading, saved } = await readLabel(image, sample);
      if (stale()) return;
      if (reading.kind === 'unclear' && !reading.product_name) return show('product', { message: words().readFailed }, -1);
      const product = toProduct(reading);
      set({ reading, saved, product });
      buzz();
      // Clear reasons to refuse need no more questions
      const soFar = checkSoFar(product);
      if (!soFar.ok) return refuse(soFar.reason);
      show('label', { asks: product.kind ? asksFor(product.kind, product) : ['kind'], at: 0 });
    } catch {
      if (!stale()) show('product', { message: words().readFailed }, -1);
    }
  },
  byHand: (message = '') => show('label', { ...noProduct(), message }),
  /** Only the age can have changed since last time, so only that is asked. */
  sameAgain: () => state.last && show('label', { ...noProduct(), product: { ...state.last, old: null }, asks: ['old'] }),
  wrongRead: () => show('label', { product: blankProduct(), asks: ['kind'], at: 0 }, -1),
  anotherProduct: () => show('product', noProduct(), -1),

  product: (patch: Partial<Product>) => set({ product: { ...state.product, ...patch }, message: '' }),
  answer(patch: Partial<Product>) {
    buzz();
    const product = { ...state.product, ...patch };
    if (patch.kind) {
      // Answers about a different kind of product no longer count
      const clean = patch.kind === state.product.kind ? product : { ...blankProduct(), kind: patch.kind };
      return answered(clean, asksFor(patch.kind, blankProduct(), ['kind']));
    }
    answered(product);
  },
  noStrength: () => refuse('noStrength'),
  strengthDone() {
    const typed = Number(state.product.pct);
    if (!typed) return complain(words().answerAll);
    if (agrees(typed, true)) answered(state.product);
  },
  tabletSize(size: string) {
    buzz();
    const asks: Ask[] = state.asks.filter((a) => a !== 'mg');
    if (size === 'other') {
      asks.splice(state.at + 1, 0, 'mg');
      return answered({ ...state.product, tabletSize: size, tabletMg: '' }, asks);
    }
    if (agrees(TABLET_SIZES[size], false)) answered({ ...state.product, tabletSize: size, tabletMg: TABLET_SIZES[size] }, asks);
  },
  mgDone() {
    const typed = Number(state.product.tabletMg);
    if (!typed) return complain(words().answerAll);
    if (agrees(typed, false)) answered(state.product);
    else show('label', { at: state.at - 1, message: state.message }, -1);
  },

  method: (method: Method) => { buzz(); stopVoice(); set({ method, message: '' }); },
  strip: (strip: number) => { if (strip !== state.strip) { buzz(6); set({ strip, message: '' }); } },
  /** Smell gives a rough level. A strip gives a number. Both follow the same rule. */
  checked(level: StripLevel, strip: number | null = null) {
    const next = afterCheck(level, state.dosesGiven);
    buzz(next === 'done' || next === 'nothing' ? [12, 60, 24] : 10);
    // A finished treatment is closed. Too much chlorine keeps it open until a later test is good.
    show(next, { strip, ...(['done', 'nothing', 'clean'].includes(next) ? over : {}) });
  },
  stripDone() {
    if (state.strip === null) return complain(words().stripNone);
    act.checked(stripLevel(state.strip), state.strip);
  },
  testAgain: () => show(state.dosesGiven ? 'test' : 'water', { method: 'strip', strip: null }, -1),

  dosed() {
    const d = doseOf(state);
    if (!d.ok) return;
    buzz(20);
    const now = Date.now();
    const past = [{ at: now, litres: Math.round(litresOf(state)!), amount: d.amount, unit: d.unit }, ...state.past].slice(0, 30);
    show('wait', { dosesGiven: state.dosesGiven + 1, endAt: now + RULES.waitMinutes * 60e3, strip: null, past, last: state.product });
  },
  waited: () => { if (state.step === 'wait') show('test', { strip: null }); },

  report() { set({ myReports: [...state.myReports, Date.now()] }); buzz([12, 60, 24]); toast(words().reported); },
  erase() {
    if (underWay(state)) return;
    set({ tank: blankTank, hasTank: false, share: 1, past: [], last: null });
    toast(words().erased);
  },
  hush: () => set({ toast: null }),
};
