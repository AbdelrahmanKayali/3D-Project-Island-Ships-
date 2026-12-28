import * as THREE from 'three';

// ---------- shared materials (re-used by every tree/rock to keep things fast) ----------
const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8B5A2B });
const leafMat = new THREE.MeshLambertMaterial({ color: 0x2E9B35, side: THREE.DoubleSide });
const rockMat = new THREE.MeshLambertMaterial({ color: 0x7d7d7d, flatShading: true });
const bushMat = new THREE.MeshLambertMaterial({ color: 0x3f8f3a, flatShading: true });
const coconutMat = new THREE.MeshLambertMaterial({ color: 0x4b3320 });
export const goldMat = new THREE.MeshPhongMaterial({ color: 0xFFC83D, emissive: 0x442800, shininess: 140 });

// Palm tree: trunk (CylinderGeometry) + 7 drooping leaves (BoxGeometry).
// The trunk is returned in userData so it can be used as a collider.
export function createPalm(rand) {
  const g = new THREE.Group();
  const h = 3.4 + rand() * 1.8;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, h, 7), trunkMat);
  trunk.position.y = h / 2;
  trunk.castShadow = true;
  g.add(trunk);

  const leaves = 7;
  for (let i = 0; i < leaves; i++) {
    const pivot = new THREE.Group();
    pivot.position.y = h;
    pivot.rotation.y = (i / leaves) * Math.PI * 2;
    const tilt = new THREE.Group();
    tilt.rotation.z = -0.5;                   // droop outwards
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.6), leafMat);
    leaf.position.x = 1.3;
    leaf.castShadow = true;
    tilt.add(leaf);
    pivot.add(tilt);
    g.add(pivot);
  }
  for (let i = 0; i < 2; i++) {               // coconuts
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), coconutMat);
    c.position.set(0.2 * (i ? 1 : -1), h - 0.15, 0.15);
    g.add(c);
  }
  g.userData.trunk = trunk;
  return g;
}

export function createRock(rand) {
  const r = 0.6 + rand() * 1.0;
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
  rock.scale.set(1.2, 0.75, 1);
  rock.rotation.set(rand() * 3, rand() * 3, 0);
  rock.castShadow = true;
  rock.receiveShadow = true;
  return rock;
}

export function createBush(rand) {
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + rand() * 0.4, 0), bushMat);
  b.scale.y = 0.7;
  b.castShadow = true;
  return b;
}

// A flat gold coin that stands upright (so spinning it around Y looks like a collectible).
export function createCoin() {
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 18), goldMat);
  coin.rotation.x = Math.PI / 2;
  const holder = new THREE.Group();           // spin the holder, not the tilted coin
  holder.add(coin);
  coin.castShadow = true;
  return holder;
}

// The pirate treasure chest: body + hinged lid + hidden pile of coins + golden light.
export function createChest(woodTex) {
  const chest = new THREE.Group();
  const woodMat = new THREE.MeshPhongMaterial({ color: 0x8B5A2B, map: woodTex, shininess: 25 });
  const bandMat = new THREE.MeshPhongMaterial({ color: 0xFFD700, shininess: 120 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.9), woodMat);
  body.position.y = 0.4;
  const bandA = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.84, 0.94), bandMat);
  bandA.position.set(-0.45, 0.4, 0);
  const bandB = bandA.clone(); bandB.position.x = 0.45;

  // The lid hinges on its back edge: rotate the pivot to open it.
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.8, -0.45);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 0.9), woodMat.clone());
  lid.position.set(0, 0.15, 0.45);
  const lidBand = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.08, 0.2), bandMat);
  lidBand.position.set(0, 0.3, 0.45);
  lidPivot.add(lid, lidBand);

  // Pile of coins, only visible once the chest is open.
  const pile = new THREE.Group();
  for (let i = 0; i < 28; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 12), goldMat);
    c.position.set((Math.random() - 0.5) * 1.1, 0.82 + Math.random() * 0.22, (Math.random() - 0.5) * 0.6);
    c.rotation.set((Math.random() - 0.5) * 0.8, Math.random() * 3, (Math.random() - 0.5) * 0.8);
    pile.add(c);
  }
  pile.visible = false;

  const light = new THREE.PointLight(0xFFD27A, 8, 22);
  light.position.set(0, 1.4, 0);

  // Tall golden beam so the treasure can be spotted from the sea.
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.9, 70, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xFFD27A, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })
  );
  beam.position.y = 35;

  [body, bandA, bandB, lid].forEach(m => { m.castShadow = true; m.receiveShadow = true; });
  chest.add(body, bandA, bandB, lidPivot, pile, light, beam);
  chest.userData = { body, lid, lidPivot, pile, light, beam, parts: [body, lid], opened: false };
  return chest;
}

// A simple wooden pier next to the docked ship.
export function createPier(woodTex) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhongMaterial({ color: 0xA9743F, map: woodTex, shininess: 10 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.25, 9), mat);
  deck.castShadow = deck.receiveShadow = true;
  g.add(deck);
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2, 6), mat);
      post.position.set(s * 1.0, -0.8, -3.6 + i * 2.4);
      post.castShadow = true;
      g.add(post);
    }
  }
  return g;
}

// Sky dome. Its vertex colours are rewritten every frame by DayNight. It follows the camera.
export function createSky() {
  const geo = new THREE.SphereGeometry(450, 24, 16);
  const pos = geo.attributes.position;
  const k = new Float32Array(pos.count);                       // 0 at the horizon -> 1 at the zenith
  for (let i = 0; i < pos.count; i++) k[i] = Math.pow(Math.max(0, pos.getY(i) / 450), 0.6);
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));
  const sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  sky.renderOrder = -1;
  sky.userData.k = k;
  return sky;
}

// Random stars on the upper half of the sky (only visible at night).
export function createStars(rand) {
  const n = 700, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, y = 0.05 + rand() * 0.95, r = Math.sqrt(1 - y * y) * 420;
    arr.set([Math.cos(a) * r, y * 420, Math.sin(a) * r], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false }));
  stars.frustumCulled = false;
  return stars;
}

// A few drifting clouds made from flattened white spheres.
export function createClouds(rand) {
  const clouds = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, fog: false, toneMapped: false });
  clouds.userData.mat = mat;
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 3);
    for (let j = 0; j < puffs; j++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(7 + rand() * 6, 10, 8), mat);
      p.position.set(j * 9 - puffs * 4, rand() * 3, rand() * 6);
      p.scale.y = 0.5;
      c.add(p);
    }
    c.position.set((rand() - 0.5) * 520, 70 + rand() * 25, (rand() - 0.5) * 520);
    clouds.add(c);
  }
  return clouds;
}
