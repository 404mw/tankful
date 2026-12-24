'use client';

import { useFrame } from '@react-three/fiber';
import { use, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Dose } from '@/lib/dose';
import { RULES } from '@/lib/dose';
import type { Step } from '@/lib/store';
import {
  Block, Bottle, Bubbles, Calm, Glass, Jar, NamePlate, NoSign, POOL, Pop, Strip, Tablet, Water, clamp, ease, useGeometry, type Look, type V3,
} from './parts';
import * as S from './shapes';

export interface View {
  step: Step;
  shape: 'round' | 'box';
  size: V3 | null; // real length, height and width in feet, when the person measured the tank
  level: number; // 0 to 1
  look: Look;
  big: string; // the strength printed on the model
  dose: Dose | null;
  endAt: number;
  strip: boolean;
  shade: string; // colour of the strip's pad
  homes: number;
  treated: boolean;
  choosing: boolean; // both products on show, none picked yet
  name: string; // the tank's label, shown on a plate at home
  working: boolean; // chlorine is in the tank and the wait is running
  frame: number; // share of the screen above the sheet
}

const TANK_STEPS: Step[] = ['boot', 'welcome', 'home', 'name', 'tank', 'level', 'dose', 'wait', 'done', 'nothing', 'clean', 'high'];
const BRIGHT: Step[] = ['boot', 'welcome', 'home', 'name', 'done', 'nothing', 'high'];

/** Seconds since this dose went in, or a large number when the app was reopened later. */
export const since = (v: View) => (v.step === 'wait' ? Math.max(0, RULES.waitMinutes * 60 - (v.endAt - Date.now()) / 1000) : 1e6);

function waterColor(v: View) {
  if (!v.working) return v.treated || BRIGHT.includes(v.step) ? POOL.treated : POOL.untreated;
  const left = clamp((v.endAt - Date.now()) / (RULES.waitMinutes * 60e3), 0, 1);
  return new THREE.Color(POOL.untreated).lerp(new THREE.Color(POOL.treated), 1 - left * left * 0.9);
}

/* The two kinds of tank */
function RoundTank({ view, opened }: { view: View; opened: boolean }) {
  const shell = useGeometry(S.tankShell), pool = useMemo(() => S.roundPool(S.TANK.inner - 0.012), []);
  const ref = useRef<THREE.Group>(null), calm = use(Calm);
  const [w, h] = view.size ?? [5, 5, 5];
  const wide = view.size ? clamp(Math.sqrt(w / h), 0.82, 1.24) : 1;
  useFrame((_, dt) => {
    const s = ref.current!.scale;
    s.set(ease(s.x, wide, 6, dt, calm), ease(s.y, 1 / wide, 6, dt, calm), ease(s.z, wide, 6, dt, calm));
  });
  return (
    <group ref={ref}>
      <mesh geometry={shell} castShadow receiveShadow><meshStandardMaterial color="#1c63e0" roughness={0.42} side={THREE.DoubleSide} /></mesh>
      <Water pool={pool} y={S.TANK.floor} height={1.52} level={view.level} color={() => waterColor(view)} amp={() => (since(view) < 4 ? 0.05 : 0.012)} />
      <Bubbles on={view.working} radius={0.8} y={0.16} height={Math.max(0.1, view.level * 1.45)} />
      <Lid opened={opened} at={[0, 2.09, 0]} away={[-0.86, 1.93, 0.28]} />
    </group>
  );
}

