'use client';

import { useSyncExternalStore } from 'react';
import { buzz } from './buzz';
import {
  RULES, TABLET_SIZES, afterCheck, areaAlert, checkProduct, checkSoFar, checkVolume, doseStep, leastWater, newWater, stripLevel, volumeLitres,
  type Kind, type Product, type Refusal, type StripLevel, type Tank,
} from './dose';
import { DEMOS, blankProduct, readLabel, toProduct, type Demo, type Reading } from './reader';
import { stopVoice } from './voice';
import { WORDS, fill, type Lang } from './words';

export type Tab = 'home' | 'area' | 'guide';
export type Step =
  | 'boot' | 'welcome' | Tab | 'name' | 'tank'
  | 'water' | 'product' | 'reading' | 'label' | 'level' | 'dose' | 'wait' | 'test'
  | 'done' | 'nothing' | 'clean' | 'high' | 'refuse';
export const TABS: Tab[] = ['home', 'area', 'guide'];
export const isTab = (step: Step): step is Tab => (TABS as Step[]).includes(step);
export type Method = 'smell' | 'strip';
export type Ask = 'kind' | 'flags' | 'strength' | 'mg';
export interface PastDose { at: number; litres: number; amount: number; unit: 'ml' | 'tablet' }

/** A treatment that has started. It stays with its tank until a check closes it. */
export interface Course { product: Product; share: number; dosesGiven: number; endAt: number }
export interface HomeTank { id: string; name: string; tank: Tank; past: PastDose[]; course: Course | null }
export const TANK_NAMES = ['roof', 'under', 'kitchen'] as const;
export const MAX_TANKS = 8;

export interface State {
  lang: Lang;
  step: Step;
  way: 1 | -1 | 0; // direction the next screen slides in from
  tanks: HomeTank[];
  tankId: string | null; // the tank on show
  draft: { id: string | null; name: string; tank: Tank } | null; // a tank being added or changed
  share: number; // how much of the tank is new water, 0 to 1
  product: Product;
  last: Product | null; // what was added last time
  asks: Ask[]; // questions about the product, one per screen
  at: number;
  photo: string | null;
  shots: number; // demo photos taken so far
  reading: Reading | null;
  demo: boolean; // the photo was a demo photo
  saved: boolean; // the reading was stored earlier, not made by AI now
  retyped: number | null;
  method: Method;
  strip: number | null; // free chlorine in mg/L, picked by the person
  reason: Refusal | null;
  message: string;
  toast: { text: string; id: number } | null;
  myReports: number[];
  loadedAt: number;
}

const blankTank: Tank = { mode: 'gallons', shape: 'round', gallons: '', litres: '', length: '', width: '', across: '', depth: '' };
const noProduct = () => ({ product: blankProduct(), photo: null, reading: null, demo: false, saved: false, retyped: null, asks: ['kind'] as Ask[], at: 0 });
const initial: State = {
  ...noProduct(), lang: 'en', step: 'boot', way: 0, tanks: [], tankId: null, draft: null, share: 1, last: null, shots: 0,
  method: 'smell', strip: null, reason: null, message: '', toast: null, myReports: [], loadedAt: 0,
};

let state = initial;
const listeners = new Set<() => void>();
const KEY = 'tankful';
const HOUR = 3600e3;

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  const { lang, myReports, method, tanks, tankId, last } = state;
  // Treatments are kept with their tank, so a dose already given survives a closed phone and is never added twice
  try { localStorage.setItem(KEY, JSON.stringify({ lang, myReports, method, tanks, tankId, last })); } catch { /* private mode */ }
  listeners.forEach((f) => f());
}

/** Keeps only what still makes sense from a saved tank. */
function mend(raw: Partial<HomeTank>, now: number): HomeTank[] {
  if (!raw?.tank || !checkVolume(volumeLitres(raw.tank)).ok) return [];
  const c = raw.course;
  const fresh = c && c.dosesGiven > 0 && c.share > 0 && c.share <= 1 && c.endAt > now - 6 * HOUR && checkProduct(c.product).ok;
  return [{
    id: String(raw.id || crypto.randomUUID?.() || now), name: String(raw.name ?? '').slice(0, 24), tank: { ...blankTank, ...raw.tank },
    past: (Array.isArray(raw.past) ? raw.past : []).filter((d) => d?.at > 0 && d.litres > 0 && d.amount > 0), course: fresh ? c : null,
  }];
}

