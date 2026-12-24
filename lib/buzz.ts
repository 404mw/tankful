/** A small tap you can feel, on phones that support it. */
export function buzz(pattern: number | number[] = 8) {
  try { navigator.vibrate?.(pattern); } catch { /* not allowed before the first touch */ }
}