function BoxTank({ view, opened }: { view: View; opened: boolean }) {
  // Keep the real proportions, within what fits on screen
  const [l, h, d] = view.size ?? [9, 6, 6];
  const k = 2.5 / Math.max(l, h * 1.25, d);
  const W = clamp(l * k, 1.1, 2.5), H = clamp(h * k, 0.95, 2), D = clamp(d * k, 1, 2.1), t = 0.1;
  const pool = useMemo(() => S.boxPool(W - 2 * t - 0.02, D - 2 * t - 0.02), [W, D]);
  const wall = '#eef4fa', sill = 0.16, bar = 0.2;
  return (
    <group>
      <Block size={[W, H, t]} at={[0, H / 2, -(D - t) / 2]} color={wall} />
      <Block size={[t, H, D]} at={[-(W - t) / 2, H / 2, 0]} color={wall} />
      <Block size={[t, H, D]} at={[(W - t) / 2, H / 2, 0]} color={wall} />
      <Block size={[W, t, D]} at={[0, t / 2, 0]} color={wall} />
      <Block size={[W + 0.14, 0.13, D + 0.14]} at={[0, H + 0.03, 0]} color="#1c63e0" rough={0.5} />
      <Block size={[W, sill, t]} at={[0, sill / 2, (D - t) / 2]} color={wall} />
      <Block size={[W, bar, t]} at={[0, H - bar / 2, (D - t) / 2]} color={wall} />
      <Block size={[bar, H, t]} at={[-(W - bar) / 2, H / 2, (D - t) / 2]} color={wall} />
      <Block size={[bar, H, t]} at={[(W - bar) / 2, H / 2, (D - t) / 2]} color={wall} />
      <mesh position={[0, H + 0.098, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.4, 40]} /><meshStandardMaterial color="#0c2f73" /></mesh>
      <Water pool={pool} y={t} height={H - t - 0.14} level={view.level} color={() => waterColor(view)} amp={() => (since(view) < 4 ? 0.05 : 0.012)} />
      <Bubbles on={view.working} radius={Math.min(W, D) * 0.4} y={t + 0.03} height={Math.max(0.1, view.level * (H - 0.3))} />
      <Lid opened={opened} at={[0, H + 0.14, 0]} away={[-W / 2 + 0.24, H + 0.32, 0.3]} />
    </group>
  );
}

function Lid({ opened, at, away }: { opened: boolean; at: V3; away: V3 }) {
  const g = useGeometry(S.lid), ref = useRef<THREE.Group>(null), k = useRef(0), calm = use(Calm);
  useFrame((_, dt) => {
    k.current = ease(k.current, opened ? 1 : 0, 6, dt, calm);
    const p = k.current, lift = Math.sin(p * Math.PI) * 0.35;
    ref.current!.position.set(at[0] + (away[0] - at[0]) * p, at[1] + (away[1] - at[1]) * p + lift, at[2] + (away[2] - at[2]) * p);
    ref.current!.rotation.z = p * 0.72;
  });
  return <group ref={ref}><mesh geometry={g} castShadow><meshStandardMaterial color="#1452c8" roughness={0.45} side={THREE.DoubleSide} /></mesh></group>;
}

/** Shows that the water can be moved. */
function Handle({ show, x, y }: { show: boolean; x: number; y: number }) {
  const ref = useRef<THREE.Group>(null), calm = use(Calm);
  useFrame(({ clock }, dt) => { ref.current!.position.y = ease(ref.current!.position.y, y, 6, dt, calm) + (calm ? 0 : Math.sin(clock.elapsedTime * 3) * 0.0015); });
  return (
    <group ref={ref} position={[x, y, 0.75]}>
      <Pop show={show}>
        <mesh><sphereGeometry args={[0.2, 28, 20]} /><meshStandardMaterial color="#ffc61a" roughness={0.4} /></mesh>
        <mesh position={[0, 0.33, 0]}><coneGeometry args={[0.14, 0.18, 24]} /><meshStandardMaterial color="#1452c8" roughness={0.45} /></mesh>
        <mesh position={[0, -0.33, 0]} rotation-x={Math.PI}><coneGeometry args={[0.14, 0.18, 24]} /><meshStandardMaterial color="#1452c8" roughness={0.45} /></mesh>
      </Pop>
    </group>
  );
}

