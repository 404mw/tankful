import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// All models are built from code, so there is nothing to download but the page itself.

type P = [number, number];
const TAU = Math.PI * 2;

const spin = (points: P[], start = 0, length = TAU, segments = 72) =>
  new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments, start, length);

const smooth = (points: P[], n: number): P[] =>
  new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((v) => [Math.max(0, v.x), v.y]);

const join = (parts: THREE.BufferGeometry[]) => {
  const whole = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return whole;
};

/* The blue rooftop tank, with a window cut in the front so the water shows */
export const TANK = { radius: 1, inner: 0.92, floor: 0.12, sill: 0.16, head: 1.6, rim: 2.06, neck: 0.44, window: 2.05 };

export function tankShell() {
  const { sill, head, rim, neck, window, inner } = TANK;
  const rib = (y: number) => 1 + 0.028 * THREE.MathUtils.smoothstep(Math.sin((y - 0.1) * 21), -0.25, 0.45);
  const wall: P[] = [];
  for (let y = sill; y <= head + 1e-6; y += 0.02) wall.push([rib(y), y]);
  const open = TAU - window;
  const start = window / 2;

  const foot: P[] = [...smooth([[0.9, 0], [0.97, 0.02], [1, 0.07]], 6), [rib(sill), sill]];
  const shoulder: P[] = [[rib(head), head], ...smooth([[1, head + 0.03], [0.97, 1.74], [0.82, 1.9], [0.6, 1.98], [neck + 0.03, 2.0]], 26), [neck + 0.02, rim], [neck - 0.05, rim]];
  const inside: P[] = [[neck - 0.05, rim], [neck - 0.05, 1.95], ...smooth([[0.58, 1.91], [0.78, 1.83], [0.9, 1.7], [inner, head]], 16)];

  // The two cut faces of the wall
  const cut = new THREE.Shape([...wall, [inner, head] as P, [inner, sill] as P].map(([x, y]) => new THREE.Vector2(x, y)));
  const faces = [start, start + open].map((phi) => new THREE.ShapeGeometry(cut).rotateY(phi - Math.PI / 2));

  return join([
    spin(foot), spin([[0, 0.09], [inner, 0.09], [inner, sill]]), spin([[inner, sill], [rib(sill), sill]]),
    spin(wall, start, open), spin([[inner, sill], [inner, head]], start, open), ...faces,
    spin([[inner, head], [rib(head), head]]), spin(shoulder), spin(inside),
  ]);
}

export const lid = () => join([
  spin([[0, 0.13], ...smooth([[0.2, 0.125], [0.4, 0.09], [0.5, 0.03], [0.52, -0.05]], 14), [0.47, -0.05]], 0, TAU, 48),
  spin([[0, 0.21], ...smooth([[0.06, 0.21], [0.1, 0.18], [0.1, 0.12]], 6)], 0, TAU, 24),
]);

/* Water: a surface that moves and a skin that meets it */
export interface Pool { top: THREE.BufferGeometry; side: THREE.BufferGeometry }

function skin(rim: P[]) {
  const n = rim.length;
  const pos = new Float32Array(n * 6), normal = new Float32Array(n * 6);
  const index: number[] = [];
  rim.forEach(([x, z], i) => {
    const [px, pz] = rim[(i + n - 1) % n], [qx, qz] = rim[(i + 1) % n];
    const v = new THREE.Vector2(-(qz - pz), qx - px).normalize();
    if (v.x * x + v.y * z < 0) v.negate();
    for (const k of [0, 1]) {
      pos.set([x, k, z], (i * 2 + k) * 3);
      normal.set([v.x, 0, v.y], (i * 2 + k) * 3);
    }
    const a = i * 2, b = ((i + 1) % n) * 2;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}

export function roundPool(radius: number): Pool {
  const n = 64;
  const rim = Array.from({ length: n }, (_, i): P => [Math.sin((i / n) * TAU) * radius, Math.cos((i / n) * TAU) * radius]);
  return { top: new THREE.RingGeometry(0.0001, radius, n, 9).rotateX(-Math.PI / 2), side: skin(rim) };
}

export function boxPool(w: number, d: number): Pool {
  const n = 14;
  const edge = (a: P, b: P) => Array.from({ length: n }, (_, i): P => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  const [x, z] = [w / 2, d / 2];
  const rim = [...edge([-x, z], [x, z]), ...edge([x, z], [x, -z]), ...edge([x, -z], [-x, -z]), ...edge([-x, -z], [-x, z])];
  return { top: new THREE.PlaneGeometry(w, d, 18, 18).rotateX(-Math.PI / 2), side: skin(rim) };
}

/** Moves the water. `level` is the height of the surface above the pool's floor. */
export function ripple({ top, side }: Pool, level: number, amp: number, t: number) {
  const a = amp * Math.min(1, level * 4);
  const height = (x: number, z: number) => level + a * (Math.sin(3.1 * x + 1.7 * t) + 0.6 * Math.sin(4.3 * z - 1.35 * t + x) + 0.35 * Math.sin(7 * (x + z) + 2.4 * t));
  const p = top.attributes.position as THREE.BufferAttribute, n = top.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = height(x, z), e = 0.02;
    p.setY(i, y);
    const dx = (height(x + e, z) - y) / e, dz = (height(x, z + e) - y) / e, l = Math.hypot(dx, 1, dz);
    n.setXYZ(i, -dx / l, 1 / l, -dz / l);
  }
  p.needsUpdate = n.needsUpdate = true;
  const s = side.attributes.position as THREE.BufferAttribute;
  for (let i = 1; i < s.count; i += 2) s.setY(i, height(s.getX(i), s.getZ(i)));
  s.needsUpdate = true;
}

/* Things people add, and things they check with */
export const bottleBody = () => spin(
  [[0, 0], [0.5, 0], ...smooth([[0.55, 0.01], [0.6, 0.06], [0.61, 0.16]], 8), [0.61, 1.02], ...smooth([[0.61, 1.06], [0.59, 1.22], [0.48, 1.42], [0.3, 1.56], [0.25, 1.68]], 24), [0.25, 1.8]],
);
export const jarBody = () => spin(
  [[0, 0], [0.54, 0], ...smooth([[0.6, 0.02], [0.65, 0.08], [0.66, 0.18]], 8), [0.66, 1.12], ...smooth([[0.66, 1.14], [0.64, 1.24], [0.56, 1.3]], 8), [0.56, 1.36]],
);
export function ridgedCap(radius: number, height: number, ridges: number) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= ridges * 6; i++) {
    const a = (i / (ridges * 6)) * TAU, r = radius * (1 + 0.022 * Math.sign(Math.sin(a * ridges)) * Math.sqrt(Math.abs(Math.sin(a * ridges))));
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(r, 0);
  }
  return new THREE.ExtrudeGeometry(shape, { depth: height - 0.05, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 1 })
    .rotateX(-Math.PI / 2).translate(0, 0.025, 0);
}
export const wrap = (radius: number, height: number, angle = 3.3) =>
  new THREE.CylinderGeometry(radius, radius, height, 48, 1, true, -angle / 2, angle);
