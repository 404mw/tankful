'use client';

import { useFrame } from '@react-three/fiber';
import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as S from './shapes';

export type V3 = [number, number, number];
export const Calm = createContext(false); // true when the phone asks for less motion

/** Eases a value towards a goal at the same speed on every phone. */
export const ease = (from: number, to: number, speed: number, dt: number, calm = false) =>
  calm ? to : THREE.MathUtils.damp(from, to, speed, Math.min(dt, 0.05));
export const clamp = THREE.MathUtils.clamp;

export function useGeometry<T extends THREE.BufferGeometry>(make: () => T, deps: unknown[] = []): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  const g = useMemo(make, deps);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}

export function Block({ size, at, color, round = 0.05, rough = 0.85, cast = true, turn }: { size: V3; at: V3; color: string; round?: number; rough?: number; cast?: boolean; turn?: V3 }) {
  const [w, h, d] = size;
  const g = useGeometry(() => new RoundedBoxGeometry(w, h, d, 3, Math.min(round, w / 2.01, h / 2.01, d / 2.01)), [w, h, d, round]);
  return <mesh geometry={g} position={at} rotation={turn} castShadow={cast} receiveShadow><meshStandardMaterial color={color} roughness={rough} /></mesh>;
}

/** Grows its children in and shrinks them away, so scenes swap without a cut. */
export function Pop({ show, at = [0, 0, 0], size = 1, children }: { show: boolean; at?: V3; size?: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null), calm = use(Calm);
  useFrame((_, dt) => {
    const g = ref.current!;
    const s = ease(g.scale.x, show ? size : 0, show ? 7 : 12, dt, calm);
    g.scale.setScalar(Math.max(s, 1e-4));
    g.visible = s > 0.012;
  });
  return <group ref={ref} position={at} scale={1e-4} visible={false}>{children}</group>;
}

export const POOL = { untreated: '#7fb9a9', treated: '#2cbfe6' };

export function Water({ pool, y, height, level, color, amp }: { pool: S.Pool; y: number; height: number; level: number; color: () => string | THREE.Color; amp: () => number }) {
  const now = useRef({ level: 0, amp: 0.012 }), calm = use(Calm);
  const top = useRef<THREE.MeshStandardMaterial>(null), side = useRef<THREE.MeshStandardMaterial>(null);
  const tint = useRef(new THREE.Color(POOL.untreated));
  useFrame(({ clock }, dt) => {
    const n = now.current;
    n.level = ease(n.level, level, 3.2, dt, calm);
    n.amp = ease(n.amp, amp() + Math.abs(level - n.level) * 0.08, 5, dt, calm);
    S.ripple(pool, Math.max(0.02, n.level * height), n.amp, calm ? 0 : clock.elapsedTime);
    tint.current.lerp(new THREE.Color(color()), calm ? 1 : 1 - Math.exp(-3 * Math.min(dt, 0.05)));
    side.current!.color.copy(tint.current);
    top.current!.color.copy(tint.current).lerp(new THREE.Color('#ffffff'), 0.38);
  });
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={pool.side} renderOrder={2} frustumCulled={false}><meshStandardMaterial ref={side} transparent opacity={0.84} roughness={0.34} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh geometry={pool.top} renderOrder={3} frustumCulled={false}><meshStandardMaterial ref={top} transparent opacity={0.95} roughness={0.16} side={THREE.DoubleSide} /></mesh>
    </group>
  );
}

/** Bubbles that rise while the chlorine works. */
export function Bubbles({ on, radius, y, height }: { on: boolean; radius: number; y: number; height: number }) {
  const ref = useRef<THREE.InstancedMesh>(null), power = useRef(0), calm = use(Calm);
  const seeds = useMemo(() => Array.from({ length: 30 }, (_, i) => {
    const r = (n: number) => (Math.sin((i + 1) * n) * 43758.5453) % 1;
    const a = i * 2.399, d = Math.sqrt((i + 0.5) / 30) * radius;
    return { x: Math.sin(a) * d, z: Math.cos(a) * d, speed: 0.12 + Math.abs(r(12.9)) * 0.2, start: Math.abs(r(78.2)), size: 0.018 + Math.abs(r(37.7)) * 0.03 };
  }), [radius]);
  useFrame(({ clock }, dt) => {
    const mesh = ref.current!;
    power.current = ease(power.current, on && !calm ? 1 : 0, 2, dt, calm);
    mesh.visible = power.current > 0.01;
    if (!mesh.visible) return;
    const m = new THREE.Matrix4();
    seeds.forEach((s, i) => {
      const p = (s.start + clock.elapsedTime * s.speed) % 1;
      const size = s.size * power.current * Math.min(1, p * 6) * Math.min(1, (1 - p) * 8);
      m.makeScale(size, size, size).setPosition(s.x + Math.sin(clock.elapsedTime * 1.4 + i) * 0.02, y + p * height, s.z);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 30]} renderOrder={4} frustumCulled={false}>
      <sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.85} roughness={0.2} depthWrite={false} />
    </instancedMesh>
  );
}

/** The tank's label, on a plate at its foot. */
export function NamePlate({ name }: { name: string }) {
  const [shown, setShown] = useState(name);
  if (name && name !== shown) setShown(name); // keep the last name while the plate shrinks away
  const texture = useMemo(() => S.printName(shown), [shown]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group>
      <Block size={[1.62, 0.44, 0.07]} at={[0, 0, 0]} color="#ffc61a" round={0.034} rough={0.5} />
      <mesh position={[0, 0, 0.0365]}><planeGeometry args={[1.54, 0.385]} /><meshStandardMaterial map={texture} transparent roughness={0.5} /></mesh>
    </group>
  );
}

