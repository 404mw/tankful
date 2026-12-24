'use client';

import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from 'react';
import { RULES, checkVolume } from '@/lib/dose';
import { SAMPLES } from '@/lib/reader';
import { STRIP_COLORS } from '@/lib/strip-colors';
import { TABS, act, areasOf, canGoBack, doseOf, isTab, sizeOf, underWay, useApp, type State, type Step } from '@/lib/store';
import { WORDS, fill } from '@/lib/words';
import type { View } from './scene/World';
import { SCREENS } from './screens';
import Stage from './Stage';
import { Icon, Sheet, type IconName } from './ui';

const CANVAS = 0.6; // the canvas never changes size, so moving the sheet costs nothing
const MOOD: Partial<Record<Step, string>> = { refuse: 'stop', clean: 'warn', high: 'warn', done: 'glad', nothing: 'glad' };
const SKY: Record<string, string> = { stop: '#ff9c8a', warn: '#ffc04d', glad: '#4fc0ff' };
const PHASES: Step[][] = [['tank', 'level'], ['product', 'reading', 'label', 'refuse'], ['water', 'nothing', 'high'], ['dose'], ['wait', 'test', 'done', 'clean']];
const TAB_ICON: Record<(typeof TABS)[number], IconName> = { home: 'tank', area: 'homes', guide: 'guide' };

