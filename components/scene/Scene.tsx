'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useSyncExternalStore, type RefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Step } from '@/lib/store';
import { Calm, ease } from './parts';
import { World, since, type View } from './World';

export interface Drag { yaw: number; held: boolean }

/** Where the camera looks: height of the target, the width and height that must fit, and how far above it sits. */
type Shot = { y: number; w: number; h: number; tilt: number };
const TANK: Shot = { y: 1.24, w: 3.5, h: 3.0, tilt: 0.16 };
const SHOTS: Record<Step, Shot> = {
  boot: { y: 1.5, w: 3.5, h: 3.9, tilt: 0.12 }, welcome: { y: 1.5, w: 3.5, h: 3.9, tilt: 0.12 }, home: { y: 1.14, w: 3.4, h: 3.3, tilt: 0.14 },
  level: { y: 1.24, w: 3.3, h: 2.9, tilt: 0.14 }, name: { y: 1.28, w: 3.4, h: 3.0, tilt: 0.14 },
  tank: TANK, wait: { y: 1.3, w: 3.3, h: 3.2, tilt: 0.18 },
  dose: { y: 1.92, w: 3.6, h: 4.3, tilt: 0.14 },
  done: { ...TANK, h: 3.3 }, nothing: { ...TANK, h: 3.3 }, clean: TANK, high: TANK,
  product: { y: 0.98, w: 3.5, h: 2.5, tilt: 0.13 }, reading: { y: 0.98, w: 3.5, h: 2.5, tilt: 0.13 },
  label: { y: 1.12, w: 2.4, h: 2.7, tilt: 0.1 }, refuse: { y: 1.16, w: 3, h: 3.0, tilt: 0.1 },
  water: { y: 1.02, w: 2.6, h: 2.5, tilt: 0.16 }, test: { y: 1.02, w: 2.6, h: 2.5, tilt: 0.16 },
  guide: { y: 1.08, w: 2.4, h: 2.6, tilt: 0.12 },
  area: { y: 1.0, w: 5.4, h: 2.9, tilt: 0.3 },
};

const HEADER = 50; // pixels kept clear for the buttons at the top

// Step back while the dose goes in, then move close to the water
const POUR: Shot = { y: 2.1, w: 3.9, h: 4.9, tilt: 0.14 };
const STRIP: Shot = { y: 1.08, w: 2.4, h: 2.6, tilt: 0.12 };
function shotOf(v: View) {
  if (v.step === 'wait' && since(v) < 3.2) return POUR;
  return (v.step === 'water' || v.step === 'test') && v.strip ? STRIP : SHOTS[v.step];
}

function Lens({ view, dragRef, calm }: { view: View; dragRef: RefObject<Drag>; calm: boolean }) {
  const now = useRef<(Shot & { frame: number; yaw: number }) | null>(null);
  useFrame(({ camera, size, clock, scene }, dt) => {
    const goal = shotOf(view), cam = camera as THREE.PerspectiveCamera;
    const n = (now.current ??= { ...goal, frame: view.frame, yaw: 0 });
    for (const k of ['y', 'w', 'h', 'tilt'] as const) n[k] = ease(n[k], goal[k], 4.5, dt, calm);
    n.frame = ease(n.frame, view.frame, 7, dt, calm);
    if (!dragRef.current.held) dragRef.current.yaw = ease(dragRef.current.yaw, 0, 1.6, dt, calm);
    n.yaw = ease(n.yaw, dragRef.current.yaw, 12, dt, calm);

    // Fit the subject between the header and the sheet
    const seen = size.height * n.frame - HEADER, t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const far = Math.max((n.h / 2 / t) * (size.height / seen), n.w / 2 / t / (size.width / size.height));
    // Haze belongs to the skyline, however far back a small screen pushes the camera
    const haze = scene.fog as THREE.Fog | null;
    if (haze) { haze.near = Math.max(14, far + 3); haze.far = haze.near + 20; }
    const yaw = n.yaw + (calm ? 0 : Math.sin(clock.elapsedTime * 0.35) * 0.05);
    cam.position.set(Math.sin(yaw) * Math.cos(n.tilt) * far, n.y + Math.sin(n.tilt) * far, Math.cos(yaw) * Math.cos(n.tilt) * far);
    cam.lookAt(0, n.y, 0);
    cam.setViewOffset(size.width, size.height, 0, (size.height - seen) / 2 - HEADER, size.width, size.height);
  });
  return null;
}

/** Draws at a steady 40 frames a second, which looks smooth and saves battery. */
function Beat({ calm, view }: { calm: boolean; view: View }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (calm) {
      const timers = [0, 60, 200, 600].map((ms) => setTimeout(() => invalidate(), ms));
      return () => timers.forEach(clearTimeout);
    }
    let id = 0, last = 0;
    const loop = (t: number) => {
      if (t - last > 24) { last = t; invalidate(); }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [calm, invalidate, view]);
  return null;
}

const query = '(prefers-reduced-motion: reduce)';
const watch = (f: () => void) => {
  const m = matchMedia(query);
  m.addEventListener('change', f);
  return () => m.removeEventListener('change', f);
};

export default function Scene({ view, dragRef, onReady }: { view: View; dragRef: RefObject<Drag>; onReady: () => void }) {
  const calm = useSyncExternalStore(watch, () => matchMedia(query).matches, () => false);
  return (
    <Canvas
      shadows="percentage" flat frameloop="demand" dpr={[1, 1.75]} camera={{ fov: 30, near: 0.5, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        const pmrem = new THREE.PMREMGenerator(gl);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.42;
        pmrem.dispose();
        onReady();
      }}
    >
      <Calm value={calm}>
        <fog attach="fog" args={["#d4f0ff", 14, 34]} />
        <hemisphereLight args={['#e6f6ff', '#ffe2b8', 1.25]} />
        <directionalLight
          position={[4.2, 7, 5.5]} intensity={2.3} color="#fff4dc" castShadow
          shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.03} shadow-radius={5}
          shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={5} shadow-camera-bottom={-3} shadow-camera-far={20}
        />
        <Lens view={view} dragRef={dragRef} calm={calm} />
        <Beat calm={calm} view={view} />
        <World view={view} />
      </Calm>
    </Canvas>
  );
}
