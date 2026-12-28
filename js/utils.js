// Small helper functions shared by all modules.

// Seeded random number generator: same seed -> same islands every run.
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Height of the sea surface at a WORLD position (same formula the water mesh uses),
// so ships can bob exactly with the waves.
export function waveY(x, z, t) {
  return Math.sin(x * 0.3 + t) * 0.15 + Math.cos(z * 0.4 - t * 0.8) * 0.15;
}

// Shortest signed difference between two angles (radians).
export function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}
