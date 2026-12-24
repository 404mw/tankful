'use client';

import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { buzz } from '@/lib/buzz';
import { speak, stopVoice } from '@/lib/voice';
import { WORDS, spoken, type Lang, type Speech } from '@/lib/words';

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  tank: 'M8 4h8M6 8.5C6 6.6 7.4 6 9 6h6c1.6 0 3 .6 3 2.5V18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM6 13c2-1.4 4-1.4 6 0s4 1.4 6 0',
  homes: 'M3 11.5 9 6l6 5.5M5 10.5V19h8v-8.5M15.5 8.2 17 7l5 4.4M20.5 10.6V19H16M8 19v-4h2v4',
  guide: 'M12 7c-2-1.6-4.6-2-8-2v13c3.4 0 6 .4 8 2 2-1.6 4.6-2 8-2V5c-3.4 0-6 .4-8 2zM12 7v13',
  camera: 'M4 8h3l1.6-2.5h6.8L17 8h3v11H4zM12 16.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z',
  pen: 'M5 19l1-4L16.5 4.5l3 3L9 18l-4 1zM14 7l3 3',
  sound: 'M4 10v4h3.5L12 18V6l-4.5 4zM15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.5 7.5 0 0 1 0 10.4',
  stop: 'M7 7h10v10H7z',
  erase: 'M9 6h11v12H9l-6-6zM12.5 9.5l5 5M17.5 9.5l-5 5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  nomix: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.8 5.8l12.4 12.4',
  child: 'M12 8.5a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4zM5 11.5c4 1.6 10 1.6 14 0M9.5 12.5V21M14.5 12.5V21M9.5 16.5h5',
  drop: 'M12 3.5c3.4 4.2 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.1-5.8 5.5-10z',
  pill: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM6.5 12h11',
  strip: 'M9 3h6v18H9zM9 15h6',
  shield: 'M12 3l7.5 3v5.5c0 4.6-3 7.8-7.5 9.5-4.5-1.7-7.5-4.9-7.5-9.5V6zM9 12l2.2 2.2L15.2 10',
  phone: 'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM12 8v6M9.5 11.7 12 14.2l2.5-2.5',
  bin: 'M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  again: 'M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 4v4.5H15',
};
export type IconName = keyof typeof PATHS;
export const Icon = ({ name }: { name: IconName }) => <svg className={`icon i-${name}`} viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;

export const Button = ({ onClick, children, kind = 'main', icon, off = false }: { onClick: () => void; children: ReactNode; kind?: 'main' | 'second'; icon?: IconName; off?: boolean }) => (
  <button type="button" className={`btn ${kind}`} onClick={onClick} disabled={off}>{icon && <Icon name={icon} />}<span>{children}</span></button>
);
export const TextButton = ({ onClick, children, icon }: { onClick: () => void; children: ReactNode; icon?: IconName }) => (
  <button type="button" className="text-btn" onClick={onClick}>{icon && <Icon name={icon} />}{children}</button>
);

/** A row that opens something, like a settings row. */
export const Row = ({ icon, title, note, onClick, tone = '' }: { icon: IconName; title: ReactNode; note?: ReactNode; onClick?: () => void; tone?: string }) => {
  const inside = <><i className="badge"><Icon name={icon} /></i><span>{title}{note && <small>{note}</small>}</span>{onClick && <Icon name="next" />}</>;
  return onClick ? <button type="button" className={`row ${tone}`} onClick={onClick}>{inside}</button> : <div className={`row ${tone}`}>{inside}</div>;
};

/** Two or three choices side by side. */
export function Tabs<T extends string>({ name, label, options, value, onPick }: { name: string; label: string; options: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void }) {
  const at = options.findIndex(([v]) => v === value);
  return (
    <div className="tabs" role="radiogroup" aria-label={label} style={{ '--n': options.length, '--at': at } as CSSProperties}>
      <i aria-hidden="true" />
      {options.map(([v, text]) => <label key={v}><input type="radio" name={name} value={v} checked={v === value} onChange={() => onPick(v)} /><span>{text}</span></label>)}
    </div>
  );
}

