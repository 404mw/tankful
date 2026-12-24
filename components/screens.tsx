'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { RULES, STRIP_STOPS, stripLevel, type Dose } from '@/lib/dose';
import { SAMPLES, type SampleKey } from '@/lib/reader';
import { STRIP_COLORS } from '@/lib/strip-colors';
import { act, areasOf, doseOf, litresOf, reportedToday, type State, type Step } from '@/lib/store';
import { WORDS, amountWords, fill } from '@/lib/words';
import { Button, Chips, Field, Icon, Listen, Pick, TextButton } from './ui';

const nice = (n: number) => Math.round(n).toLocaleString('en-US');
const halves = (n: number) => { const h = Math.max(1, Math.round(n * 2)); return `${h > 1 ? Math.floor(h / 2) : ''}${h % 2 ? '½' : ''}`; };

type Screen = (s: State) => { body: ReactNode; foot?: ReactNode };
const w = (s: State) => WORDS[s.lang];
const Bad = ({ s }: { s: State }) => <p className="bad" role="alert">{s.message}</p>;

function Seen({ s }: { s: State }) {
  const t = w(s), r = s.reading;
  if (!r || !s.photo) return null;
  const kind = { chlorine_bleach: t.bleach, water_tablet: t.tablet, other_tablet: t.tablet, other_cleaner: t.cleaner, unclear: t.other }[r.kind];
  return (
    <div className="seen">
      {/* eslint-disable-next-line @next/next/no-img-element -- a photo taken on this phone */}
      <img src={s.photo} alt="" />
      <p>{fill(t.aiRead, { name: r.product_name ? `${r.product_name} (${kind})` : kind })}{s.saved && <small>{t.aiStored}</small>}</p>
    </div>
  );
}

/** A big number with its unit beside it, such as 90 mL or 2 tablets. */
function Amount({ text }: { text: string }) {
  const [number, ...unit] = text.split(' ');
  return <p className="huge">{number} <span>{unit.join(' ')}</span></p>;
}

const Still = ({ s }: { s: State }) => <><h2>{w(s).stillTitle}</h2><ul className="plain">{w(s).still.map((x) => <li key={x}>{x}</li>)}</ul></>;

function CameraButton({ s }: { s: State }) {
  const input = useRef<HTMLInputElement>(null);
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
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() < endAt) return;
      navigator.vibrate?.([200, 100, 200]);
      act.waited();
    }, 500);
    return () => clearInterval(id);
  }, [endAt]);
  const left = Math.max(0, Math.ceil((endAt - now) / 1000));
  return (
    <>
      <p className="huge clock" role="timer">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</p>
      <div className="bar" aria-hidden="true"><i style={{ inlineSize: `${100 - (left / (RULES.waitMinutes * 60)) * 100}%` }} /></div>
    </>
  );
}

function StripScale({ s }: { s: State }) {
  const t = w(s), level = s.strip === null ? null : stripLevel(s.strip);
  const last = STRIP_STOPS[STRIP_STOPS.length - 1];
  return (
    <>
      <ol className="moves">{t.stripSteps.map((x) => <li key={x}>{x}</li>)}</ol>
      <fieldset className="scale">
        <legend>{t.stripPick}</legend>
        <div>{STRIP_STOPS.map((n) => (
          <label key={n}>
            <input type="radio" name="strip" value={n} checked={s.strip === n} onChange={() => act.strip(n)} aria-label={n === last ? fill(t.stripMore, { n }) : String(n)} />
            <i style={{ background: STRIP_COLORS.get(n) }} /><b>{n}{n === last ? '+' : ''}</b>
          </label>
        ))}</div>
      </fieldset>
      <p className={`verdict ${level ?? ''}`} aria-live="polite">{level ? { low: t.stripLow, enough: t.stripEnough, high: t.stripHigh }[level] : t.stripBetween}</p>
      <p className="soft">{t.stripGuide}</p>
    </>
  );
}