/** The dose above the open tank. When the wait starts, it goes in. */
function Dosing({ view, top, surface }: { view: View; top: number; surface: number }) {
  const bottle = useRef<THREE.Group>(null), stream = useRef<THREE.Mesh>(null), pills = useRef<THREE.Group>(null), calm = use(Calm);
  const count = view.dose?.unit === 'tablet' ? Math.min(view.dose.amount, 9) : 0;
  const pours = view.step === 'dose' || view.step === 'wait';
  const isTablet = view.dose?.unit === 'tablet';
  useFrame(({ clock }, dt) => {
    const t = since(view), waiting = view.step === 'wait';
    const bob = calm ? 0 : Math.sin(clock.elapsedTime * 1.6) * 0.04;
    const b = bottle.current!;
    const pouring = waiting && t < 2.7;
    const here = pours && !isTablet && (!waiting || pouring);
    b.scale.setScalar(Math.max(1e-4, ease(b.scale.x, here ? 0.62 : 0, here ? 7 : 9, dt, calm)));
    b.visible = b.scale.x > 0.01;
    b.rotation.z = ease(b.rotation.z, pouring ? 2.05 : 0.5, 5, dt, calm);
    b.position.set(ease(b.position.x, pouring ? 0.99 : 0.62, 5, dt, calm), ease(b.position.y, top + (pouring ? 0.78 : 0.42) + bob, 8, dt, calm), 0.1);
    // The stream runs from the mouth of the bottle down to the water
    const s = stream.current!, mouth = top + 0.26;
    const head = Math.min(1, (t - 0.55) * 4), tail = Math.max(0, (t - 2.1) * 4);
    s.visible = pouring && !isTablet && !calm && head > 0 && tail < 1;
    const from = mouth - (mouth - surface) * tail, to = mouth - (mouth - surface) * head;
    s.scale.set(1 + Math.sin(clock.elapsedTime * 30) * 0.12, Math.max(0.01, from - to), 1);
    s.position.set(0, (from + to) / 2, 0.1);

    pills.current!.visible = isTablet && pours;
    pills.current!.children.forEach((p, i) => {
      const row = i - (count - 1) / 2, fall = waiting ? t - 0.2 - i * 0.16 : -1;
      const y = fall < 0 ? 0.62 + (i % 2) * 0.2 + bob * (i % 2 ? 1 : -1) : 0.62 - 4.9 * fall * fall;
      p.position.set(row * 0.3 * (fall < 0 ? 1 : Math.max(0.2, 1 - fall * 3)), top + y, 0.08);
      p.rotation.set(1.05 + Math.sin(clock.elapsedTime + i) * 0.1, i, fall > 0 ? fall * 5 : 0.15);
      p.visible = y > -1.6 && !(calm && waiting);
    });
  });
  return (
    <group>
      <group ref={bottle} position={[0.62, top + 0.42, 0.1]} scale={1e-4}><Bottle look="bleach" big={view.big} open /></group>
      <mesh ref={stream} visible={false}><cylinderGeometry args={[0.045, 0.032, 1, 12]} /><meshStandardMaterial color="#dff6ff" roughness={0.1} transparent opacity={0.9} /></mesh>
      <group ref={pills}>{Array.from({ length: count }, (_, i) => <Tablet key={i} />)}</group>
    </group>
  );
}

/* Things to look at up close */
function Shelf({ view }: { view: View }) {
  const turn = useRef<THREE.Group>(null), calm = use(Calm);
  useFrame(({ clock }) => { turn.current!.rotation.y = calm ? -0.2 : Math.sin(clock.elapsedTime * 0.7) * 0.34 - 0.08; });
  const one = !view.choosing && (view.step === 'label' || view.step === 'refuse');
  return (
    <>
      <Pop show={view.choosing} at={[-0.78, 0, 0.1]}><group rotation-y={0.18}><Bottle look="bleach" big="5%" /></group></Pop>
      <Pop show={view.choosing} at={[0.82, 0, 0]}><group rotation-y={-0.16}><Jar big="8.68 g" /></group></Pop>
      <group ref={turn}>
        <Pop show={one && view.look !== 'tablet'} size={1.12}><Bottle look={view.look === 'scented' ? 'scented' : 'bleach'} big={view.big} /></Pop>
        <Pop show={one && view.look === 'tablet'} size={1.12}><Jar big={view.big} /></Pop>
      </group>
      <Pop show={view.step === 'refuse'} at={[0, 1.24, 1.02]} size={0.9}><NoSign /></Pop>
    </>
  );
}