export const tablet = () => spin([[0, 0], ...smooth([[0.17, 0], [0.2, 0.012], [0.21, 0.035]], 5), ...smooth([[0.21, 0.065], [0.2, 0.088], [0.17, 0.1]], 5), [0, 0.1]], 0, TAU, 40);
export const glass = () => join([
  spin([[0, 0], [0.4, 0], ...smooth([[0.42, 0.01], [0.44, 0.04]], 4), [0.54, 1.3], [0.505, 1.3]], 0, TAU, 56),
  spin([[0.505, 1.3], [0.41, 0.09], [0, 0.09]], 0, TAU, 56),
]);
export const glassWater = () => spin([[0, 0.1], [0.4, 0.1], [0.476, 1.02], [0, 1.02]], 0, TAU, 56);
export const drop = () => spin(smooth([[0, 0], [0.13, 0.03], [0.2, 0.15], [0.17, 0.29], [0.07, 0.44], [0, 0.56]], 26), 0, TAU, 28);

export function sunburst(rays: number, near: number, far: number) {
  const pos: number[] = [];
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * TAU, w = TAU / rays / 4;
    const at = (r: number, b: number) => [Math.cos(b) * r, Math.sin(b) * r, 0];
    const [p, q, s, t] = [at(near, a - w), at(far, a - w), at(far, a + w), at(near, a + w)];
    pos.push(...p, ...q, ...s, ...p, ...s, ...t);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/* Printed labels, drawn live so the strength the person types shows up on the model */
export interface Print { name: string; line: string; big: string; band: string; body: string; ink: string }
export function printLabel({ name, line, big, band, body, ink }: Print, width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif';
  const draw = () => {
    const c = canvas.getContext('2d')!, mid = width / 2;
    c.fillStyle = body;
    c.fillRect(0, 0, width, height);
    c.fillStyle = band;
    c.fillRect(0, 0, width, height * 0.4);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = ink;
    c.font = `800 ${height * 0.25}px ${family}`;
    c.fillText(name, mid, height * 0.215, width * 0.52);
    c.fillStyle = '#ffffff';
    c.font = `600 ${height * 0.09}px ${family}`;
    c.fillText(line, mid, height * 0.5, width * 0.5);
    c.font = `900 ${height * 0.28}px ${family}`;
    c.fillText(big, mid, height * 0.755, width * 0.5);
    texture.needsUpdate = true;
  };
  draw();
  document.fonts?.load(`800 40px ${family}`).then(draw).catch(() => {});
  return texture;
}

/** A tank's name for its plate. Shrinks to fit, and works in English and Urdu. */
export function printName(name: string) {
  const canvas = document.createElement('canvas'), width = 1024, height = 256;
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const css = getComputedStyle(document.documentElement);
  const urdu = /[\u0600-\u06ff]/.test(name);
  const family = css.getPropertyValue(urdu ? '--font-urdu' : '--font-display').trim() || 'sans-serif';
  const font = (size: number) => `${urdu ? 700 : 850} ${size}px ${family}`;
  const draw = () => {
    const c = canvas.getContext('2d')!;
    c.clearRect(0, 0, width, height);
    c.fillStyle = '#0b2a4a';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    let size = urdu ? 130 : 150;
    for (c.font = font(size); c.measureText(name).width > width * 0.92 && size > 40; c.font = font(size)) size -= 6;
    const m = c.measureText(name); // centre the letters themselves, since Urdu hangs far below its line
    c.fillText(name, width / 2, height / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    texture.needsUpdate = true;
  };
  draw();
  document.fonts?.load(font(40), name).then(draw).catch(() => {});
  return texture;
}