/* Products */
export type Look = 'bleach' | 'tablet' | 'scented';
export const PRINTS: Record<Look, Omit<S.Print, 'big'>> = {
  bleach: { name: 'BLEACH', line: 'Sodium hypochlorite', band: '#ffc61a', body: '#1452c8', ink: '#0b2a4a' },
  scented: { name: 'CLEANER', line: 'With perfume', band: '#ff7fb0', body: '#c92a6e', ink: '#ffffff' },
  tablet: { name: 'TABLETS', line: 'For drinking water', band: '#0aa5b5', body: '#077785', ink: '#ffffff' },
};

function Print({ look, big, radius, height, y }: { look: Look; big: string; radius: number; height: number; y: number }) {
  const g = useGeometry(() => S.wrap(radius, height), [radius, height]);
  const texture = useMemo(() => S.printLabel({ ...PRINTS[look], big }, 1024, Math.round((1024 * height) / (radius * 3.3))), [look, big, radius, height]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh geometry={g} position={[0, y, 0]}><meshStandardMaterial map={texture} roughness={0.55} /></mesh>;
}

export function Bottle({ look, big, open = false }: { look: 'bleach' | 'scented'; big: string; open?: boolean }) {
  const body = useGeometry(S.bottleBody), cap = useGeometry(() => S.ridgedCap(0.29, 0.3, 26));
  const plain = look === 'bleach';
  return (
    <group scale={[1, 1, 0.74]}>
      <mesh geometry={body} castShadow><meshStandardMaterial color={plain ? '#fbfdff' : '#ffe14a'} roughness={0.32} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={cap} position={[0, open ? 1.52 : 1.7, 0]} scale={open ? [0.98, 0.3, 0.98] : 1} castShadow><meshStandardMaterial color={plain ? '#1452c8' : '#d8317c'} roughness={0.42} /></mesh>
      <Print look={look} big={big} radius={0.618} height={0.78} y={0.59} />
    </group>
  );
}

export function Tablet({ at = [0, 0, 0], turn = [0, 0, 0] }: { at?: V3; turn?: V3 }) {
  const g = useGeometry(S.tablet);
  return (
    <group position={at} rotation={turn}>
      <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color="#ffffff" roughness={0.7} /></mesh>
      <mesh position={[0, 0.0995, 0]}><boxGeometry args={[0.3, 0.004, 0.016]} /><meshStandardMaterial color="#b9cbdc" /></mesh>
    </group>
  );
}

export function Jar({ big, loose = true }: { big: string; loose?: boolean }) {
  const body = useGeometry(S.jarBody), cap = useGeometry(() => S.ridgedCap(0.63, 0.34, 40));
  return (
    <group>
      <mesh geometry={body} castShadow><meshStandardMaterial color="#fbfdff" roughness={0.32} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={cap} position={[0, 1.3, 0]} castShadow><meshStandardMaterial color="#0aa5b5" roughness={0.42} /></mesh>
      <Print look="tablet" big={big} radius={0.668} height={0.84} y={0.62} />
      {loose && <><Tablet at={[0.62, 0, 0.72]} /><Tablet at={[0.24, 0, 0.98]} turn={[0, 0.8, 0]} /><Tablet at={[0.52, 0.12, 0.92]} turn={[0.32, 0.4, 0.22]} /></>}
    </group>
  );
}

export function Glass({ color }: { color: string }) {
  const g = useGeometry(S.glass), w = useGeometry(S.glassWater);
  return (
    <group>
      <mesh geometry={w} renderOrder={2}><meshStandardMaterial color={color} transparent opacity={0.62} roughness={0.1} /></mesh>
      <mesh geometry={g} renderOrder={5} castShadow><meshStandardMaterial color="#e9f8ff" transparent opacity={0.3} roughness={0.05} metalness={0.1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    </group>
  );
}

/** A test strip. The pad takes the shade of the number the person picked. */
export function Strip({ shade }: { shade: string }) {
  const pad = useRef<THREE.MeshStandardMaterial>(null), calm = use(Calm);
  useFrame((_, dt) => { pad.current!.color.lerp(new THREE.Color(shade), calm ? 1 : 1 - Math.exp(-8 * Math.min(dt, 0.05))); });
  const body = useGeometry(() => new RoundedBoxGeometry(0.34, 1.9, 0.035, 3, 0.017));
  const grip = useGeometry(() => new RoundedBoxGeometry(0.355, 0.92, 0.05, 3, 0.022));
  const square = useGeometry(() => new RoundedBoxGeometry(0.27, 0.32, 0.03, 3, 0.014));
  return (
    <group>
      <mesh geometry={body} castShadow><meshStandardMaterial color="#ffffff" roughness={0.5} /></mesh>
      <mesh geometry={grip} position={[0, 0.5, 0]} castShadow><meshStandardMaterial color="#1452c8" roughness={0.45} /></mesh>
      <mesh position={[0, -0.72, 0.004]} scale={[1.18, 1.14, 1]} geometry={square}><meshStandardMaterial color="#c9d8e6" roughness={0.6} /></mesh>
      <mesh position={[0, -0.72, 0.014]} geometry={square}><meshStandardMaterial ref={pad} color="#fffaf3" roughness={0.95} /></mesh>
    </group>
  );
}

export function NoSign() {
  return (
    <group rotation={[0, 0, 0]}>
      <mesh><torusGeometry args={[1.18, 0.1, 18, 72]} /><meshStandardMaterial color="#e2382c" roughness={0.4} /></mesh>
      <mesh rotation={[0, 0, Math.PI / 4]}><capsuleGeometry args={[0.09, 2.2, 6, 16]} /><meshStandardMaterial color="#e2382c" roughness={0.4} /></mesh>
    </group>
  );
}
