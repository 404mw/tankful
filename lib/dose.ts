// Every number the app shows comes from this file. AI never changes any of it.
//
// Sources
//   At least 0.5 mg/L after 30 minutes, always below 5 mg/L: WHO chlorination guide
//   One 8.68 g tablet per 5,000 L gives 1 mg/L: Kersia (Aquatabs) brochure
//   Plain, unscented bleach only, under a year old, wait 30 minutes: US EPA
//   Household bleach is about 4% in Karachi: Dawn. 5% to 9% in the US: CDC

export const RULES = {
  stepMgPerL: 1, // one dose raises chlorine by about this much
  maxDoses: 2,
  whoTarget: 0.5, // free chlorine, 30 minutes after dosing
  whoLimit: 5,
  minPct: 4,
  maxPct: 9,
  minLitres: 200,
  maxLitres: 50000,
  litresPerGallon: 4.546, // imperial gallon, the one used in Pakistan
  litresPerCubicFoot: 28.317,
  minTabletMg: 500, // smaller tablets are made for buckets
  maxTabletStep: 1.5, // one tablet must not raise chlorine by more than this
  waitMinutes: 30,
} as const;

/** Milligrams of available chlorine in the two common tank tablets, by weight in grams. */
export const TABLET_SIZES: Record<string, number> = { '8.68': 5000, '1.67': 1000 };

export type Answer = 'yes' | 'no' | 'unsure' | null;
export type Kind = 'bleach' | 'tablet' | 'other';
export type Num = number | string;

export interface Tank {
  mode: 'gallons' | 'litres' | 'measure';
  shape: 'box' | 'round';
  gallons: Num;
  litres: Num;
  length: Num;
  width: Num;
  across: Num;
  depth: Num;
}

export interface Product {
  kind: Kind | null;
  pct: Num;
  tabletSize: string | null;
  tabletMg: Num;
  scented: Answer;
  old: Answer;
  forWater: Answer;
}

export type Refusal =
  | 'scented' | 'noStrength' | 'weak' | 'strong' | 'old' | 'unsure'
  | 'purpose' | 'tabletSmall' | 'tankSmall' | 'notChlorine';
export type VolumeProblem = 'volumeMissing' | 'volumeSmall' | 'volumeLarge';
type Result<R extends string> = { ok: true } | { ok: false; reason: R };

export interface Dose {
  ok: true;
  unit: 'ml' | 'tablet';
  amount: number;
  exact: number;
  mgNeeded: number;
  mgPer: number;
  mgPerL: number;
}

const positive = (n: number) => Number.isFinite(n) && n > 0;

export function volumeLitres(tank: Partial<Tank>): number | null {
  const n = (key: keyof Tank) => Number(tank[key]);
  if (tank.mode === 'gallons') return positive(n('gallons')) ? n('gallons') * RULES.litresPerGallon : null;
  if (tank.mode === 'litres') return positive(n('litres')) ? n('litres') : null;
  if (!positive(n('depth'))) return null;
  let base: number;
  if (tank.shape === 'round') {
    if (!positive(n('across'))) return null;
    base = Math.PI * (n('across') / 2) ** 2;
  } else {
    if (!positive(n('length')) || !positive(n('width'))) return null;
    base = n('length') * n('width');
  }
  return base * n('depth') * RULES.litresPerCubicFoot;
}

/** Only new water needs treating, so the dose is for a share of the tank. */
export function newWater(tankLitres: number | null, share: number): number | null {
  if (tankLitres === null || !positive(share)) return null;
  return tankLitres * Math.min(1, share);
}

export function checkVolume(litres: number | null): Result<VolumeProblem> {
  if (litres === null) return { ok: false, reason: 'volumeMissing' };
  if (litres < RULES.minLitres) return { ok: false, reason: 'volumeSmall' };
  if (litres > RULES.maxLitres) return { ok: false, reason: 'volumeLarge' };
  return { ok: true };
}

/** Anything the person is unsure about, or has not answered, is refused. */
export function checkProduct(product: Partial<Product>): Result<Refusal> {
  const refuse = (reason: Refusal) => ({ ok: false as const, reason });
  if (product.kind === 'bleach') {
    if (product.scented === 'yes') return refuse('scented');
    const pct = Number(product.pct);
    if (!positive(pct)) return refuse('noStrength');
    if (pct < RULES.minPct) return refuse('weak');
    if (pct > RULES.maxPct) return refuse('strong');
    if (product.old === 'yes') return refuse('old');
    if (product.scented !== 'no' || product.old !== 'no') return refuse('unsure');
    return { ok: true };
  }
  if (product.kind === 'tablet') {
    if (product.forWater === 'no') return refuse('purpose');
    const mg = Number(product.tabletMg);
    if (!positive(mg)) return refuse('noStrength');
    if (mg < RULES.minTabletMg) return refuse('tabletSmall');
    if (product.old === 'yes') return refuse('old');
    if (product.forWater !== 'yes' || product.old !== 'no') return refuse('unsure');
    return { ok: true };
  }
  return refuse('notChlorine');
}

