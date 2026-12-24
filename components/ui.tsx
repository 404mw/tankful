'use client';

import { useState, type ReactNode } from 'react';
import { speak, stopVoice } from '@/lib/voice';
import { WORDS, spoken, type Lang, type Speech } from '@/lib/words';

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  homes: 'M3 11.5 9 6l6 5.5M5 10.5V19h8v-8.5M15.5 8.2 17 7l5 4.4M20.5 10.6V19H16M8 19v-4h2v4',
  camera: 'M4 8h3l1.6-2.5h6.8L17 8h3v11H4zM12 16.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z',
  pen: 'M5 19l1-4L16.5 4.5l3 3L9 18l-4 1zM14 7l3 3',
  sound: 'M4 10v4h3.5L12 18V6l-4.5 4zM15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.5 7.5 0 0 1 0 10.4',
  stop: 'M7 7h10v10H7z',
  next: 'M9 5l7 7-7 7',
};
export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
);

export const Button = ({ onClick, children, kind = 'main', icon }: { onClick: () => void; children: ReactNode; kind?: 'main' | 'second'; icon?: keyof typeof PATHS }) => (
  <button type="button" className={`btn ${kind}`} onClick={onClick}>{icon && <Icon name={icon} />}<span>{children}</span></button>
);
export const TextButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" className="text-btn" onClick={onClick}>{children}</button>
);

export function Pick<T extends string>({ name, legend, options, value, onPick, look = 'cards' }: {
  name: string; legend?: string; options: readonly (readonly [T, string])[]; value: T | null; onPick: (v: T) => void; look?: 'cards' | 'tabs';
}) {
  return (
    <fieldset className={`pick ${look}`}>
      {legend && <legend>{legend}</legend>}
      <div>{options.map(([v, text]) => (
        <label key={v}><input type="radio" name={name} value={v} checked={v === value} onChange={() => onPick(v)} /><span>{text}</span></label>
      ))}</div>
    </fieldset>
  );
}

// People may type Urdu digits, a decimal comma or 1,000
const digits = (v: string) => v
  .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
  .replace(/٫/g, '.').replace(/٬/g, '').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(',', '.').replace(/[^\d.]/g, '');

export const Field = ({ id, label, unit, value, onType, onEnter }: { id: string; label: string; unit?: string; value: string | number; onType: (v: string) => void; onEnter?: () => void }) => (
  <label className="field" htmlFor={id}>
    <span>{label}</span>
    <span className="box">
      <input id={id} inputMode="decimal" autoComplete="off" enterKeyHint="done" value={value} onChange={(e) => onType(digits(e.target.value))} onKeyDown={(e) => { if (e.key === 'Enter') { e.currentTarget.blur(); onEnter?.(); } }} />
      {unit && <b aria-hidden="true">{unit}</b>}
    </span>
  </label>
);

export const Chips = ({ values, current, onPick }: { values: number[]; current: string | number; onPick: (v: number) => void }) => (
  <div className="chips">{values.map((v) => (
    <button key={v} type="button" aria-pressed={Number(current) === v} onClick={() => onPick(v)}>{v.toLocaleString('en-US')}</button>
  ))}</div>
);

/** Reads the screen aloud in Urdu. If no voice is available, it shows the words instead. */
export function Listen({ lang, what }: { lang: Lang; what: Speech }) {
  const [on, setOn] = useState(false), [silent, setSilent] = useState(false);
  const t = WORDS[lang];
  const press = async () => {
    if (on) return stopVoice();
    setSilent(false);
    setOn(true);
    const heard = await speak(what);
    setOn(false);
    setSilent(!heard);
  };
  return (
    <div className="listen">
      <button type="button" className="text-btn" onClick={press}><Icon name={on ? 'stop' : 'sound'} />{on ? t.stop : t.listen}</button>
      {silent && <div className="note" role="status"><p>{t.noVoice}</p><p lang="ur" dir="rtl">{spoken(what)}</p></div>}
    </div>
  );
}
