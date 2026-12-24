'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { RULES, checkVolume } from '@/lib/dose';
import { SAMPLES } from '@/lib/reader';
import { STRIP_COLORS } from '@/lib/strip-colors';
import { act, areasOf, canGoBack, doseOf, litresOf, useApp, type State, type Step } from '@/lib/store';
import { WORDS, fill } from '@/lib/words';
import { SCREENS } from './screens';
import Stage from './Stage';
import type { View } from './scene/World';
import { Icon } from './ui';

// Share of the screen the 3D scene gets. The sheet takes the rest.
const SPACE: Record<Step, number> = {
  home: 0.53, tank: 0.37, product: 0.35, reading: 0.4, label: 0.27, water: 0.285, dose: 0.36, wait: 0.5, test: 0.285,
  done: 0.38, nothing: 0.4, clean: 0.36, high: 0.36, refuse: 0.36, area: 0.32,
};
const CANVAS = 0.6; // the canvas never changes size, so moving the sheet costs nothing
const MOOD: Partial<Record<Step, string>> = { refuse: 'stop', clean: 'warn', high: 'warn', done: 'glad', nothing: 'glad' };
const STEPS: Step[][] = [['tank'], ['product', 'reading', 'label', 'refuse'], ['water', 'nothing', 'high'], ['dose'], ['wait', 'test', 'done', 'clean']];

// The smell check has few words, so the glass gets more room
const spaceOf = (s: State) => (['water', 'test'].includes(s.step) && s.method === 'smell' ? 0.48 : SPACE[s.step]);

function viewOf(s: State): View {
  const litres = litresOf(s), { tank, product: p, step } = s;
  let level = 0.1;
  if (checkVolume(litres).ok) level = 0.28 + 0.62 * (Math.log(litres! / RULES.minLitres) / Math.log(RULES.maxLitres / RULES.minLitres));
  else if (litres) level = litres < RULES.minLitres ? 0.14 : 0.97;
  if (step === 'home') level = 0.72;
  if (step === 'clean') level = 0.12;
  const n = (v: string | number) => Number(v) || 0;
  const measured = tank.mode === 'measure', round = !measured || tank.shape === 'round';
  const size = measured && n(tank.depth) && (round ? n(tank.across) : n(tank.length) && n(tank.width))
    ? (round ? [n(tank.across), n(tank.depth) * 1.2, n(tank.across)] : [n(tank.length), n(tank.depth) * 1.2, n(tank.width)]) as [number, number, number] : null;
  // Real depth sets the proportions, so show a measured tank mostly full
  if (size && litres && step !== 'clean' && step !== 'home') level = 0.8;
  const d = doseOf(s);
  const isTablet = p.kind === 'tablet';
  const scented = p.kind === 'other' || p.scented === 'yes';
  const grams = p.tabletSize === 'other' ? (p.tabletMg ? `${p.tabletMg} mg` : '?') : p.tabletSize ? `${p.tabletSize} g` : '?';
  return {
    step, size, level, shape: round ? 'round' : 'box',
    look: isTablet ? 'tablet' : scented ? 'scented' : 'bleach',
    // The model never shows the number AI read while the person is still typing theirs
    big: isTablet ? grams : p.pct ? `${p.pct}%` : step === 'refuse' && s.reading?.strength_percent ? `${s.reading.strength_percent}%` : '?%',
    dose: d.ok ? d : null,
    endAt: s.endAt,
    strip: s.method === 'strip',
    shade: STRIP_COLORS.get(s.strip ?? 0)!,
    homes: Math.min(5, areasOf(s)[0].homes),
    treated: step === 'test' || step === 'done',
    frame: (spaceOf(s) + 0.012) / CANVAS,
  };
}

export default function App() {
  const s = useApp(), t = WORDS[s.lang];
  const view = viewOf(s), space = spaceOf(s);
  const { body, foot } = SCREENS[s.step](s);
  const sheet = useRef<HTMLDivElement>(null);
  const at = STEPS.findIndex((group) => group.includes(s.step));
  const litres = litresOf(s);
  const back = canGoBack(s), away = s.step !== 'home';

  useEffect(() => {
    document.documentElement.lang = s.lang;
    document.documentElement.dir = s.lang === 'ur' ? 'rtl' : 'ltr';
  }, [s.lang]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    sheet.current?.scrollTo(0, 0);
    sheet.current?.focus({ preventScroll: true });
  }, [s.step]);

  // The phone's own back button moves one step back instead of leaving the app
  useEffect(() => {
    if (!away) return;
    window.history.pushState({ tankful: true }, '');
    const onBack = () => { if (act.back() !== 'home') window.history.pushState({ tankful: true }, ''); };
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, [away]);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !navigator.serviceWorker) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
    // Hand over what this first visit already loaded, so the next one works offline
    const id = setTimeout(async () => {
      const urdu = getComputedStyle(document.documentElement).getPropertyValue('--font-urdu');
      await Promise.allSettled([400, 700].map((weight) => document.fonts.load(`${weight} 16px ${urdu}`, 'اردو')));
      const files = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin) && !u.includes('/api/'));
      const samples = Object.values(SAMPLES).map((x) => x.src);
      (await navigator.serviceWorker.ready).active?.postMessage({ files: ['/', ...samples, ...new Set(files)] });
    }, 4000);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="app" data-mood={MOOD[s.step]} data-step={s.step} style={{ '--space': space, '--canvas': CANVAS } as CSSProperties}>
      <Stage view={view}>
        {['tank', 'dose'].includes(s.step) && litres !== null && <p className="tag"><b>{Math.round(Math.min(litres, 9999999)).toLocaleString('en-US')}</b> {t.litresTab}</p>}
      </Stage>
      <header>
        {back ? <button type="button" className="round" onClick={act.back} aria-label={t.back}><Icon name="back" /></button> : null}
        <strong className="brand">{t.app}</strong>
        {s.step !== 'area' && s.step !== 'home' && <button type="button" className={`round ${areasOf(s)[0].alert ? 'alert' : ''}`} onClick={act.area} aria-label={t.openArea}><Icon name="homes" /></button>}
        <button type="button" className="round lang" onClick={act.lang} aria-label={t.switchTo} lang={s.lang === 'en' ? 'ur' : 'en'}>{t.langName}</button>
      </header>
      <main className="sheet">
        {at >= 0 && <div className="steps" role="img" aria-label={fill(t.steps, { n: at + 1, total: STEPS.length })}>{STEPS.map((_, i) => <i key={i} className={i <= at ? 'on' : ''} />)}</div>}
        <div className="scroll" ref={sheet} tabIndex={-1} key={s.step}>{body}</div>
        {foot && <div className="foot">{foot}</div>}
      </main>
    </div>
  );
}