/**
 * Checks the answers given so far, so a clear reason to refuse shows at once.
 * Questions not reached yet (null) count as fine here. checkProduct still refuses them at the end.
 */
export function checkSoFar(product: Partial<Product>): Result<Refusal> {
  if (!product.kind) return { ok: true };
  const strength = product.kind === 'bleach' ? product.pct : product.tabletMg;
  if (strength === '' || strength === undefined) {
    if (product.scented === 'yes') return { ok: false, reason: 'scented' };
    if (product.kind === 'tablet' && product.forWater === 'no') return { ok: false, reason: 'purpose' };
    if (product.old === 'yes') return { ok: false, reason: 'old' };
    if ([product.scented, product.old, product.forWater].includes('unsure')) return { ok: false, reason: 'unsure' };
    return product.kind === 'other' ? { ok: false, reason: 'notChlorine' } : { ok: true };
  }
  return checkProduct({ ...product, scented: product.scented ?? 'no', old: product.old ?? 'no', forWater: product.forWater ?? 'yes' });
}

/** Round to an amount a person can measure at home. */
export function roundMl(ml: number): number {
  const to = ml >= 500 ? 10 : ml >= 50 ? 5 : 1;
  return Math.max(1, Math.round(ml / to) * to);
}

/** The least water one tablet may go into. Shown before the person picks a size, so it is never a late surprise. */
export function leastWater(tabletMg: Num): number {
  const mg = Number(tabletMg);
  return positive(mg) ? Math.ceil(mg / RULES.maxTabletStep / 10) * 10 : 0;
}

/** One dose. The second dose, if needed, is always the same amount. */
export function doseStep(
  litres: number | null,
  product: Partial<Product>,
): Dose | { ok: false; reason: Refusal | VolumeProblem } {
  const volume = checkVolume(litres);
  if (!volume.ok) return volume;
  const check = checkProduct(product);
  if (!check.ok) return check;
  const water = litres as number;
  const mgNeeded = water * RULES.stepMgPerL;

  if (product.kind === 'bleach') {
    const mgPer = Number(product.pct) * 10; // 1% is 10 mg in each mL
    const exact = mgNeeded / mgPer;
    const amount = roundMl(exact);
    return { ok: true, unit: 'ml', amount, exact, mgNeeded, mgPer, mgPerL: (amount * mgPer) / water };
  }

  const mg = Number(product.tabletMg);
  if (mg / water > RULES.maxTabletStep) return { ok: false, reason: 'tankSmall' };
  const exact = mgNeeded / mg;
  const amount = Math.max(1, Math.round(exact));
  return { ok: true, unit: 'tablet', amount, exact, mgNeeded, mgPer: mg, mgPerL: (amount * mg) / water };
}

/* Test strips
   The person matches the free chlorine pad to the chart on their own pack and picks the number.
   The app never judges a colour itself, because every brand uses different ones. */

/** Numbers commonly printed on strip charts, in mg/L (the same as ppm). */
export const STRIP_STOPS = [0, 0.2, 0.5, 1, 2, 3, 5, 10] as const;
export type StripLevel = 'low' | 'enough' | 'high';

export function stripLevel(mgPerL: number): StripLevel {
  if (!Number.isFinite(mgPerL) || mgPerL < 0) throw new RangeError('A strip reading must be zero or more');
  if (mgPerL >= RULES.whoLimit) return 'high';
  return mgPerL >= RULES.whoTarget ? 'enough' : 'low';
}

export type NextStep = 'dose' | 'nothing' | 'done' | 'clean' | 'high';

/** What to do after a water check, by smell or by strip. One rule for both. */
export function afterCheck(level: StripLevel, dosesGiven: number): NextStep {
  if (level === 'high') return 'high';
  if (level === 'enough') return dosesGiven ? 'done' : 'nothing';
  return dosesGiven < RULES.maxDoses ? 'dose' : 'clean';
}

/** Neighbourhood alert: enough homes reported new water in the last 24 hours. */
export const ALERT = { homes: 5, hours: 24 } as const;
export function areaAlert(reportTimes: number[], now = Date.now()) {
  const since = now - ALERT.hours * 3600e3;
  const homes = reportTimes.filter((t) => t > since && t <= now).length;
  return { homes, alert: homes >= ALERT.homes, needed: Math.max(0, ALERT.homes - homes) };
}
