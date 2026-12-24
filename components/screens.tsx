'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { buzz } from '@/lib/buzz';
import { RULES, STRIP_STOPS, TABLET_SIZES, leastWater, stripLevel, type Dose } from '@/lib/dose';
import { install, useInstall } from '@/lib/install';
import { REAL_CAMERA } from '@/lib/reader';
import { STRIP_COLORS } from '@/lib/strip-colors';
import {
  MAX_TANKS, TANK_NAMES, act, areasOf, courseOf, doseOf, litresOf, reportedToday, sizeOf, tankOf, treating,
  type Course, type State, type Step,
} from '@/lib/store';
import { WORDS, amountWords, fill, tankName, type Lang, type Speech } from '@/lib/words';
import { Answers, Button, Icon, NumberPad, Row, Tabs, TextButton, type IconName, type Slot } from './ui';

const nice = (n: number) => Math.round(n).toLocaleString('en-US');
const halves = (n: number) => { const h = Math.max(1, Math.round(n * 2)); return `${h > 1 ? Math.floor(h / 2) : ''}${h % 2 ? '½' : ''}`; };
/** Keeps a number and its unit in order inside Urdu text. */
const ltr = (text: string) => `\u2066${text}\u2069`;
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export interface Screen {
  space: [tall: number, short: number]; // share of the screen for the 3D scene, on tall and short phones
  body: ReactNode;
  foot?: ReactNode;
  say?: Speech; // what "Listen in Urdu" reads out
  fit?: boolean; // fills the sheet exactly instead of scrolling
}
type Make = (s: State) => Screen;
const w = (s: State) => WORDS[s.lang];

/* Pieces */
function useNow(every: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(id);
  }, [every]);
  return now;
}

function When({ at, lang, text }: { at: number; lang: Lang; text?: string }) {
  const minutes = Math.max(1, Math.round((useNow(30000) - at) / 60000));
  const say = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  const when = minutes < 60 ? say.format(-minutes, 'minute') : minutes < 1440 ? say.format(-Math.round(minutes / 60), 'hour') : say.format(-Math.round(minutes / 1440), 'day');
  return <>{text ? fill(text, { when }) : when}</>;
}

const Bad = ({ s }: { s: State }) => <p className="bad" role="alert" key={s.message}>{s.message}</p>;

/** What AI saw on the label, so the person can catch a wrong reading. */
function Seen({ s, fix = true }: { s: State; fix?: boolean }) {
  const t = w(s), r = s.reading;
  if (!r || !s.photo) return null;
  const kind = { chlorine_bleach: t.bleach, water_tablet: t.tablet, other_tablet: t.tablet, other_cleaner: t.cleaner, unclear: t.other }[r.kind];
  const facts = [r.product_name, kind, r.scented === false && r.added_cleaner === false && t.noScent, r.for_drinking_water && t.forDrinking].filter(Boolean);
  return (
    <div className="seen">
      {/* eslint-disable-next-line @next/next/no-img-element -- a photo taken on this phone */}
      <img src={s.photo} alt="" />
      <p><small>{t.aiFacts}{s.demo && ` · ${t.demoPhoto}`}</small>{facts.join(' · ')}{s.saved && <small>{t.aiStored}</small>}</p>
      {fix && <button type="button" onClick={act.wrongRead}>{t.notRight}</button>}
    </div>
  );
}

const SAFETY: IconName[] = ['nomix', 'child', 'clock'];
const Safety = ({ s }: { s: State }) => <ul className="facts">{w(s).before.map((x, i) => <li key={x}><Icon name={SAFETY[i]} />{x}</li>)}</ul>;
const Still = ({ s }: { s: State }) => <><h2>{w(s).stillTitle}</h2><ul className="facts">{w(s).still.map((x) => <li key={x}><Icon name="shield" />{x}</li>)}</ul></>;

/** Acts as if the photo was just taken. With REAL_CAMERA on, it opens the phone's camera instead. */
function PhotoButton({ s }: { s: State }) {
  const input = useRef<HTMLInputElement>(null);
  if (!REAL_CAMERA) return <Button icon="camera" onClick={act.snap}>{w(s).camera}</Button>;
  return (
    <>
      <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) act.photo(file, null);
      }} />
      <Button icon="camera" onClick={() => input.current?.click()}>{w(s).camera}</Button>
    </>
  );
}