function Check({ view }: { view: View }) {
  const on = ['water', 'test', 'guide'].includes(view.step);
  const cup = useRef<THREE.Group>(null), strip = useRef<THREE.Group>(null), clockIn = useRef(9), calm = use(Calm);
  useFrame(({ clock }, dt) => {
    const showStrip = on && view.strip;
    clockIn.current = showStrip ? clockIn.current + Math.min(dt, 0.05) : 0;
    const t = calm ? 9 : clockIn.current;
    cup.current!.position.x = ease(cup.current!.position.x, view.strip ? -0.55 : 0, 6, dt, calm);
    // Dip into the glass, then lift out and turn to face the person
    const dip = THREE.MathUtils.smoothstep(t, 0.3, 0.9) * (1 - THREE.MathUtils.smoothstep(t, 1.7, 2.3));
    const out = THREE.MathUtils.smoothstep(t, 1.7, 2.6);
    const s = strip.current!;
    s.position.set(-0.55 + out * 1.12, 2.3 - dip * 1.02 - out * 0.98 + (calm ? 0 : Math.sin(clock.elapsedTime * 1.5) * 0.03), 0.05 + out * 0.9);
    s.rotation.set(0, calm ? -0.15 : -0.15 + Math.sin(clock.elapsedTime * 0.8) * 0.16, out * -0.1);
  });
  return (
    <>
      <Pop show={on}><group ref={cup}><Glass color={view.treated ? POOL.treated : '#74bfb6'} /></group></Pop>
      <Pop show={on && view.strip}><group ref={strip}><Strip shade={view.shade} /></group></Pop>
    </>
  );
}

const HOUSES: { at: V3; turn: number; wall: string; tall: number }[] = [
  { at: [-2.1, 0, 0.1], turn: 0.3, wall: '#ffd9c2', tall: 1.05 },
  { at: [-1.05, 0, -0.75], turn: 0.14, wall: '#cfeedd', tall: 1.4 },
  { at: [0, 0, 0.25], turn: 0, wall: '#fff0b8', tall: 1.0 },
  { at: [1.05, 0, -0.75], turn: -0.14, wall: '#d6e4ff', tall: 1.3 },
  { at: [2.1, 0, 0.1], turn: -0.3, wall: '#ffd3e0', tall: 1.1 },
];

function House({ at, turn, wall, tall, on, i }: (typeof HOUSES)[number] & { on: boolean; i: number }) {
  const drop = useGeometry(S.drop), bead = useRef<THREE.Group>(null), calm = use(Calm);
  useFrame(({ clock }) => { bead.current!.position.y = tall + 0.62 + (calm ? 0 : Math.abs(Math.sin(clock.elapsedTime * 1.8 + i * 0.7)) * 0.13); });
  const color = on ? wall : '#e8edf2';
  return (
    <group position={at} rotation-y={turn}>
      <Block size={[0.88, tall, 0.8]} at={[0, tall / 2, 0]} color={color} round={0.04} />
      <Block size={[0.96, 0.09, 0.88]} at={[0, tall, 0]} color="#ffffff" round={0.03} />
      <Block size={[0.22, 0.42, 0.04]} at={[-0.2, 0.21, 0.4]} color={on ? '#1452c8' : '#c3ced9'} round={0.02} />
      <Block size={[0.24, 0.22, 0.04]} at={[0.2, 0.36, 0.4]} color={on ? '#ffc61a' : '#c3ced9'} round={0.02} />
      <Block size={[0.24, 0.22, 0.04]} at={[0.2, tall - 0.28, 0.4]} color={on ? '#ffc61a' : '#c3ced9'} round={0.02} />
      <mesh position={[0, tall + 0.2, -0.05]} castShadow><cylinderGeometry args={[0.18, 0.19, 0.32, 24]} /><meshStandardMaterial color={on ? '#1c63e0' : '#b4c2cf'} roughness={0.45} /></mesh>
      <group ref={bead}><Pop show={on} size={0.62}><mesh geometry={drop}><meshStandardMaterial color="#2cbfe6" roughness={0.15} /></mesh></Pop></group>
    </group>
  );
}