/** The same check before and after dosing: by smell, or with a test strip. */
function check(s: State, after: boolean): ReturnType<Screen> {
  const t = w(s), strip = s.method === 'strip';
  return {
    body: (
      <>
        <h1>{after ? t.testTitle : t.waterTitle}</h1>
        <Pick look="tabs" name="method" value={s.method} onPick={act.method} options={[['smell', t.bySmell], ['strip', t.byStrip]]} />
        {strip ? <StripScale s={s} /> : <p className="lead">{after ? t.testAsk : t.smellAsk} {after ? t.testIntro : t.smellIntro}</p>}
        <Bad s={s} />
        {(strip || after) && <Listen key={s.method} lang={s.lang} what={{ key: strip ? 'strip' : 'smell' }} />}
      </>
    ),
    foot: strip ? <Button onClick={act.stripDone}>{t.stripUse}</Button> : (
      <div className="pair">
        <Button onClick={() => act.checked(after ? 'enough' : 'low')}>{after ? t.testYes : t.smellFaint}</Button>
        <Button kind="second" onClick={() => act.checked(after ? 'low' : 'enough')}>{after ? t.testNo : t.smellStrong}</Button>
      </div>
    ),
  };
}

const stripRead = (s: State) => s.strip !== null && fill(w(s).stripRead, { n: s.strip });

