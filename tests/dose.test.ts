import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  RULES, STRIP_STOPS, afterCheck, areaAlert, checkProduct, checkSoFar, checkVolume, doseStep, leastWater, newWater, stripLevel, volumeLitres,
  type Product,
} from '../lib/dose.ts';

const bleach = (pct: number, extra: Partial<Product> = {}): Partial<Product> => ({ kind: 'bleach', pct, scented: 'no', old: 'no', ...extra });
const tablet = (tabletMg: number, extra: Partial<Product> = {}): Partial<Product> => ({ kind: 'tablet', tabletMg, forWater: 'yes', old: 'no', ...extra });
const amount = (litres: number, p: Partial<Product>) => {
  const d = doseStep(litres, p);
  return d.ok ? d.amount : d.reason;
};

test('volume: gallons, litres and measured tanks', () => {
  assert.equal(Math.round(volumeLitres({ mode: 'gallons', gallons: 1000 })!), 4546);
  assert.equal(volumeLitres({ mode: 'litres', litres: '3000' }), 3000);
  assert.equal(Math.round(volumeLitres({ mode: 'measure', shape: 'box', length: 10, width: 10, depth: 10 })!), 28317);
  assert.equal(Math.round(volumeLitres({ mode: 'measure', shape: 'round', across: 4, depth: 5 })!), 1779);
  assert.equal(volumeLitres({ mode: 'measure', shape: 'box', length: 10, width: 10, depth: '' }), null);
});

test('volume limits', () => {
  assert.deepEqual(checkVolume(null), { ok: false, reason: 'volumeMissing' });
  assert.deepEqual(checkVolume(199), { ok: false, reason: 'volumeSmall' });
  assert.deepEqual(checkVolume(50001), { ok: false, reason: 'volumeLarge' });
  assert.equal(checkVolume(200).ok, true);
  assert.equal(checkVolume(50000).ok, true);
});

test('bleach doses match the table in the project brief', () => {
  const table: [number, number, number][] = [[1000, 25, 20], [3000, 75, 60], [5000, 125, 100], [10000, 250, 200], [28300, 710, 570]];
  for (const [litres, four, five] of table) {
    assert.equal(amount(litres, bleach(4)), four);
    assert.equal(amount(litres, bleach(5)), five);
  }
});

test('tablet doses match the table in the project brief', () => {
  const table: [number, number | string, number][] = [[1000, 'tankSmall', 1], [3000, 'tankSmall', 3], [5000, 1, 5], [10000, 2, 10], [28300, 6, 28]];
  for (const [litres, big, small] of table) {
    assert.equal(amount(litres, tablet(5000)), big);
    assert.equal(amount(litres, tablet(1000)), small);
  }
});

test('unsafe or unclear products are refused', () => {
  const reason = (p: Partial<Product>) => { const r = checkProduct(p); return r.ok ? null : r.reason; };
  assert.equal(reason(bleach(5, { scented: 'yes' })), 'scented');
  assert.equal(reason(bleach(3)), 'weak');
  assert.equal(reason(bleach(12)), 'strong');
  assert.equal(reason(bleach(NaN)), 'noStrength');
  assert.equal(reason(bleach(5, { old: 'yes' })), 'old');
  assert.equal(reason(bleach(5, { old: 'unsure' })), 'unsure');
  assert.equal(reason(bleach(5, { scented: null })), 'unsure');
  assert.equal(reason(tablet(5000, { forWater: 'no' })), 'purpose');
  assert.equal(reason(tablet(5000, { forWater: 'unsure' })), 'unsure');
  assert.equal(reason(tablet(33)), 'tabletSmall');
  assert.equal(reason({ kind: 'other' }), 'notChlorine');
  assert.equal(reason({}), 'notChlorine');
});

test('only new water is dosed', () => {
  assert.equal(newWater(5000, 1), 5000);
  assert.equal(newWater(5000, 0.5), 2500);
  assert.equal(newWater(5000, 1.4), 5000); // never more than the tank holds
  assert.equal(newWater(5000, 0), null);
  assert.equal(newWater(null, 1), null);
  assert.equal(amount(newWater(5000, 0.5)!, bleach(5)), 50);
  assert.deepEqual(checkVolume(newWater(1000, 0.1)), { ok: false, reason: 'volumeSmall' });
});