/** Big answers. One tap answers and moves on. */
export const Answers = <T extends string>({ options, onPick }: { options: readonly { value: T; text: string; note?: string; icon?: IconName; on?: boolean }[]; onPick: (v: T) => void }) => (
  <div className="answers">{options.map(({ value, text, note, icon, on }) => (
    <button key={value} type="button" className={on ? 'on' : ''} onClick={() => onPick(value)}>{icon && <i className="badge"><Icon name={icon} /></i>}<span>{text}{note && <small>{note}</small>}</span><Icon name="next" /></button>
  ))}</div>
);

// Hardware keyboards still work, with Urdu digits, a decimal comma or 1,000
const digits = (v: string) => v
  .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
  .replace(/٫/g, '.').replace(/٬/g, '').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 7);

export interface Slot { id: string; label: string; unit?: string; value: string | number; onType: (v: string) => void }

/** Our own number pad, so the phone's keyboard never covers the tank. */
export function NumberPad({ slots, onDone, back }: { slots: Slot[]; onDone: () => void; back: string }) {
  const [active, setActive] = useState(slots[0].id);
  const slot = slots.find((s) => s.id === active) ?? slots[0];
  const refs = useRef(new Map<string, HTMLInputElement>());
  const type = (v: string) => { buzz(5); slot.onType(digits(v)); };
  const value = String(slot.value);
  const press = (k: string) => type(k === '<' ? value.slice(0, -1) : value === '0' && k !== '.' ? k : value + (k === '.' && !value ? '0.' : k));
  return (
    <>
      <div className={`slots n${slots.length}`}>{slots.map((s) => (
        <label key={s.id} htmlFor={s.id} className={s.id === slot.id ? 'on' : ''}>
          <small>{s.label}</small>
          <span>
            <input
              id={s.id} ref={(el) => { if (el) refs.current.set(s.id, el); else refs.current.delete(s.id); }} inputMode="none" autoComplete="off" value={s.value} placeholder="0" size={Math.max(1, String(s.value).length)}
              onFocus={() => setActive(s.id)} onChange={(e) => s.onType(digits(e.target.value))}
              onKeyDown={(e) => { if (e.key === 'Enter') onDone(); }}
            />
            {s.unit && <b aria-hidden="true">{s.unit}</b>}
          </span>
        </label>
      ))}</div>
      {/* Keep the field focused while keys are pressed */}
      <div className="pad" dir="ltr" onPointerDown={(e) => { e.preventDefault(); }}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '<'].map((k) => (
          <button key={k} type="button" onClick={() => press(k)} aria-label={k === '<' ? back : undefined}>{k === '<' ? <Icon name="erase" /> : k}</button>
        ))}
      </div>
    </>
  );
}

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
      <button type="button" className={on ? 'on' : ''} onClick={press}><Icon name={on ? 'stop' : 'sound'} /><span>{on ? t.stop : t.listen}</span></button>
      {silent && <div className="note" role="status"><p>{t.noVoice}</p><p lang="ur" dir="rtl">{spoken(what)}</p></div>}
    </div>
  );
}

/** The panel over the scene. Pull its handle up to read more, or down to see the model. */
export function Sheet({ children, label, screen, grip }: { children: ReactNode; label: string; screen: string; grip: boolean }) {
  const ref = useRef<HTMLElement>(null), from = useRef<number | null>(null);
  const [tall, setTall] = useState(false), [was, setWas] = useState(screen);
  if (was !== screen) { setWas(screen); setTall(false); } // each screen opens at its own height
  const pull = (px: number) => ref.current?.style.setProperty('--pull', `${px}px`);
  const down = (e: PointerEvent<HTMLElement>) => { from.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); ref.current?.classList.add('held'); };
  const move = (e: PointerEvent) => { if (from.current !== null) pull(tall ? Math.max(0, e.clientY - from.current) : Math.min(30, e.clientY - from.current)); };
  const up = (e: PointerEvent) => {
    if (from.current === null) return;
    const by = e.clientY - from.current;
    from.current = null;
    ref.current?.classList.remove('held');
    pull(0);
    if (Math.abs(by) < 6) setTall(!tall); else if (by < -36) setTall(true); else if (by > 36) setTall(false);
  };
  return (
    <main ref={ref} className={`sheet ${tall ? 'tall' : ''}`}>
      {grip && <button type="button" className="grip" aria-label={label} aria-expanded={tall} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTall(!tall); } }}><i /></button>}
      {children}
    </main>
  );
}
