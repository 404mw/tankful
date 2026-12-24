import { STRIP_STOPS } from './dose';

// Example shades for the picker and the 3D strip. Real charts differ by brand, and the app says so.
const SHADES = ['#fffaf3', '#fbe3ea', '#f7c3d5', '#ef97b8', '#e2669a', '#cf3f82', '#ab2169', '#77114b'];
export const STRIP_COLORS = new Map<number, string>(STRIP_STOPS.map((n, i) => [n, SHADES[i]]));
