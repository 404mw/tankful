// Turns a label photo into plain facts. Gemini does the reading on the server (app/api/read-label).
import type { Answer, Product } from './dose.ts';

/** The photo button uses a demo photo. Set NEXT_PUBLIC_REAL_CAMERA=1 to open the phone's camera instead. */
export const REAL_CAMERA = process.env.NEXT_PUBLIC_REAL_CAMERA === '1';

export const LABEL_KINDS = ['chlorine_bleach', 'water_tablet', 'other_tablet', 'other_cleaner', 'unclear'] as const;

export interface Reading {
  kind: (typeof LABEL_KINDS)[number];
  product_name: string | null;
  strength_percent: number | null;
  tablet_grams: number | null;
  available_chlorine_mg: number | null;
  for_drinking_water: boolean | null;
  scented: boolean | null;
  added_cleaner: boolean | null;
}

const unknown: Omit<Reading, 'kind' | 'product_name'> = {
  strength_percent: null, tablet_grams: null, available_chlorine_mg: null, for_drinking_water: null, scented: null, added_cleaner: null,
};

/** Demo photos, in the order the button uses them. The products are made up. */
export const DEMOS = [
  { src: '/samples/plain.jpg', saved: { ...unknown, kind: 'chlorine_bleach', product_name: 'Saadha', strength_percent: 5, scented: false, added_cleaner: false } },
  { src: '/samples/scented.jpg', saved: { ...unknown, kind: 'other_cleaner', product_name: 'Phool', strength_percent: 3, scented: true, added_cleaner: true } },
  { src: '/samples/tablet.jpg', saved: { ...unknown, kind: 'water_tablet', product_name: 'Aabtab', tablet_grams: 8.68, available_chlorine_mg: 5000, for_drinking_water: true } },
] as const satisfies readonly { src: string; saved: Reading }[];
export type Demo = (typeof DEMOS)[number];

/** Anything the model returns is reduced to these exact types before the app sees it. */
export function cleanReading(raw: unknown): Reading {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
  const bool = (v: unknown) => (typeof v === 'boolean' ? v : null);
  return {
    kind: LABEL_KINDS.find((k) => k === r.kind) ?? 'unclear',
    product_name: typeof r.product_name === 'string' ? r.product_name.trim().slice(0, 60) || null : null,
    strength_percent: num(r.strength_percent),
    tablet_grams: num(r.tablet_grams),
    available_chlorine_mg: num(r.available_chlorine_mg),
    for_drinking_water: bool(r.for_drinking_water),
    scented: bool(r.scented),
    added_cleaner: bool(r.added_cleaner),
  };
}

/** Phone photos are large. 1,400 pixels is plenty to read a label. */
async function shrink(blob: Blob): Promise<string> {
  const image = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const scale = Math.min(1, 1400 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.86).split(',')[1];
}

async function askServer(blob: Blob, ms: number): Promise<Reading> {
  const res = await fetch('/api/read-label', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: await shrink(blob) }),
    signal: AbortSignal.timeout(ms),
  });
  if (!res.ok) throw new Error(`label reader ${res.status}`);
  return cleanReading((await res.json()).reading);
}

/**
 * A demo photo falls back to its saved reading, and the app says so on screen.
 * A real photo never does: the person is asked to type the details in.
 */
export async function readLabel(blob: Blob, demo: Demo | null): Promise<{ reading: Reading; saved: boolean }> {
  try {
    return { reading: await askServer(blob, demo ? 10000 : 20000), saved: false };
  } catch (error) {
    if (demo) return { reading: demo.saved, saved: true };
    throw error;
  }
}

export const blankProduct = (): Product => ({ kind: null, pct: '', tabletSize: null, tabletMg: '', scented: null, old: null, forWater: null });

/**
 * What the reading means for the questions in the form. null = the person must answer.
 * A demo photo may refuse a product, but it never answers a safety question for a real bottle.
 */
export function toProduct(r: Reading, demo = false): Product {
  const mixed = Boolean(r.scented || r.added_cleaner);
  const known = r.scented === false && r.added_cleaner === false;
  const scented: Answer = mixed ? 'yes' : known && !demo ? 'no' : null;
  const product = { ...blankProduct(), scented };
  if (r.kind === 'chlorine_bleach') product.kind = 'bleach';
  else if (r.kind === 'other_cleaner') product.kind = mixed ? 'bleach' : 'other';
  else if (r.kind === 'water_tablet' || r.kind === 'other_tablet') {
    product.kind = 'tablet';
    product.forWater = r.for_drinking_water ? (demo ? null : 'yes') : 'no';
  }
  return product;
}
