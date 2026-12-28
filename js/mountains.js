import * as THREE from 'three';
import { smoothstep } from './utils.js';

// A ring of mountains that surrounds ALL the islands (the edge of the world).
// Ships cannot sail into it and cannonballs stop against it, because groundHeight() includes it.
export const MOUNTAIN_INNER = 165;
export const MOUNTAIN_OUTER = 340;

export function heightAtMountain(x, z) {
  const d = Math.hypot(x, z);
  if (d < MOUNTAIN_INNER - 0.01) return -6;
  const t = (d - MOUNTAIN_INNER) / (MOUNTAIN_OUTER - MOUNTAIN_INNER);
  const a = Math.atan2(z, x);
  // how tall the range is in this direction (varies around the circle)
  const amp = Math.max(16, 30 + 14 * Math.sin(a * 3 + 0.7) + 8 * Math.sin(a * 8 + 2.1) + 5 * Math.sin(a * 17));
  const rise = smoothstep(0, 0.45, t);                                   // beach -> foothills -> peaks
  const rugged = Math.sin(x * 0.045) * Math.sin(z * 0.05) * 6 + Math.sin(x * 0.11 + z * 0.09) * 3;
  const peaks = Math.pow(Math.abs(Math.sin(a * 11 + d * 0.04)), 3) * 12;  // sharp ridges
  return -1.2 + amp * Math.pow(rise, 1.2) + (rugged + peaks) * rise;
}

export function createMountains() {
  const geo = new THREE.RingGeometry(MOUNTAIN_INNER, MOUNTAIN_OUTER, 360, 70);
  geo.rotateX(-Math.PI / 2);                    // lay it flat (XZ plane)
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
  const sand = col(0.86, 0.78, 0.56), grass = col(0.30, 0.55, 0.24), forest = col(0.16, 0.36, 0.17);
  const rock = col(0.46, 0.44, 0.42), snow = col(0.95, 0.97, 1.0);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAtMountain(x, z);
    pos.setY(i, h);
    const n = (Math.sin(x * 0.2) * Math.cos(z * 0.23) + 1) / 2;           // colour variation
    c.copy(sand).lerp(grass, smoothstep(0.8, 3, h));
    c.lerp(forest, smoothstep(6, 14, h) * (0.6 + 0.4 * n));
    c.lerp(rock, smoothstep(16, 26, h));
    c.lerp(snow, smoothstep(34, 42, h + n * 4));
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  return { mesh, heightAt: heightAtMountain };
}
