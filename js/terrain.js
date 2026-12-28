import * as THREE from 'three';
import { smoothstep, mulberry32 } from './utils.js';
import { createPalm, createRock, createBush } from './props.js';

// Builds ONE island: a displaced, vertex-coloured terrain mesh (sand -> grass -> rock)
// plus palms, rocks and bushes. heightAt(x, z) is used for walking, ship collisions and cannonballs.
// cfg: { x, z, R, H, seed, palms, rocks, bushes }
export function createIsland(cfg, groundTex, colliders, avoid = []) {
  const { x: cx, z: cz, R, H, seed } = cfg;
  const rand = mulberry32(seed);
  const p1 = rand() * 6.28, p2 = rand() * 6.28, p3 = rand() * 6.28;

  // Irregular coastline: the radius changes with the angle.
  const coastRadius = (x, z) => {
    const a = Math.atan2(z - cz, x - cx);
    return R * (1 + 0.10 * Math.sin(3 * a + p1) + 0.06 * Math.sin(5 * a + p2));
  };

  // Height of the ground at any world position. Below 0 = under water.
  function heightAt(x, z) {
    const d = Math.hypot(x - cx, z - cz) / coastRadius(x, z);
    if (d >= 1) return -6;
    const t = 1 - d;
    const base = -1.2 + (H + 1.2) * smoothstep(0, 0.9, t);                 // hill shape
    const bumps = (Math.sin(x * 0.35 + p1) + Math.sin(z * 0.31 + p2) + Math.sin((x + z) * 0.17 + p3))
      * 0.4 * smoothstep(0.15, 0.5, t);                                    // small hills
    return base + bumps;
  }

  // ----- terrain mesh -----
  const size = 2 * R * 1.2;
  const seg = Math.ceil(size / 0.9);
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  geo.translate(cx, 0, cz);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  const colors = new Float32Array(pos.count * 3);
  const sand = new THREE.Color().setRGB(1.0, 0.95, 0.82, THREE.SRGBColorSpace);
  const wet = new THREE.Color().setRGB(0.55, 0.55, 0.45, THREE.SRGBColorSpace);
  const grassA = new THREE.Color().setRGB(0.42, 0.80, 0.30, THREE.SRGBColorSpace);
  const grassB = new THREE.Color().setRGB(0.28, 0.62, 0.22, THREE.SRGBColorSpace);
  const rock = new THREE.Color().setRGB(0.62, 0.60, 0.58, THREE.SRGBColorSpace);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    // colour by height: wet sand -> sand -> grass (two tones) -> rock
    c.copy(wet).lerp(sand, smoothstep(-0.8, 0.2, h));
    const grassMix = (Math.sin(x * 0.9) * Math.cos(z * 0.8) + 1) / 2;
    const grass = grassA.clone().lerp(grassB, grassMix);
    c.lerp(grass, smoothstep(0.7, 1.6, h));
    c.lerp(rock, smoothstep(H * 0.62, H * 0.85, h));
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    uv.setXY(i, uv.getX(i) * size / 8, uv.getY(i) * size / 8);  // tile the sand texture
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: groundTex }));
  mesh.receiveShadow = true;
  mesh.castShadow = true;

  const group = new THREE.Group();
  group.add(mesh);

  // ----- scatter props on the land -----
  const placed = [];
  function scatter(count, minH, maxH, spacing, make) {
    let n = 0, tries = 0;
    while (n < count && tries++ < count * 40) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * R * 0.85;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const h = heightAt(x, z);
      if (h < minH || h > maxH) continue;
      if (avoid.some(o => Math.hypot(x - o.x, z - o.z) < o.r)) continue;
      if (placed.some(p => Math.hypot(x - p.x, z - p.z) < spacing)) continue;
      placed.push({ x, z });
      make(x, h, z);
      n++;
    }
  }
  scatter(cfg.palms, 1.0, H * 0.65, 2.6, (x, h, z) => {
    const palm = createPalm(rand);
    palm.position.set(x, h - 0.1, z);
    palm.rotation.y = rand() * 6.28;
    palm.scale.setScalar(0.8 + rand() * 0.5);
    group.add(palm);
    colliders.push(palm.userData.trunk);       // the player can't walk through trunks
  });
  scatter(cfg.rocks, 0.6, H * 0.9, 3, (x, h, z) => {
    const rk = createRock(rand);
    rk.position.set(x, h + 0.2, z);
    group.add(rk);
    colliders.push(rk);
  });
  scatter(cfg.bushes, 0.9, H * 0.55, 1.8, (x, h, z) => {
    const b = createBush(rand);
    b.position.set(x, h + 0.15, z);
    group.add(b);
  });

  return { group, mesh, heightAt, center: { x: cx, z: cz }, R, cfg };
}