function Clock({ endAt }: { endAt: number }) {
  const left = Math.max(0, Math.ceil((endAt - useNow(500)) / 1000));
  useEffect(() => {
    if (left) return;
    buzz([200, 100, 200]);
    act.waited();
  }, [left]);
  return (
    <>
      <p className="huge clock" role="timer">{clock(left)}</p>
      <div className="bar" aria-hidden="true"><i style={{ inlineSize: `${100 - (left / (RULES.waitMinutes * 60)) * 100}%` }} /></div>
    </>
  );
}

/** One chip for each tank, with a mark on those that are being treated. */
function Tanks({ s }: { s: State }) {
  const t = w(s), now = useNow(1000), on = useRef<HTMLButtonElement>(null);
  // Bring the chosen tank into view, sideways only
  useEffect(() => {
    const chip = on.current, row = chip?.parentElement;
    if (row) row.scrollLeft = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
  }, [s.tankId, s.tanks.length]);
  return (
    <div className="tanks" role="group" aria-label={t.myTanks}>
      {s.tanks.map((k) => (
        <button key={k.id} ref={k.id === s.tankId ? on : null} type="button" aria-pressed={k.id === s.tankId} onClick={() => act.pick(k.id)}>
          <span dir="auto">{tankName(s.lang, k.name)}</span>
          {k.course && <em className={k.course.endAt > now ? '' : 'due'}><i>{k.course.endAt > now ? t.working : t.timeUp}</i></em>}
        </button>
      ))}
      {s.tanks.length < MAX_TANKS && <button type="button" className="add" onClick={act.addTank} aria-label={t.addTank}><Icon name="plus" /><span>{t.newTank}</span></button>}
    </div>
  );
}

/** The treatment under way, on the home screen. */
function UnderWay({ s, course }: { s: State; course: Course }) {
  const t = w(s), left = Math.max(0, Math.ceil((course.endAt - useNow(500)) / 1000));
  return (
    <button type="button" className={`live ${left ? '' : 'due'}`} onClick={act.begin}>
      <span>{left ? t.working : t.timeUp}{left > 0 && <b role="timer">{clock(left)}</b>}</span><Icon name="next" />
    </button>
  );
}

function StripScale({ s }: { s: State }) {
  const t = w(s);
  const last = STRIP_STOPS[STRIP_STOPS.length - 1];
  // Slide a finger along the shades, or tap one
  const slide = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.buttons) return;
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.floor(((e.clientX - box.left) / box.width) * STRIP_STOPS.length);
    act.strip(STRIP_STOPS[Math.max(0, Math.min(STRIP_STOPS.length - 1, i))]);
  };
  return (
    <>
      <fieldset className="scale">
        <legend>{t.stripPick}</legend>
        <div onPointerDown={slide} onPointerMove={slide}>{STRIP_STOPS.map((n) => (
          <label key={n}>
            <input type="radio" name="strip" value={n} checked={s.strip === n} onChange={() => act.strip(n)} aria-label={n === last ? fill(t.stripMore, { n }) : String(n)} />
            <i style={{ background: STRIP_COLORS.get(n) }} /><b>{n}{n === last ? '+' : ''}</b>
          </label>
        ))}</div>
      </fieldset>
      <p className="fine">{t.stripGuide} {t.stripBetween}</p>
      <ol className="moves">{t.stripSteps.map((x) => <li key={x}>{x}</li>)}</ol>
    </>
  );
}

/** What the picked number means. It sits by the button, so it is always in view. */
function Verdict({ s }: { s: State }) {
  const t = w(s), level = s.strip === null ? null : stripLevel(s.strip);
  return <p className={`verdict ${level ?? ''}`} aria-live="polite">{level && { low: t.stripLow, enough: t.stripEnough, high: t.stripHigh }[level]}</p>;
}