function restore() {
  const now = Date.now();
  const back: Partial<State> = { loadedAt: now, step: 'welcome' };
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (kept.lang === 'en' || kept.lang === 'ur') Object.assign(back, { lang: kept.lang, step: 'home' });
    if (kept.method === 'smell' || kept.method === 'strip') back.method = kept.method;
    if (Array.isArray(kept.myReports)) back.myReports = kept.myReports.filter(Number.isFinite);
    if (kept.last && checkProduct(kept.last).ok) back.last = kept.last;
    // The first version of the app kept one tank without a name
    const old = kept.tank ? [{ tank: kept.tank, past: kept.past, course: kept.now ? { share: kept.share ?? 1, ...kept.now } : null }] : [];
    back.tanks = (Array.isArray(kept.tanks) ? kept.tanks : old).flatMap((t: Partial<HomeTank>) => mend(t, now)).slice(0, MAX_TANKS);
    back.tankId = (back.tanks!.find((t) => t.id === kept.tankId) ?? back.tanks![0])?.id ?? null;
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
export const tankOf = (s: State) => s.tanks.find((t) => t.id === s.tankId) ?? null;
export const courseOf = (s: State) => tankOf(s)?.course ?? null;
export const sizeOf = (s: State) => { const t = tankOf(s); return t && volumeLitres(t.tank); };
export const litresOf = (s: State) => newWater(sizeOf(s), s.share);
export const doseOf = (s: State) => doseStep(litresOf(s), s.product);
export const treating = (s: State) => s.tanks.some((t) => t.course);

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
const change = (patch: Partial<HomeTank>) => state.tanks.map((t) => (t.id === state.tankId ? { ...t, ...patch } : t));

const BACK: Partial<Record<Step, Step>> = {
  area: 'home', guide: 'home', name: 'home', tank: 'name', water: 'home', product: 'water', reading: 'product', refuse: 'product',
  dose: 'level', wait: 'home', test: 'home', nothing: 'home', done: 'home', clean: 'home', high: 'home',
};
export const canGoBack = (s: State) => s.step === 'label' || s.step === 'level' || s.step in BACK;

/** Opens the check that follows a dose, or the timer if it is still running. */
function resume(course: Course) {
  show(Date.now() < course.endAt ? 'wait' : 'test', { product: course.product, share: course.share, strip: null });
}

/** Goes to the next question. A reason to refuse shows at the answer that caused it, never later. */
function answered(product: Product, asks = state.asks) {
  set({ product, asks });
  const soFar = checkSoFar(product);
  if (!soFar.ok) return refuse(soFar.reason);
  const size = sizeOf(state);
  if (product.kind === 'tablet' && size && size < leastWater(product.tabletMg)) return refuse('tankSmall');
  if (state.at < asks.length - 1) return show('label', { at: state.at + 1 });
  const whole = checkProduct(product);
  if (!whole.ok) return refuse(whole.reason);
  show('level', { share: 1 });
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

/** The questions left. Deal-breakers come before the strength. */
const REST: Ask[] = ['flags', 'strength'];

let turn = 0; // only the newest photo may answer

export const act = {
  choose: (lang: Lang) => show('home', { lang }),
  lang: (lang: Lang = state.lang === 'en' ? 'ur' : 'en') => { stopVoice(); set({ lang, message: '', toast: null, way: 0 }); },
  tab: (tab: Tab) => { if (state.step !== tab) { buzz(); show(tab, {}, 0); } },
  back(): Step {
    const { step, at, asks } = state;
    if (step === 'label') show(at > 0 ? 'label' : 'product', { at: Math.max(0, at - 1) }, -1);
    else if (step === 'level') show('label', { at: asks.length - 1 }, -1);
    else if (step === 'dose' && courseOf(state)) show('test', { strip: null }, -1);
    else if (step in BACK) show(BACK[step]!, {}, -1);
    return state.step;
  },
  home: () => show('home', {}, -1),

  /* Tanks */
  pick: (tankId: string) => { if (tankId !== state.tankId) { buzz(); set({ tankId }); } },
  addTank: () => show('name', { draft: { id: null, name: '', tank: blankTank } }),
  editTank() {
    const t = tankOf(state);
    if (t && !t.course) show('name', { draft: { id: t.id, name: t.name, tank: t.tank } });
  },
  naming: (name: string) => set({ draft: { ...state.draft!, name: name.slice(0, 24) } }),
  named(name: string) { buzz(); show('tank', { draft: { ...state.draft!, name: name.trim() } }); },
  tank: (patch: Partial<Tank>) => set({ draft: { ...state.draft!, tank: { ...state.draft!.tank, ...patch } }, message: '' }),
  tankDone() {
    const { id, name, tank } = state.draft!;
    const check = checkVolume(volumeLitres(tank));
    if (!check.ok) return complain(words()[check.reason]);
    const made: HomeTank = { id: crypto.randomUUID?.() ?? String(Date.now()), name, tank, past: [], course: null };
    const tanks = id ? state.tanks.map((t) => (t.id === id ? { ...t, name, tank } : t)) : [...state.tanks, made];
    show('home', { tanks, tankId: id ?? made.id }, -1);
    toast(words().saved);
  },
  dropTank() {
    const tanks = state.tanks.filter((t) => t.id !== state.draft?.id);
    show('home', { tanks, tankId: tanks[0]?.id ?? null }, -1);
    toast(words().erased);
  },

  /** New water came. The water is checked first, because it may need nothing at all. */
  begin() {
    const t = tankOf(state);
    if (!t) return act.addTank();
    if (t.course) return resume(t.course);
    show('water', { strip: null });
  },

  /* What to add */
  /** The demo photo counts as taken the moment the button is pressed. */
  snap() {
    const demo = DEMOS[state.shots % DEMOS.length];
    buzz([10, 40, 10]);
    set({ shots: state.shots + 1 });
    return act.photo(null, demo);
  },
  async photo(file: Blob | null, demo: Demo | null) {
    if (!demo && !navigator.onLine) return act.byHand(words().readOffline);
    const mine = ++turn;
    const photo = demo ? demo.src : URL.createObjectURL(file!);
    show('reading', { ...noProduct(), photo, demo: Boolean(demo) });
    const stale = () => mine !== turn || state.step !== 'reading';
    try {
      const image = file ?? (await (await fetch(photo)).blob());
      const [{ reading, saved }] = await Promise.all([readLabel(image, demo), new Promise((done) => setTimeout(done, 1500))]);
      if (stale()) return;
      if (reading.kind === 'unclear' && !reading.product_name) return show('product', { message: words().readFailed }, -1);
      const product = toProduct(reading, Boolean(demo));
      set({ reading, saved, product });
      buzz();
      const soFar = checkSoFar(product);
      if (!soFar.ok) return refuse(soFar.reason);
      show('label', { asks: product.kind ? REST : ['kind'], at: 0 });
    } catch {
      if (!stale()) show('product', { message: words().readFailed }, -1);
    }
  },
  byHand: (message = '') => show('label', { ...noProduct(), message }),
  /** Only the age can have changed since last time, so only that is asked. */
  sameAgain: () => state.last && show('label', { ...noProduct(), product: { ...state.last, old: null }, asks: ['flags'] }),
  wrongRead: () => show('label', { product: blankProduct(), asks: ['kind'], at: 0 }, -1),
  anotherProduct: () => show('product', noProduct(), -1),

  product: (patch: Partial<Product>) => set({ product: { ...state.product, ...patch }, message: '' }),
  kind(kind: Kind) {
    buzz();
    // Answers about a different kind of product no longer count
    answered(kind === state.product.kind ? state.product : { ...blankProduct(), kind }, ['kind', ...REST]);
  },
  flag(patch: Partial<Product>) { buzz(); answered({ ...state.product, ...patch }); },
  /** "None of these" answers only what was on the screen. */
  noFlags() {
    buzz();
    const p = state.product;
    answered({ ...p, old: 'no', ...(p.kind === 'bleach' ? { scented: 'no' } : { forWater: 'yes' }) });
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

  /* How much water */
  share(value: number) {
    const share = Math.min(1, Math.max(0.05, Math.round(value * 20) / 20));
    if (share === state.share) return;
    buzz(4);
    set({ share, message: '' });
  },
  levelDone: () => { if (doseOf(state).ok) show('dose'); },

  /* Checking the water */
  method: (method: Method) => { buzz(); stopVoice(); set({ method, message: '' }); },
  strip: (strip: number) => { if (strip !== state.strip) { buzz(6); set({ strip, message: '' }); } },
  /** Smell gives a rough level. A strip gives a number. Both follow the same rule. */
  checked(level: StripLevel, strip: number | null = null) {
    const course = courseOf(state);
    const next = afterCheck(level, course?.dosesGiven ?? 0);
    buzz(next === 'done' || next === 'nothing' ? [12, 60, 24] : 10);
    if (next === 'dose' && !course) return show('product', { ...noProduct(), strip });
    // A finished treatment is closed. Too much chlorine keeps it open until a later test is good.
    show(next, { strip, ...(next === 'done' || next === 'clean' ? { tanks: change({ course: null }) } : {}) });
  },
  stripDone() {
    if (state.strip === null) return complain(words().stripNone);
    act.checked(stripLevel(state.strip), state.strip);
  },
  testAgain: () => show(courseOf(state) ? 'test' : 'water', { method: 'strip', strip: null }, -1),

  dosed() {
    const d = doseOf(state), t = tankOf(state);
    if (!d.ok || !t) return;
    buzz(20);
    const now = Date.now(), { product, share } = state;
    const course = { product, share, dosesGiven: (t.course?.dosesGiven ?? 0) + 1, endAt: now + RULES.waitMinutes * 60e3 };
    const past = [{ at: now, litres: Math.round(litresOf(state)!), amount: d.amount, unit: d.unit }, ...t.past].slice(0, 30);
    show('wait', { tanks: change({ course, past }), strip: null, last: product });
  },
  waited: () => { if (state.step === 'wait') show('test', { strip: null }); },

  report() { set({ myReports: [...state.myReports, Date.now()] }); buzz([12, 60, 24]); toast(words().reported); },
  erase() {
    if (treating(state)) return;
    set({ tanks: [], tankId: null, last: null, share: 1 });
    toast(words().erased);
  },
  hush: () => set({ toast: null }),
};
