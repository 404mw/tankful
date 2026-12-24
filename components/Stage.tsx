'use client';

import dynamic from 'next/dynamic';
import { Component, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from 'react';
import type { Drag } from './scene/Scene';
import type { View } from './scene/World';

const Scene = dynamic(() => import('./scene/Scene'), { ssr: false });

let can3d: boolean | null = null;
function has3d() {
  if (can3d === null) {
    try { can3d = Boolean(document.createElement('canvas').getContext('webgl2')); } catch { can3d = false; }
  }
  return can3d;
}
const never = () => () => {};

/** Shown on phones that cannot draw 3D. Nothing else in the app depends on the models. */
function FlatTank({ level }: { level: number }) {
  return (
    <svg className="flat" viewBox="0 0 200 200" aria-hidden="true">
      <path d="M40 62q0-14 14-18l22-7h48l22 7q14 4 14 18v112q0 10-10 10H50q-10 0-10-10z" fill="#1c63e0" />
      <rect x="72" y="26" width="56" height="13" rx="6" fill="#1452c8" />
      <rect x="62" y="68" width="76" height="98" rx="12" fill="#0c2f73" />
      <rect x="62" y={68 + 98 * (1 - level)} width="76" height={98 * level} rx="8" fill="#2cbfe6" />
    </svg>
  );
}

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() { return this.state.broken ? this.props.fallback : this.props.children; }
}

export default function Stage({ view, share, onShare, children }: { view: View; share: number | null; onShare: (v: number) => void; children?: ReactNode }) {
  const drag = useRef<Drag>({ yaw: 0, held: false });
  const from = useRef({ x: 0, y: 0, yaw: 0, share: 0 });
  const [ready, setReady] = useState(false);
  const able = useSyncExternalStore(never, has3d, () => true);
  const flat = <FlatTank level={view.level} />;

  // Drag sideways to look around the model. While choosing the water level, drag up and down to move the water.
  const down = (e: PointerEvent<HTMLDivElement>) => {
    drag.current.held = true;
    from.current = { x: e.clientX, y: e.clientY, yaw: drag.current.yaw, share: share ?? 0 };
    if (share !== null) e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current.held) return;
    if (share !== null) onShare(from.current.share + (from.current.y - e.clientY) / (e.currentTarget.clientHeight * 0.34));
    else drag.current.yaw = Math.max(-0.85, Math.min(0.85, from.current.yaw - (e.clientX - from.current.x) * 0.006));
  };
  const up = () => { drag.current.held = false; };

  return (
    <div className={`stage ${share !== null ? 'lift' : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>
      <div className={`canvas ${ready ? 'ready' : ''}`} aria-hidden="true">
        {able ? <Guard fallback={flat}><Scene view={view} dragRef={drag} onReady={() => setReady(true)} /></Guard> : flat}
      </div>
      {children}
    </div>
  );
}