/** The same check before and after dosing: by smell, or with a test strip. */
function check(s: State, after: boolean): Screen {
  const t = w(s), strip = s.method === 'strip';
  return {
    say: strip ? { key: 'strip' } : after ? { key: 'smell' } : undefined,
    space: strip ? [0.24, 0.15] : after ? [0.46, 0.38] : [0.52, 0.42],
    body: (
      <>
        <h1>{after ? t.testTitle : t.waterTitle}</h1>
        <Tabs name="method" label={t.waterTitle} value={s.method} onPick={act.method} options={[['smell', t.bySmell], ['strip', t.byStrip]]} />
        {strip ? <StripScale s={s} /> : <p className="lead">{after ? t.testAsk : t.smellAsk} {after ? t.testIntro : t.smellIntro}</p>}
        <Bad s={s} />
      </>
    ),
    foot: strip ? <><Verdict s={s} /><Button onClick={act.stripDone}>{t.stripUse}</Button></> : (
      <div className="pair">
        <Button onClick={() => act.checked(after ? 'enough' : 'low')}>{after ? t.testYes : t.smellFaint}</Button>
        <Button kind="second" onClick={() => act.checked(after ? 'low' : 'enough')}>{after ? t.testNo : t.smellStrong}</Button>
      </div>
    ),
  };
}

/** A big number with its unit beside it, such as 90 mL or 2 tablets. */
function Amount({ text }: { text: string }) {
  const [number, ...unit] = text.split(' ');
  return <p className="huge">{number} <span>{unit.join(' ')}</span></p>;
}

const stripRead = (s: State) => s.strip !== null && fill(w(s).stripRead, { n: s.strip });

/** Screens that end a treatment share one layout. */
function ending(s: State, title: string, lead: string, say: Speech, soft: ReactNode, foot: ReactNode): Screen {
  return { say, space: [0.33, 0.25], body: <><h1>{title}</h1><p className="lead">{lead}</p>{soft && <p className="soft">{soft}</p>}<Still s={s} /></>, foot };
}

