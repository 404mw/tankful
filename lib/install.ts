'use client';

import { useSyncExternalStore } from 'react';

// Adding the app to the home screen. Android offers a prompt. iPhones only have the Share menu.
type Prompt = Event & { prompt: () => Promise<void> };
let prompt: Prompt | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e as Prompt; tell(); });
  window.addEventListener('appinstalled', () => { prompt = null; tell(); });
}

function way(): 'prompt' | 'ios' | null {
  if (matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone) return null;
  if (prompt) return 'prompt';
  return /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : null;
}
export const useInstall = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, way, () => null);
export async function install() {
  await prompt?.prompt();
  prompt = null;
  tell();
}