/* The place: a rooftop in the sun, with the city behind it */
function City() {
  const blocks = useMemo(() => Array.from({ length: 17 }, (_, i) => {
    const r = Math.abs((Math.sin((i + 3) * 91.7) * 1000) % 1), q = Math.abs((Math.sin((i + 1) * 47.3) * 1000) % 1);
    const h = 1.6 + r * 2.5;
    return { size: [1.05 + q * 0.7, h, 1] as V3, at: [(i - 8) * 1.42 + q * 0.4, h / 2 - 1.5, -8.5 - r * 3.2] as V3, color: ['#e3eefb', '#fbe6da', '#dff3ee', '#fdf2cf', '#e9e6fa'][i % 5], tank: q > 0.45 };
  }), []);
  return (
    <group>
      {blocks.map((b, i) => (
        <group key={i}>
          <Block size={b.size} at={b.at} color={b.color} cast={false} round={0.03} />
          {b.tank && <mesh position={[b.at[0], b.at[1] + b.size[1] / 2 + 0.2, b.at[2]]}><cylinderGeometry args={[0.2, 0.21, 0.4, 18]} /><meshStandardMaterial color="#3f82ea" roughness={0.6} /></mesh>}
        </group>
      ))}
      {/* The neighbourhood mosque */}
      <group position={[-3.5, 0.15, -7.2]}>
        <Block size={[1.7, 1.7, 1]} at={[0, -0.1, 0]} color="#ffffff" cast={false} round={0.03} />
        <mesh position={[0, 0.78, 0]} scale={[1, 1.1, 1]}><sphereGeometry args={[0.62, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#54bfa5" roughness={0.6} /></mesh>
        <mesh position={[1.15, 0.7, 0]}><cylinderGeometry args={[0.12, 0.15, 3.2, 16]} /><meshStandardMaterial color="#ffffff" /></mesh>
        <mesh position={[1.15, 2.5, 0]}><coneGeometry args={[0.19, 0.5, 16]} /><meshStandardMaterial color="#54bfa5" roughness={0.6} /></mesh>
      </group>
    </group>
  );
}

function Cloud({ at, size, speed }: { at: V3; size: number; speed: number }) {
  const ref = useRef<THREE.Group>(null), calm = use(Calm);
  useFrame(({ clock }) => { if (!calm) ref.current!.position.x = ((at[0] + 9 + clock.elapsedTime * speed) % 18) - 9; });
  return (
    <group ref={ref} position={at} scale={size}>
      {([[0, 0, 0, 0.62], [0.62, -0.1, 0.05, 0.46], [-0.62, -0.12, 0, 0.44], [0.2, 0.26, -0.1, 0.44], [1.06, -0.22, 0, 0.27]] as const).map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}><sphereGeometry args={[r, 24, 18]} /><meshStandardMaterial color="#ffffff" emissive="#dff1ff" emissiveIntensity={0.45} roughness={1} fog={false} /></mesh>
      ))}
    </group>
  );
}

function Sun({ glad }: { glad: boolean }) {
  const rays = useGeometry(() => S.sunburst(16, 1.35, 9)), ref = useRef<THREE.Mesh>(null), k = useRef(0), calm = use(Calm);
  useFrame(({ clock }, dt) => {
    k.current = ease(k.current, glad ? 1 : 0, 3, dt, calm);
    const m = ref.current!;
    m.visible = k.current > 0.01;
    m.scale.setScalar(0.2 + k.current * 0.8);
    m.rotation.z = calm ? 0 : clock.elapsedTime * 0.08;
    (m.material as THREE.MeshBasicMaterial).opacity = k.current * 0.34;
  });
  return (
    <group position={[1.45, 4.2, -12]}>
      <mesh><circleGeometry args={[0.95, 48]} /><meshBasicMaterial color="#ffc61a" fog={false} toneMapped={false} /></mesh>
      <mesh ref={ref} geometry={rays} position={[0, 0, -0.1]}><meshBasicMaterial color="#ffffff" transparent opacity={0} fog={false} toneMapped={false} depthWrite={false} /></mesh>
    </group>
  );
}