function GuideBody({ s }: { s: State }) {
  const t = w(s), can = useInstall(), [sure, setSure] = useState(false);
  const Part = ({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) => (
    <details name="guide"><summary><i className="badge"><Icon name={icon} /></i><span>{title}</span></summary><div>{children}</div></details>
  );
  return (
    <>
      <h1>{t.guideTitle}</h1>
      <div className="parts">
        {Part({ icon: 'shield', title: t.never, children: <><Safety s={s} /><ul className="facts">{t.still.map((x) => <li key={x}><Icon name="shield" />{x}</li>)}</ul></> })}
        {Part({ icon: 'drop', title: t.guideWhat, children: <><p>{t.instead}</p><p className="soft">{t.homeWhy}</p></> })}
        {Part({ icon: 'strip', title: t.guideStrip, children: <><ol className="moves">{t.stripSteps.map((x) => <li key={x}>{x}</li>)}</ol><p>{t.stripBetween}</p><p className="soft">{t.stripGuide}</p></> })}
        {Part({ icon: 'guide', title: t.guideRules, children: <p>{t.sources}</p> })}
      </div>
      <h2>{t.settings}</h2>
      <Tabs name="lang" label={t.language} value={s.lang} onPick={act.lang} options={[['en', 'English'], ['ur', 'اردو']]} />
      <div className="rows">
        {can === 'prompt' && <Row icon="phone" title={t.install} onClick={install} />}
        {can === 'ios' && <Row icon="phone" title={t.install} note={t.installIos} />}
        {s.tanks.length > 0 && !treating(s) && <Row icon="bin" tone="danger" title={sure ? t.eraseSure : t.erase} onClick={() => { if (sure) act.erase(); setSure(!sure); }} />}
      </div>
    </>
  );
}

function DeleteTank({ s }: { s: State }) {
  const [sure, setSure] = useState(false);
  return <TextButton icon="bin" onClick={() => { if (sure) act.dropTank(); else setSure(true); }}>{sure ? w(s).eraseSure : w(s).deleteTank}</TextButton>;
}

export const SCREENS: Record<Step, Make> = {
  boot: () => ({ space: [1, 1], body: null }),

  welcome: () => ({
    space: [0.6, 0.55],
    body: <h1 className="both"><span>{WORDS.en.welcome}</span><span lang="ur" dir="rtl">{WORDS.ur.welcome}</span></h1>,
    foot: <><Button onClick={() => act.choose('en')}>English</Button><button type="button" className="btn main" lang="ur" onClick={() => act.choose('ur')}><span>اردو</span></button></>,
  }),

  home(s) {
    const t = w(s), mine = areasOf(s)[0], tank = tankOf(s), size = sizeOf(s);
    const area = <Row icon="homes" tone={mine.alert ? 'alert' : ''} title={mine.alert ? t.areaAlert : fill(t.areaCard, { n: Math.min(5, mine.homes) })} note={t.areaSample} onClick={() => act.tab('area')} />;
    if (!tank || !size) {
      return {
        space: [0.47, 0.37],
        body: <><h1 className="hello">{t.homeTitle}</h1><p className="lead">{t.noTank}</p>{area}</>,
        foot: <Button onClick={act.addTank}>{t.addTank}</Button>,
      };
    }
    return {
      space: [0.41, 0.35],
      body: (
        <>
          <Tanks s={s} />
          <div className="top">
            <h1>{nice(size)} {t.litresTab.toLowerCase()}</h1>
            {!tank.course && <button type="button" className="edit" onClick={act.editTank}><Icon name="pen" /><span>{t.edit}</span></button>}
          </div>
          {tank.course && <UnderWay s={s} course={tank.course} />}
          {area}
          <h2>{t.pastDoses}</h2>
          {tank.past.length ? (
            <ul className="past">{tank.past.map((d) => (
              <li key={d.at}><i className="badge"><Icon name={d.unit === 'ml' ? 'drop' : 'pill'} /></i><span>{fill(t.pastDose, { amount: amountWords(s.lang, d), litres: nice(d.litres) })}<small><When at={d.at} lang={s.lang} /></small></span></li>
            ))}</ul>
          ) : <p className="soft">{t.neverDosed}</p>}
        </>
      ),
      foot: tank.course ? null : <Button icon="drop" onClick={act.begin}>{t.newCame}</Button>,
    };
  },

  area(s) {
    const t = w(s), areas = areasOf(s);
    return {
      say: areas[0].alert ? { key: 'area' } : undefined,
      space: [0.34, 0.3],
      body: (
        <>
          <h1>{t.areaTitle}</h1>
          <p className="soft">{t.areaIntro}</p>
          <ul className="areas">{areas.map((a) => (
            <li key={a.en} className={a.alert ? 'alert' : ''}>
              <b>{a[s.lang]}{a.yours && <small>{t.areaYours}</small>}</b>
              <span className="homes" role="img" aria-label={fill(t.areaHomes, { n: Math.min(5, a.homes) })}>{[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < a.homes ? 'on' : ''} />)}</span>
              <span className={a.alert ? 'bad' : 'soft'}>{a.alert ? t.areaAlert : fill(t.areaNeed, { n: a.needed })}</span>
            </li>
          ))}</ul>
          <p className="fine">{t.areaSample}</p>
        </>
      ),
      foot: reportedToday(s) ? null : <Button onClick={act.report}>{t.report}</Button>,
    };
  },

  guide: (s) => ({ space: [0.26, 0.2], body: <GuideBody s={s} /> }),

  name(s) {
    const t = w(s), d = s.draft!, ready = (TANK_NAMES as readonly string[]).includes(d.name);
    const typed = ready ? '' : d.name;
    // Each ready name is offered once
    const free = TANK_NAMES.filter((n) => !s.tanks.some((k) => k.name === n && k.id !== d.id));
    return {
      space: d.id ? [0.36, 0.24] : [0.42, 0.3],
      body: (
        <>
          <h1>{t.whichTank}</h1>
          <form onSubmit={(e) => { e.preventDefault(); if (typed.trim()) act.named(typed); }}>
            <label className="name"><span>{t.typeName}</span><input dir="auto" value={typed} maxLength={24} autoComplete="off" enterKeyHint="next" onChange={(e) => act.naming(e.target.value)} /></label>
          </form>
        </>
      ),
      foot: (
        <>
          {typed.trim() ? <Button onClick={() => act.named(typed)}>{t.next}</Button> : <Answers onPick={act.named} options={free.map((n) => ({ value: n as string, text: t.tankNames[n], icon: 'tank' as const, on: d.name === n }))} />}
          {d.id && <DeleteTank s={s} />}
        </>
      ),
    };
  },

  tank(s) {
    const t = w(s), k = s.draft!.tank;
    const slot = (id: 'gallons' | 'litres' | 'length' | 'width' | 'across' | 'depth', label: string): Slot => ({ id, label, value: k[id], onType: (v) => act.tank({ [id]: v }) });
    const slots = k.mode === 'gallons' ? [slot('gallons', t.gallonsTab)] : k.mode === 'litres' ? [slot('litres', t.litresTab)]
      : [...(k.shape === 'round' ? [slot('across', t.across)] : [slot('length', t.length), slot('width', t.width)]), slot('depth', t.fullDepth)];
    return {
      fit: true,
      space: k.mode === 'measure' ? [0.25, 0.15] : [0.32, 0.25],
      body: (
        <>
          <h1>{t.sizeTitle}</h1>
          <Tabs name="mode" label={t.sizeTitle} value={k.mode} onPick={(mode) => { buzz(); act.tank({ mode }); }} options={[['gallons', t.gallonsTab], ['litres', t.litresTab], ['measure', t.measureTab]]} />
          {k.mode === 'measure' && <Tabs name="shape" label={t.measureTab} value={k.shape} onPick={(shape) => { buzz(); act.tank({ shape }); }} options={[['round', t.round], ['box', t.box]]} />}
          {s.message ? <Bad s={s} /> : k.mode === 'measure' && <p className="hint">{t.depthHint}</p>}
          <NumberPad key={k.mode + k.shape} slots={slots} onDone={act.tankDone} back={t.back} />
        </>
      ),
      foot: <Button onClick={act.tankDone}>{t.save}</Button>,
    };
  },

  level(s) {
    const t = w(s), litres = litresOf(s)!, d = doseOf(s);
    // Said here while the water is being set, so nobody finds out at the end
    const problem = d.ok ? '' : d.reason === 'tankSmall' ? fill(t.needWater, { litres: nice(leastWater(s.product.tabletMg)) })
      : d.reason === 'volumeSmall' || d.reason === 'volumeLarge' || d.reason === 'volumeMissing' ? t[d.reason] : t.why[d.reason];
    return {
      space: [0.48, 0.36],
      body: (
        <>
          <h1>{t.levelTitle}</h1>
          <p className="huge mid">{nice(litres)} <span>{t.litresTab.toLowerCase()}</span></p>
          <input className="slide" type="range" min={0.05} max={1} step={0.05} value={s.share} onChange={(e) => act.share(Number(e.target.value))} aria-label={t.levelTitle} aria-valuetext={`${nice(litres)} ${t.litresTab}`} style={{ '--v': `${((s.share - 0.05) / 0.95) * 100}%` } as React.CSSProperties} />
          <div className="chips">{([[0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, t.full]] as const).map(([v, text]) => <button key={v} type="button" aria-pressed={s.share === v} onClick={() => act.share(v)}>{text}</button>)}</div>
          <p className={problem ? 'bad' : 'soft'} role="status">{problem || t.newWater}</p>
        </>
      ),
      foot: d.ok || d.reason === 'volumeSmall' ? <Button onClick={act.levelDone} off={!d.ok}>{t.toDose}</Button> : <Button kind="second" onClick={act.anotherProduct}>{t.useElse}</Button>,
    };
  },

  product(s) {
    const t = w(s), p = s.last;
    return {
      space: p ? [0.46, 0.35] : [0.46, 0.38],
      body: (
        <>
          <h1>{t.productTitle}</h1>
          <Bad s={s} />
          {!p && <p>{t.productIntro}</p>}
          <ul className="facts"><li><Icon name="drop" />{t.bleach}: {t.worksBleach}</li><li><Icon name="pill" />{t.tablet}: {t.worksTablet}</li></ul>
        </>
      ),
      foot: (
        <>
          {p && <Row icon="again" title={t.sameAgain} note={p.kind === 'bleach' ? `${t.bleach} · ${ltr(`${p.pct}%`)}` : `${t.tablet} · ${ltr(p.tabletSize === 'other' ? `${nice(Number(p.tabletMg))} mg` : `${p.tabletSize} g`)}`} onClick={act.sameAgain} />}
          <PhotoButton s={s} /><Button kind="second" icon="pen" onClick={() => act.byHand()}>{t.byHand}</Button>
        </>
      ),
    };
  },

  reading: (s) => ({
    space: [0.3, 0.2],
    body: (
      <div className="reading" role="status">
        {/* eslint-disable-next-line @next/next/no-img-element -- a photo, not a page image */}
        <div className="scan">{s.photo && <img src={s.photo} alt="" />}<i /><b /></div>
        <h1>{w(s).reading}</h1>
      </div>
    ),
  }),

  label(s) {
    const t = w(s), p = s.product, ask = s.asks[s.at];
    const pad = (title: string, slot: Slot, onDone: () => void): Screen => ({
      fit: true,
      space: s.reading ? [0.24, 0.15] : [0.32, 0.23],
      body: <><h1>{title}</h1>{s.message ? <Bad s={s} /> : <Seen s={s} />}<NumberPad slots={[slot]} onDone={onDone} back={t.back} /></>,
      foot: <><TextButton onClick={act.noStrength}>{t.pctNone}</TextButton><Button onClick={onDone}>{t.next}</Button></>,
    });
    const card = s.reading ? [0.14, 0.21] : [0, 0]; // room for what AI read
    switch (ask) {
      case 'kind': return {
        space: [0.53, 0.42],
        body: <><h1>{t.kind}</h1><Bad s={s} /></>,
        foot: <Answers onPick={act.kind} options={[{ value: 'bleach', text: t.bleach, note: t.worksBleach, icon: 'drop' }, { value: 'tablet', text: t.tablet, note: t.worksTablet, icon: 'pill' }, { value: 'other', text: t.other, icon: 'nomix' }]} />,
      };
      // Everything that would rule the product out, on one screen, before any typing
      case 'flags': {
        const onlyAge = p.kind === 'bleach' ? p.scented === 'no' : p.forWater === 'yes';
        const flags = {
          mixed: { scented: 'yes' }, purpose: { forWater: 'no' }, old: { old: 'yes' }, unsure: { old: 'unsure' },
        } as const;
        type Flag = keyof typeof flags;
        const first: { value: Flag; text: string; note?: string }[] = onlyAge ? [] : p.kind === 'bleach' ? [{ value: 'mixed', text: t.flagScented, note: t.flagScentedNote }] : [{ value: 'purpose', text: t.flagPurpose, note: t.flagPurposeNote }];
        return {
          space: [0.5 - card[0], 0.4 - card[1]],
          body: <><h1>{onlyAge ? t.old : t.flagsTitle}</h1><Seen s={s} /></>,
          foot: (
            <>
              <Answers onPick={(f: Flag) => act.flag(flags[f])} options={[...first, onlyAge ? { value: 'old', text: t.yes } : { value: 'old', text: t.flagOld, note: t.flagOldNote }, { value: 'unsure', text: onlyAge ? t.unsure : t.flagUnsure }]} />
              <Button onClick={act.noFlags}>{onlyAge ? t.no : t.noneOf}</Button>
            </>
          ),
        };
      }
      case 'strength': return p.kind === 'tablet' ? {
        space: [0.5 - card[0], 0.4 - card[1]],
        body: <><h1>{t.sizeOfTablet}</h1>{s.message ? <Bad s={s} /> : <Seen s={s} />}</>,
        foot: (
          <>
            <Answers onPick={act.tabletSize} options={[...Object.entries(TABLET_SIZES).sort((a, b) => b[1] - a[1]).map(([g, mg]) => ({ value: g, text: ltr(`${g} g`), note: fill(t.needs, { litres: nice(leastWater(mg)) }) })), { value: 'other', text: t.sizeOther }]} />
            <TextButton onClick={act.noStrength}>{t.pctNone}</TextButton>
          </>
        ),
      } : pad(t.strengthTitle, { id: 'pct', label: t.pct, unit: '%', value: p.pct, onType: (pct) => act.product({ pct }) }, act.strengthDone);
      default: return pad(t.mgTitle, { id: 'tabletMg', label: t.tabletMg, unit: 'mg', value: p.tabletMg, onType: (tabletMg) => act.product({ tabletMg }) }, act.mgDone);
    }
  },

  refuse(s) {
    const t = w(s);
    return {
      say: s.reason ? { key: 'refuse', reason: s.reason } : undefined,
      space: [0.38, 0.28],
      body: <><h1>{t.noTitle}</h1><p className="lead">{s.reason && t.why[s.reason]}</p><Seen s={s} /><h2>{t.insteadTitle}</h2><p>{t.instead}</p></>,
      foot: <Button onClick={act.anotherProduct}>{t.another}</Button>,
    };
  },

  water: (s) => check(s, false),
  test: (s) => check(s, true),

  dose(s) {
    const t = w(s), d = doseOf(s) as Dose, again = Boolean(courseOf(s)), litres = nice(litresOf(s)!);
    const measure = d.unit !== 'ml' ? '' : d.amount <= 150 ? fill(t.spoons, { n: halves(d.amount / 15) }) : t.jug;
    return {
      say: { key: 'dose', amount: d.amount, unit: d.unit, litres: Math.round(litresOf(s)!), last: again },
      space: [0.38, 0.28],
      body: (
        <>
          <h1>{again ? t.doseAgainTitle : t.doseTitle}</h1>
          <Amount text={amountWords(s.lang, d)} />
          <p className="lead">{fill(t.doseInto, { litres })}{measure && <small>{measure}</small>}</p>
          {again && <p className="bad">{t.lastDose}</p>}
          <Safety s={s} />
          <details>
            <summary><span>{t.howTitle}</span></summary>
            <p>{fill(t.howNeed, { litres, mg: nice(d.mgNeeded) })}</p>
            <p>{d.unit === 'ml' ? fill(t.howBleach, { pct: Number(s.product.pct), per: nice(d.mgPer) }) : fill(t.howTablet, { per: nice(d.mgPer) })}</p>
            <p>{fill(Math.abs(d.exact - d.amount) < 0.05 ? t.howExact : t.howDivide, { mg: nice(d.mgNeeded), per: nice(d.mgPer), exact: +d.exact.toFixed(1), amount: d.amount })}</p>
            <p>{fill(t.howLimit, { conc: d.mgPerL.toFixed(1) })}</p>
          </details>
        </>
      ),
      foot: <Button onClick={act.dosed}>{t.added}</Button>,
    };
  },

  wait(s) {
    const t = w(s);
    return {
      space: [0.5, 0.4],
      body: <><h1>{t.waitTitle}</h1><Clock endAt={courseOf(s)?.endAt ?? 0} /><p className="lead">{t.waitIntro}</p><p className="soft">{t.leaveOk}</p></>,
      foot: <Button kind="second" onClick={act.waited}>{t.skip}</Button>,
    };
  },

  done: (s) => ending(s, w(s).doneTitle, w(s).doneIntro, { key: 'done' }, stripRead(s) || w(s).doneRough,
    <div className="pair"><Button icon="homes" onClick={() => act.tab('area')}>{w(s).tellArea}</Button><Button kind="second" onClick={act.home}>{w(s).tabHome}</Button></div>),
  nothing: (s) => ending(s, w(s).nothingTitle, w(s).nothingIntro, { key: 'nothing' }, stripRead(s), <Button onClick={act.home}>{w(s).tabHome}</Button>),
  clean: (s) => ending(s, w(s).cleanTitle, s.strip !== null ? w(s).cleanStrip : w(s).cleanIntro, { key: s.strip !== null ? 'cleanStrip' : 'clean' }, null, <Button onClick={act.home}>{w(s).tabHome}</Button>),
  high: (s) => ending(s, w(s).highTitle, w(s).highIntro, { key: 'high' }, stripRead(s), <Button onClick={act.testAgain}>{w(s).testAgain}</Button>),
};