const SHORT = '(max-height: 720px)';
const watchShort = (f: () => void) => { const m = matchMedia(SHORT); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
const useShort = () => useSyncExternalStore(watchShort, () => matchMedia(SHORT).matches, () => false);

function viewOf(s: State, space: number): View {
  const size = sizeOf(s), { tank, product: p, step } = s;
  // Bigger tanks look fuller while the size is being typed. After that, the level is the real share.
  let level = 0.1;
  if (checkVolume(size).ok) level = 0.28 + 0.62 * (Math.log(size! / RULES.minLitres) / Math.log(RULES.maxLitres / RULES.minLitres));
  else if (size) level = size < RULES.minLitres ? 0.14 : 0.97;
  if (step === 'home' || step === 'welcome' || step === 'boot') level = 0.72;
  if (['level', 'dose', 'wait', 'done', 'nothing', 'high'].includes(step)) level = 0.03 + s.share * 0.92;
  if (step === 'clean') level = 0.12;
  const n = (v: string | number) => Number(v) || 0;
  const measured = tank.mode === 'measure', round = !measured || tank.shape === 'round';
  const real = measured && n(tank.depth) && (round ? n(tank.across) : n(tank.length) && n(tank.width))
    ? (round ? [n(tank.across), n(tank.depth) * 1.2, n(tank.across)] : [n(tank.length), n(tank.depth) * 1.2, n(tank.width)]) as [number, number, number] : null;
  if (real && step === 'tank') level = 0.8;
  const d = doseOf(s);
  const isTablet = p.kind === 'tablet';
  const scented = p.kind === 'other' || p.scented === 'yes';
  const grams = p.tabletSize === 'other' ? (p.tabletMg ? `${p.tabletMg} mg` : '?') : p.tabletSize ? `${p.tabletSize} g` : '?';
  return {
    step, size: real, level, shape: round ? 'round' : 'box',
    look: isTablet ? 'tablet' : scented ? 'scented' : 'bleach',
    // The model never shows the number AI read while the person is still typing theirs
    big: isTablet ? grams : p.pct ? `${p.pct}%` : step === 'refuse' && s.reading?.strength_percent ? `${s.reading.strength_percent}%` : '?%',
    choosing: step === 'product' || step === 'reading' || (step === 'label' && !p.kind),
    dose: d.ok ? d : null,
    endAt: s.endAt,
    working: underWay(s) && (step === 'wait' || step === 'home'),
    strip: s.method === 'strip' || step === 'guide',
    shade: STRIP_COLORS.get(step === 'guide' ? 1 : s.strip ?? 0)!,
    homes: Math.min(5, areasOf(s)[0].homes),
    treated: step === 'test' || step === 'done' || step === 'guide',
    frame: (Math.min(space, CANVAS) + 0.012) / CANVAS,
  };
}

export default function App() {
  const s = useApp(), t = WORDS[s.lang], short = useShort();
  const { space: [tall, small], body, foot, fit } = SCREENS[s.step](s);
  const space = short ? small : tall;
  const scroll = useRef<HTMLDivElement>(null);
  const mood = MOOD[s.step], tab = isTab(s.step), away = !['boot', 'welcome', 'home'].includes(s.step);
  const phase = PHASES.findIndex((group) => group.includes(s.step));
  const screen = s.step === 'label' ? `label-${s.asks[s.at]}` : s.step;

  useEffect(() => {
    document.documentElement.lang = s.lang;
    document.documentElement.dir = s.lang === 'ur' ? 'rtl' : 'ltr';
  }, [s.lang]);
  // The phone's status bar takes the colour of the sky
  useEffect(() => { document.querySelector('meta[name=theme-color]')?.setAttribute('content', SKY[mood ?? ''] ?? '#7fd2ff'); }, [mood]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    scroll.current?.focus({ preventScroll: true });
  }, [screen]);

  // The phone's own back button moves one step back instead of leaving the app
  useEffect(() => {
    if (!away) return;
    window.history.pushState({ tankful: true }, '');
    const onBack = () => { if (act.back() !== 'home') window.history.pushState({ tankful: true }, ''); };
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, [away]);

  const toastId = s.toast?.id;
  useEffect(() => {
    if (!toastId) return;
    const id = setTimeout(act.hush, 2600);
    return () => clearTimeout(id);
  }, [toastId]);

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
    <div className="app" data-mood={mood} data-step={s.step} data-way={s.way} style={{ '--space': space, '--canvas': CANVAS } as CSSProperties}>
      <Stage view={viewOf(s, space)} share={s.step === 'level' ? s.share : null} onShare={act.share}>
        {s.step === 'level' && <p className="tag">{t.levelHint}</p>}
      </Stage>
      <div className="splash" aria-hidden="true"><b>Tankful</b></div>

      {s.step !== 'boot' && s.step !== 'welcome' && (
        <header>
          {tab ? <strong className="brand">{t.app}</strong> : (
            <>
              {canGoBack(s) && <button type="button" className="round" onClick={act.back} aria-label={t.back}><Icon name="back" /></button>}
              <div className="phases" role="img" aria-label={fill(t.steps, { n: phase + 1, total: PHASES.length })}>{PHASES.map((_, i) => <i key={i} className={i < phase ? 'past' : i === phase ? 'now' : ''} />)}</div>
            </>
          )}
          <button type="button" className="round lang" onClick={() => act.lang()} aria-label={t.switchTo} lang={s.lang === 'en' ? 'ur' : 'en'}>{t.langName}</button>
        </header>
      )}

      <Sheet label={t.more} screen={screen} grip={!fit && s.step !== 'boot' && s.step !== 'welcome'}>
        <div key={screen} className={`scroll ${fit ? 'fit' : ''}`} ref={scroll} tabIndex={-1}>{body}</div>
        {foot && <div className="foot">{foot}</div>}
        {tab && <div className="tab-space" />}
      </Sheet>

      <nav className={`tabbar ${tab ? '' : 'away'}`} aria-label={t.tabs} inert={!tab}>
        {TABS.map((name) => (
          <button key={name} type="button" aria-current={s.step === name ? 'page' : undefined} onClick={() => act.tab(name)}>
            <span><Icon name={TAB_ICON[name]} />{name === 'area' && areasOf(s)[0].alert && <em />}</span>{{ home: t.tabHome, area: t.openArea, guide: t.tabGuide }[name]}
          </button>
        ))}
      </nav>
      <div className="toast" role="status">{s.toast && <p key={s.toast.id}><Icon name="check" />{s.toast.text}</p>}</div>
    </div>
  );
}