test('a clear problem is refused as soon as it is known', () => {
  const reason = (p: Partial<Product>) => { const r = checkSoFar(p); return r.ok ? null : r.reason; };
  const blank = { pct: '', tabletMg: '', scented: null, old: null, forWater: null } as const;
  assert.equal(reason({ ...blank, kind: null }), null);
  assert.equal(reason({ ...blank, kind: 'other' }), 'notChlorine');
  assert.equal(reason({ ...blank, kind: 'bleach' }), null);
  assert.equal(reason({ ...blank, kind: 'bleach', scented: 'yes' }), 'scented');
  assert.equal(reason({ ...blank, kind: 'bleach', pct: 5 }), null);
  assert.equal(reason({ ...blank, kind: 'bleach', pct: 12 }), 'strong');
  assert.equal(reason({ ...blank, kind: 'bleach', pct: 5, scented: 'unsure' }), 'unsure');
  assert.equal(reason({ ...blank, kind: 'tablet', forWater: 'no' }), 'purpose');
  assert.equal(reason({ ...blank, kind: 'tablet', tabletMg: 33 }), 'tabletSmall');
  assert.equal(reason({ ...blank, kind: 'bleach', old: 'yes' }), 'old');
  assert.equal(reason({ ...blank, kind: 'tablet', old: 'unsure' }), 'unsure');
  // Passing so far is not the same as passing: the final check still needs every answer
  assert.equal(checkProduct({ ...blank, kind: 'bleach', pct: 5 }).ok, false);
});

test('the least water for a tablet matches the dose rule', () => {
  for (const mg of [500, 1000, 5000]) {
    const least = leastWater(mg), tablet = { kind: 'tablet', tabletMg: mg, old: 'no', forWater: 'yes' } as const;
    assert.equal(doseStep(Math.max(least, 200), tablet).ok, true);
    if (least > 220) assert.deepEqual(doseStep(least - 20, tablet), { ok: false, reason: 'tankSmall' });
  }
  assert.equal(leastWater(5000), 3340);
  assert.equal(leastWater(''), 0);
});

test('strip readings use the WHO target and limit', () => {
  assert.deepEqual(STRIP_STOPS.map(stripLevel), ['low', 'low', 'enough', 'enough', 'enough', 'enough', 'high', 'high']);
  assert.equal(stripLevel(0.49), 'low');
  assert.equal(stripLevel(4.99), 'enough');
  assert.throws(() => stripLevel(NaN));
  assert.throws(() => stripLevel(-1));
});

test('what happens after a water check', () => {
  assert.equal(afterCheck('low', 0), 'dose');
  assert.equal(afterCheck('low', 1), 'dose');
  assert.equal(afterCheck('low', 2), 'clean'); // never a third dose
  assert.equal(afterCheck('enough', 0), 'nothing');
  assert.equal(afterCheck('enough', 1), 'done');
  for (const doses of [0, 1, 2]) assert.equal(afterCheck('high', doses), 'high');
});

test('two doses stay under the WHO limit, even from the highest reading that still allows a dose', () => {
  for (let litres = RULES.minLitres; litres <= RULES.maxLitres; litres += 137) {
    for (const p of [bleach(4), bleach(5.25), bleach(9), tablet(500), tablet(1000), tablet(5000)]) {
      const d = doseStep(litres, p);
      if (d.ok) assert.ok(RULES.whoTarget + RULES.maxDoses * d.mgPerL < RULES.whoLimit, `${litres} L, ${JSON.stringify(p)}`);
    }
  }
});

test('area alert needs five homes within 24 hours', () => {
  const now = 1e12;
  const ago = (h: number) => now - h * 3600e3;
  assert.deepEqual(areaAlert([1, 2, 3, 4].map(ago), now), { homes: 4, alert: false, needed: 1 });
  assert.equal(areaAlert([1, 2, 3, 4, 5].map(ago), now).alert, true);
  assert.equal(areaAlert([1, 2, 3, 4, 25].map(ago), now).alert, false);
});