function Plant({ at }: { at: V3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 0.19, 0]} castShadow><cylinderGeometry args={[0.25, 0.18, 0.38, 24]} /><meshStandardMaterial color="#f08a5d" roughness={0.8} /></mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i} position={[0, 0.34, 0]} rotation={[0, i * 2.4, 0]}>
          <mesh position={[0.13, 0.24 + (i % 3) * 0.06, 0]} rotation={[0, 0, -0.5 + (i % 3) * 0.17]} scale={[0.09, 0.3, 0.035]} castShadow><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color={i % 2 ? '#2fae74' : '#46c48a'} roughness={0.75} /></mesh>
        </group>
      ))}
    </group>
  );
}

function Pipe({ points, color = '#ffffff', r = 0.055 }: { points: V3[]; color?: string; r?: number }) {
  const g = useGeometry(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.12), 60, r, 12), []);
  return <mesh geometry={g} castShadow><meshStandardMaterial color={color} roughness={0.5} /></mesh>;
}

export function World({ view }: { view: View }) {
  const { step } = view;
  const tank = TANK_STEPS.includes(step), area = step === 'area';
  const opened = step === 'dose' || step === 'clean' || (step === 'wait' && since(view) < 5);
  const boxTop = view.size ? clamp(view.size[1] * (2.5 / Math.max(view.size[0], view.size[1] * 1.25, view.size[2])), 0.95, 2) : 1.67;
  const round = view.shape === 'round';
  return (
    <>
      <Sun glad={['done', 'nothing', 'boot', 'welcome'].includes(step)} />
      <Cloud at={[-3.6, 4.7, -10]} size={0.95} speed={0.05} />
      <Cloud at={[-0.6, 3.6, -11]} size={0.5} speed={0.08} />
      <Cloud at={[5.8, 3.5, -10.5]} size={0.7} speed={0.06} />
      <City />

      <Block size={[13, 0.5, 6.4]} at={[0, -0.25, 0.2]} color="#ffeccf" cast={false} round={0.08} rough={0.95} />
      <group visible={!area}>
        <Block size={[13, 0.62, 0.22]} at={[0, 0.3, -2.75]} color="#fff6e6" rough={0.95} />
        <Block size={[13, 0.1, 0.34]} at={[0, 0.63, -2.75]} color="#ffffff" rough={0.95} />
        <Plant at={[-1.95, 0, -1.55]} />
        <Plant at={[2.25, 0, -1.9]} />
      </group>

      <Pop show={tank}>
        <Block size={[2.5, 0.22, 2.3]} at={[0, 0.11, 0]} color="#ffffff" rough={0.9} />
        <Pipe points={[[1.95, 0, -0.9], [1.95, 1.4, -0.9], [1.9, 1.86, -0.8], [1.5, 1.95, -0.6], [0.62, 1.95, -0.4]]} />
        <Pop show={Boolean(view.name)} at={[0, 0.13, 1.19]}><NamePlate name={view.name} /></Pop>
        <Pop show={round} at={[0, 0.22, 0]}><RoundTank view={view} opened={opened} /></Pop>
        <Pop show={!round} at={[0, 0.22, 0]}><BoxTank view={view} opened={opened} /></Pop>
      </Pop>
      <Dosing view={view} top={(round ? 2.1 : boxTop) + 0.28} surface={0.3 + view.level * (round ? 1.52 : boxTop - 0.24)} />
      <Handle show={step === 'level'} x={round ? 1.22 : 1.36} y={0.34 + view.level * (round ? 1.52 : boxTop - 0.24)} />
      <Shelf view={view} />
      <Check view={view} />
      <Pop show={area}>{HOUSES.map((h, i) => <House key={i} {...h} i={i} on={i < view.homes} />)}</Pop>
    </>
  );
}