export const SCREENS: Record<Step, Screen> = {
  home(s) {
    const t = w(s), mine = areasOf(s)[0];
    return {
      body: (
        <>
          <h1 className="hello">{t.homeTitle}</h1>
          <p className="lead">{t.homeIntro}</p>
          <button type="button" className={`area-card ${mine.alert ? 'alert' : ''}`} onClick={act.area}>
            <Icon name="homes" /><span>{mine.alert ? t.areaAlert : fill(t.areaCard, { n: Math.min(5, mine.homes) })}<small>{t.areaSample}</small></span><Icon name="next" />
          </button>
          <p className="soft">{t.homeWhy}</p>
          <p className="fine">{t.sources}</p>
        </>
      ),
      foot: <Button onClick={act.start}>{t.start}</Button>,
    };
  },

  tank(s) {
    const t = w(s), k = s.tank;
    const f = (id: 'length' | 'width' | 'across' | 'depth') => <Field id={id} label={t[id]} value={k[id]} onType={(v) => act.tank({ [id]: v })} onEnter={act.tankDone} />;
    return {
      body: (
        <>
          <h1>{t.tankTitle}</h1>
          <Pick look="tabs" name="mode" value={k.mode} onPick={(mode) => act.tank({ mode })} options={[['gallons', t.gallonsTab], ['litres', t.litresTab], ['measure', t.measureTab]]} />
          {k.mode === 'gallons' && <><Field id="gallons" label={t.gallons} value={k.gallons} onType={(gallons) => act.tank({ gallons })} onEnter={act.tankDone} /><Chips values={[500, 1000, 2000, 5000]} current={k.gallons} onPick={(gallons) => act.tank({ gallons })} /></>}
          {k.mode === 'litres' && <><Field id="litres" label={t.litres} value={k.litres} onType={(litres) => act.tank({ litres })} onEnter={act.tankDone} /><Chips values={[1000, 3000, 5000, 10000]} current={k.litres} onPick={(litres) => act.tank({ litres })} /></>}
          {k.mode === 'measure' && (
            <>
              <Pick name="shape" value={k.shape} onPick={(shape) => act.tank({ shape })} options={[['round', t.round], ['box', t.box]]} />
              <div className="fields">{k.shape === 'round' ? f('across') : <>{f('length')}{f('width')}</>}{f('depth')}</div>
              <p className="soft">{t.depthHint}</p>
            </>
          )}
          <Bad s={s} />
          <p className="soft">{t.newWater}</p>
        </>
      ),
      foot: <Button onClick={act.tankDone}>{t.toProduct}</Button>,
    };
  },

  product(s) {
    const t = w(s);
    return {
      body: (
        <>
          <h1>{t.productTitle}</h1>
          <p className="lead">{t.productIntro}</p>
          <Bad s={s} />
          <h2>{t.samplesTitle}</h2>
          <div className="samples">{(Object.keys(SAMPLES) as SampleKey[]).map((key) => (
            <button key={key} type="button" onClick={() => act.photo(null, key)}><Image src={SAMPLES[key].src} alt="" width={180} height={224} />{t[SAMPLES[key].words]}</button>
          ))}</div>
        </>
      ),
      foot: <><CameraButton s={s} /><Button kind="second" icon="pen" onClick={() => act.byHand()}>{t.byHand}</Button></>,
    };
  },

  reading(s) {
    return {
      body: (
        <div className="reading" role="status">
          {/* eslint-disable-next-line @next/next/no-img-element -- a photo taken on this phone */}
          {s.photo && <img src={s.photo} alt="" />}
          <h1>{w(s).reading}</h1><div className="busy" />
        </div>
      ),
    };
  },

  label(s) {
    const t = w(s), p = s.product;
    const ask = (key: 'scented' | 'old' | 'forWater') => (
      <Pick name={key} legend={t[key]} value={p[key]} onPick={(v) => act.product({ [key]: v })} options={[['yes', t.yes], ['no', t.no], ['unsure', t.unsure]]} />
    );
    return {
      body: (
        <>
          <h1>{t.checkTitle}</h1>
          <Seen s={s} />
          <Pick name="kind" legend={t.kind} value={p.kind} onPick={act.kind} options={[['bleach', t.bleach], ['tablet', t.tablet], ['other', t.other]]} />
          {p.kind === 'bleach' && (
            <>
              <Field id="pct" label={t.pct} unit="%" value={p.pct} onType={(pct) => act.product({ pct })} />
              <p className="soft">{t.pctHint}</p>
              <TextButton onClick={act.noStrength}>{t.pctNone}</TextButton>
              {ask('scented')}{ask('old')}
            </>
          )}
          {p.kind === 'tablet' && (
            <>
              <Pick name="tabletSize" legend={t.size} value={p.tabletSize} onPick={(tabletSize) => act.product({ tabletSize, tabletMg: '' })} options={[['8.68', '8.68 g'], ['1.67', '1.67 g'], ['other', t.sizeOther]]} />
              {p.tabletSize === 'other' && <Field id="tabletMg" label={t.tabletMg} unit="mg" value={p.tabletMg} onType={(tabletMg) => act.product({ tabletMg })} />}
              <TextButton onClick={act.noStrength}>{t.pctNone}</TextButton>
              {ask('forWater')}{ask('old')}
            </>
          )}
          <Bad s={s} />
        </>
      ),
      foot: <Button onClick={act.productDone}>{t.toSmell}</Button>,
    };
  },

  refuse(s) {
    const t = w(s);
    return {
      body: (
        <>
          <h1>{t.noTitle}</h1>
          <p className="lead">{s.reason && t.why[s.reason]}</p>
          <Seen s={s} />
          {s.reason && <Listen lang={s.lang} what={{ key: 'refuse', reason: s.reason }} />}
          <h2>{t.insteadTitle}</h2><p>{t.instead}</p>
          {s.reading && <TextButton onClick={act.wrongRead}>{t.wrongRead}</TextButton>}
        </>
      ),
      foot: <Button onClick={act.anotherProduct}>{t.another}</Button>,
    };
  },

  water: (s) => check(s, false),
  test: (s) => check(s, true),

  dose(s) {
    const t = w(s), d = doseOf(s) as Dose, again = s.dosesGiven > 0, litres = nice(litresOf(s)!);
    const measure = d.unit !== 'ml' ? '' : d.amount <= 150 ? fill(t.spoons, { n: halves(d.amount / 15) }) : t.jug;
    return {
      body: (
        <>
          <h1>{again ? t.doseAgainTitle : t.doseTitle}</h1>
          <Amount text={amountWords(s.lang, d)} />
          <p className="lead">{fill(t.doseInto, { litres })}</p>
          {measure && <p>{measure}</p>}
          {again && <p className="bad">{t.lastDose}</p>}
          <Listen lang={s.lang} what={{ key: 'dose', amount: d.amount, unit: d.unit, litres: Math.round(litresOf(s)!), last: again }} />
          <h2>{t.beforeTitle}</h2><ul className="plain">{t.before.map((x) => <li key={x}>{x}</li>)}</ul>
          <details>
            <summary>{t.howTitle}</summary>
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
      body: <><h1>{t.waitTitle}</h1><Clock endAt={s.endAt} /><p className="lead">{t.waitIntro}</p></>,
      foot: <Button kind="second" onClick={act.waited}>{t.skip}</Button>,
    };
  },

  done(s) {
    const t = w(s);
    return {
      body: <><h1>{t.doneTitle}</h1><p className="lead">{t.doneIntro}</p><p className="soft">{stripRead(s) || t.doneRough}</p><Listen lang={s.lang} what={{ key: 'done' }} /><Still s={s} /></>,
      foot: <><Button onClick={act.area}>{t.tellArea}</Button><Button kind="second" onClick={act.again}>{t.startAgain}</Button></>,
    };
  },
  nothing(s) {
    const t = w(s);
    return {
      body: <><h1>{t.nothingTitle}</h1><p className="lead">{t.nothingIntro}</p>{stripRead(s) && <p className="soft">{stripRead(s)}</p>}<Listen lang={s.lang} what={{ key: 'nothing' }} /><Still s={s} /></>,
      foot: <Button onClick={act.again}>{t.startAgain}</Button>,
    };
  },
  clean(s) {
    const t = w(s), strip = s.strip !== null;
    return {
      body: <><h1>{t.cleanTitle}</h1><p className="lead">{strip ? t.cleanStrip : t.cleanIntro}</p><Listen lang={s.lang} what={{ key: strip ? 'cleanStrip' : 'clean' }} /><Still s={s} /></>,
      foot: <Button onClick={act.again}>{t.startAgain}</Button>,
    };
  },
  high(s) {
    const t = w(s);
    return {
      body: <><h1>{t.highTitle}</h1><p className="lead">{t.highIntro}</p><p className="soft">{stripRead(s)}</p><Listen lang={s.lang} what={{ key: 'high' }} /><Still s={s} /></>,
      foot: <Button onClick={act.testAgain}>{t.testAgain}</Button>,
    };
  },

  area(s) {
    const t = w(s), areas = areasOf(s);
    return {
      body: (
        <>
          <h1>{t.areaTitle}</h1>
          <p>{t.areaIntro}</p>
          <p className="fine">{t.areaSample}</p>
          <ul className="areas">{areas.map((a) => (
            <li key={a.en} className={a.alert ? 'alert' : ''}>
              <b>{a[s.lang]}{a.yours && <small>{t.areaYours}</small>}</b>
              <span className="homes" role="img" aria-label={fill(t.areaHomes, { n: Math.min(5, a.homes) })}>{[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < a.homes ? 'on' : ''} />)}</span>
              <span className={a.alert ? 'bad' : 'soft'}>{a.alert ? t.areaAlert : fill(t.areaNeed, { n: a.needed })}</span>
            </li>
          ))}</ul>
          {areas[0].alert && <Listen lang={s.lang} what={{ key: 'area' }} />}
        </>
      ),
      foot: reportedToday(s) ? <p className="note" role="status">{t.reported}</p> : <Button onClick={act.report}>{t.report}</Button>,
    };
  },
};
