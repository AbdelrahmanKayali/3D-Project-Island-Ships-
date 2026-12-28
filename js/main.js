// ======================================================================
//  Pirate Island Adventure  -  CSCI452 Computer Graphics, Phase 2
//  Walk the start island (first person) -> board a ship -> fight pirate
//  ships -> land on the main island -> find the pirate coin treasure.
// ======================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mulberry32, clamp, waveY } from './utils.js';
import { createWater, animateWater } from './water.js';
import { createIsland } from './terrain.js';
import { createShip } from './ship.js';
import { createChest, createCoin, createPier, createSky, createStars, createClouds } from './props.js';
import { createMountains } from './mountains.js';
import { DayNight } from './daynight.js';
import { Combat } from './combat.js';
import { EnemyShip } from './enemies.js';
import * as HUD from './hud.js';

// ---------------------------------------------------------------- settings
const EYE_HEIGHT = 1.7;
const COLLISION_DISTANCE = 0.9;     // like the lab: how close before the ray blocks us
const WALK_SPEED = 6, SPRINT_SPEED = 10;
const SEA_COLOR = 0xBFE3F5;

// ---------------------------------------------------------------- scene, camera, renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(SEA_COLOR);
scene.fog = new THREE.Fog(SEA_COLOR, 70, 320);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.rotation.order = 'YXZ';                      // yaw (turn) then pitch (look up/down)

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;                  // shadows on the renderer
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;   // more natural brightness range
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

// OrbitControls = "free camera" mode (press C). Disabled during normal play.
const controls = new OrbitControls(camera, renderer.domElement);
controls.enabled = false;

// ---------------------------------------------------------------- lights
// Intensities are driven by the day/night cycle (see daynight.js).
const ambient = new THREE.AmbientLight(0xffffff, 0.4);
const hemi = new THREE.HemisphereLight(0xa9d8ff, 0x5a7a4a, 1.2);
const sun = new THREE.DirectionalLight(0xfff0d0, 3);          // casts the shadows
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 300 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.05;
const moon = new THREE.DirectionalLight(0x9fb4ff, 0);         // soft blue moonlight, no shadows
scene.add(ambient, hemi, sun, sun.target, moon, moon.target);
moon.target.position.set(0, 0, 0);

// ---------------------------------------------------------------- sky, sun, moon, stars, sea, mountains
const sky = createSky();
const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(18, 16, 16), new THREE.MeshBasicMaterial({ color: 0xFFF3B0, fog: false, toneMapped: false }));
const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 16), new THREE.MeshBasicMaterial({ color: 0xE8EEFF, fog: false, toneMapped: false }));
const stars = createStars(mulberry32(8));
sky.add(sunDisc, moonDisc, stars);
scene.add(sky);
const clouds = createClouds(mulberry32(5));
scene.add(clouds);
const water = createWater();
scene.add(water);
const mountains = createMountains();     // ring of mountains around all the islands
scene.add(mountains.mesh);

const dayNight = new DayNight({ scene, sky, sunDisc, moonDisc, stars, ambient, hemi, sun, moon, water, clouds });

// ---------------------------------------------------------------- textures
const loader = new THREE.TextureLoader();
function loadTex(path) {
  const t = loader.load(path);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const sandTex = loadTex('assets/sand.png');   // external PNG #1 (terrain)
const woodTex = loadTex('assets/wood.png');   // external PNG #2 (ships, pier, chest)

// ---------------------------------------------------------------- islands
const colliders = [];     // things the walking player cannot pass through (trunks, rocks, chest)
const islands = [];

// Chest position on the main island (decided first so trees leave it clear).
const MAIN_R = 34;
const chestAngle = 0.6, chestDist = MAIN_R * 0.30;
const chestXZ = { x: Math.cos(chestAngle) * chestDist, z: Math.sin(chestAngle) * chestDist };

const main = createIsland({ x: 0, z: 0, R: MAIN_R, H: 10, seed: 11, palms: 26, rocks: 9, bushes: 22 },
  sandTex, colliders, [{ x: chestXZ.x, z: chestXZ.z, r: 4 }]);
islands.push(main);

// Ring of islands around the main one. Index 0 is the START island (angle 90deg).
const ring = [
  { ang: 90, R: 26, H: 7, seed: 21 }, { ang: 18, R: 22, H: 8, seed: 22 }, { ang: -54, R: 24, H: 6, seed: 23 },
  { ang: -126, R: 20, H: 9, seed: 24 }, { ang: 162, R: 23, H: 7, seed: 25 },
];
const RING_RADIUS = 100;
const startCenter = { x: Math.cos(Math.PI / 2) * RING_RADIUS, z: Math.sin(Math.PI / 2) * RING_RADIUS };
const awayDir = new THREE.Vector3(startCenter.x, 0, startCenter.z).normalize();   // away from main island
const spawnXZ = { x: startCenter.x + awayDir.x * ring[0].R * 0.45, z: startCenter.z + awayDir.z * ring[0].R * 0.45 };

ring.forEach((r, i) => {
  const a = THREE.MathUtils.degToRad(r.ang);
  const cx = Math.cos(a) * RING_RADIUS, cz = Math.sin(a) * RING_RADIUS;
  const isl = createIsland({ x: cx, z: cz, R: r.R, H: r.H, seed: r.seed, palms: 13, rocks: 5, bushes: 12 },
    sandTex, colliders, i === 0 ? [{ x: spawnXZ.x, z: spawnXZ.z, r: 3.5 }] : []);
  islands.push(isl);
});
const startIsland = islands[1];
islands.forEach(i => scene.add(i.group));

// Highest ground at a world position (all islands). Below 0 means water.
function groundHeight(x, z) {
  let h = -6;
  for (const isl of islands) {
    const dx = x - isl.center.x, dz = z - isl.center.z;
    const lim = isl.R * 1.3;
    if (dx * dx + dz * dz > lim * lim) continue;
    h = Math.max(h, isl.heightAt(x, z));
  }
  if (x * x + z * z > 160 * 160) h = Math.max(h, mountains.heightAt(x, z));   // mountain wall
  return h;
}

// ---------------------------------------------------------------- treasure chest + coins
const chest = createChest(woodTex);
chest.position.set(chestXZ.x, groundHeight(chestXZ.x, chestXZ.z) - 0.05, chestXZ.z);
chest.rotation.y = -0.8;
scene.add(chest);
colliders.push(chest.userData.body);

const coins = [];
{
  const rand = mulberry32(99);
  let tries = 0;
  while (coins.length < 12 && tries++ < 500) {
    const a = rand() * Math.PI * 2, r = 6 + rand() * (MAIN_R * 0.55);
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = groundHeight(x, z);
    if (h < 1.3) continue;
    const coin = createCoin();
    coin.position.set(x, h + 1.1, z);
    scene.add(coin);
    coins.push({ obj: coin, taken: false });
  }
}
let coinsTaken = 0;

// ---------------------------------------------------------------- player ship + pier
const playerShip = createShip({ hullColor: 0xB07A44, sailColor: 0xF5F0E0, enemy: false }, woodTex);
const P = { h: 0, speed: 0, hp: 100 };        // ship state: heading, speed, health
{
  const toMain = awayDir.clone().negate();
  // find the shoreline along the line from the start island centre towards the main island
  let coastR = 0;
  while (coastR < 80 && startIsland.heightAt(startIsland.center.x + toMain.x * coastR, startIsland.center.z + toMain.z * coastR) > 0.3) coastR += 0.25;
  const perp = new THREE.Vector3(-toMain.z, 0, toMain.x);

  const pier = createPier(woodTex);
  pier.position.set(startIsland.center.x + toMain.x * (coastR + 2), 0.6, startIsland.center.z + toMain.z * (coastR + 2));
  pier.rotation.y = Math.atan2(toMain.x, toMain.z);
  scene.add(pier);

  const dock = new THREE.Vector3(
    startIsland.center.x + toMain.x * (coastR + 8.5) + perp.x * 3.5, 0,
    startIsland.center.z + toMain.z * (coastR + 8.5) + perp.z * 3.5);
  playerShip.position.copy(dock);
  P.h = Math.atan2(-toMain.z, toMain.x);      // heading towards the main island
  playerShip.rotation.y = P.h;
}
const lanternLight = new THREE.PointLight(0xFFB070, 0, 30);   // glows at night
lanternLight.position.set(-1.8, 2.8, 0);
playerShip.add(lanternLight);
scene.add(playerShip);

// ---------------------------------------------------------------- enemy ships
const enemies = [];
[[46, 0], [52, 2.1], [58, 4.2]].forEach(([r, a]) => {
  const s = createShip({ hullColor: 0x333333, sailColor: 0x1a1a1a, enemy: true }, woodTex);
  scene.add(s);
  enemies.push(new EnemyShip(s, r, a));
});
const combat = new Combat(scene);
let sunk = 0;

// Ships can't sail onto land: test the centre, bow and stern against the terrain height.
function shipBlocked(x, z, h) {
  const fx = Math.cos(h), fz = -Math.sin(h);
  return groundHeight(x, z) > -0.45 || groundHeight(x + fx * 3.8, z + fz * 3.8) > -0.45 || groundHeight(x - fx * 3.2, z - fz * 3.2) > -0.45;
}

// ---------------------------------------------------------------- game state
let state = 'menu';            // menu | walk | sail | won | lost
let freeCam = false, locked = false, hasBoarded = false;
let yaw = 0, pitch = 0;
const pos = new THREE.Vector3(spawnXZ.x, groundHeight(spawnXZ.x, spawnXZ.z), spawnXZ.z);   // player's feet
yaw = Math.atan2(awayDir.x, awayDir.z);   // face the island centre: forward = -awayDir
let fireCooldown = 0, shake = 0, bob = 0, time = 0;
const keys = {};
let saved = null;

// ---------------------------------------------------------------- input
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyC') toggleFreeCam();
  if (e.code === 'KeyT') dayNight.skip(0.125);     // jump 3 hours ahead
  if (e.code === 'Space') playerFire();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
document.addEventListener('mousemove', e => {
  if (!locked || freeCam) return;
  yaw -= e.movementX * 0.0022;
  pitch = clamp(pitch - e.movementY * 0.0022, -1.4, 1.4);
});
renderer.domElement.addEventListener('mousedown', e => {
  if (e.button === 0 && locked) playerFire();
});

function lockPointer() {
  const p = renderer.domElement.requestPointerLock();
  if (p && p.catch) p.catch(() => {});
}
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === renderer.domElement;
  if (locked) HUD.hideOverlay();
  else if (!freeCam && (state === 'walk' || state === 'sail')) {
    HUD.showOverlay('Paused', '<p>Click the button (or press Esc again) to continue.</p>', 'Resume');
  }
});
document.getElementById('ovBtn').addEventListener('click', () => {
  if (state === 'won' || state === 'lost') { location.reload(); return; }
  if (state === 'menu') { state = 'walk'; refreshObjective(); }
  lockPointer();
});

// C = switch between first person and the OrbitControls free camera.
function toggleFreeCam() {
  if (state === 'menu') return;
  freeCam = !freeCam;
  if (freeCam) {
    saved = camera.position.clone();
    document.exitPointerLock();
    HUD.hideOverlay();
    controls.enabled = true;
    camera.position.set(0, 130, 190);
    controls.target.set(0, 0, 0);
    controls.update();
    HUD.setMode('FREE CAMERA (C to return)');
  } else {
    controls.enabled = false;
    camera.position.copy(saved);
    camera.rotation.set(pitch, yaw, 0);
    HUD.setMode(state === 'sail' ? 'SAILING' : 'ON FOOT');
    if (state === 'walk' || state === 'sail') HUD.showOverlay('Back to the game', '<p>Click to continue.</p>', 'Resume');
  }
}

// ---------------------------------------------------------------- helpers
const forwardVec = () => new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
const rightVec = () => new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
const walkRay = new THREE.Raycaster();
const hoverRay = new THREE.Raycaster();
const CENTER = new THREE.Vector2(0, 0);

// Collision exactly like the lab: shoot a ray in the movement direction and stop if something is close.
function rayBlocked(dir) {
  walkRay.set(new THREE.Vector3(pos.x, pos.y + 0.8, pos.z), dir);
  walkRay.far = COLLISION_DISTANCE + 0.5;
  const hits = walkRay.intersectObjects(colliders, false);
  return hits.length > 0 && hits[0].distance < COLLISION_DISTANCE;
}
const walkable = (x, z) => groundHeight(x, z) >= 0.25;   // can't walk into the sea

function tryMove(mv) {
  const len = mv.length();
  if (len < 1e-6) return;
  const dir = mv.clone().normalize();
  if (!rayBlocked(dir) && walkable(pos.x + mv.x, pos.z + mv.z)) { pos.x += mv.x; pos.z += mv.z; return; }
  // Try sliding along each axis so the player doesn't get stuck on a trunk.
  if (Math.abs(mv.x) > 1e-5) {
    const d = new THREE.Vector3(Math.sign(mv.x), 0, 0);
    if (!rayBlocked(d) && walkable(pos.x + mv.x, pos.z)) { pos.x += mv.x; return; }
  }
  if (Math.abs(mv.z) > 1e-5) {
    const d = new THREE.Vector3(0, 0, Math.sign(mv.z));
    if (!rayBlocked(d) && walkable(pos.x, pos.z + mv.z)) { pos.z += mv.z; }
  }
}

// Where could the ship's crew land? Returns the nearest shore point within reach.
function findLanding() {
  const sp = playerShip.position;
  let best = null, bestD = 1e9;
  for (const isl of islands) {
    const dx = sp.x - isl.center.x, dz = sp.z - isl.center.z;
    if (Math.hypot(dx, dz) > isl.R * 1.3 + 14) continue;
    const dir = new THREE.Vector3(dx, 0, dz).normalize();
    for (let r = isl.R * 1.3; r > 0; r -= 0.5) {
      const x = isl.center.x + dir.x * r, z = isl.center.z + dir.z * r;
      if (isl.heightAt(x, z) >= 0.6) {
        const d = Math.hypot(x - sp.x, z - sp.z);
        if (d < 15 && d < bestD) { bestD = d; best = { isl, dir, x: x - dir.x * 1.2, z: z - dir.z * 1.2 }; }
        break;
      }
    }
  }
  return best;
}

function onMainIsland() { return Math.hypot(pos.x, pos.z) < MAIN_R * 1.1; }

function refreshObjective() {
  if (state === 'walk') {
    if (!hasBoarded) HUD.setObjective('Explore the island on foot and find a ship on the shore.');
    else if (onMainIsland()) HUD.setObjective('Follow the <b>golden beam</b> to the pirate treasure chest!');
    else HUD.setObjective('Go back to your ship (press <b>E</b> near it) and sail to the big main island in the centre.');
  } else if (state === 'sail') {
    HUD.setObjective(`Sail to the <b>main island</b> in the centre. Sink the pirate ships (${sunk}/${enemies.length}) &ndash; <b>Space / Click</b> to fire.`);
  }
}

// ---------------------------------------------------------------- interactions
const interactables = [playerShip.userData.hull, ...chest.userData.parts];
let hovered = null;

function interact() {
  if (freeCam) return;
  if (state === 'walk') {
    if (pos.distanceTo(playerShip.position) < 14) {            // board the ship
      state = 'sail'; hasBoarded = true;
      P.speed = 0; yaw = P.h - Math.PI / 2; pitch = 0;
      HUD.setMode('SAILING'); refreshObjective();
    } else if (pos.distanceTo(chest.position) < 4 && !chest.userData.opened) {
      openChest();
    }
  } else if (state === 'sail') {
    const land = findLanding();
    if (land) {                                                 // go ashore
      pos.set(land.x, groundHeight(land.x, land.z), land.z);
      yaw = Math.atan2(land.dir.x, land.dir.z); pitch = 0;
      P.speed = 0; state = 'walk';
      HUD.setMode('ON FOOT'); refreshObjective();
    }
  }
}

function openChest() {
  chest.userData.opened = true;
  chest.userData.pile.visible = true;
  state = 'won';
  setTimeout(() => {
    document.exitPointerLock();
    HUD.showOverlay('&#x1F3C6; Treasure found!',
      `<p>You fought your way to the main island and opened the pirate chest.</p>
       <p>Ships sunk: <b>${sunk}/${enemies.length}</b> &nbsp; Coins collected: <b>${coinsTaken}/${coins.length}</b></p>`, 'Play again');
  }, 1800);
}

function playerFire() {
  if (state !== 'sail' || freeCam || !locked || fireCooldown > 0) return;
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  const origin = camera.position.clone().addScaledVector(dir, 2.0);
  const muzzle = origin.clone().add(rightVec().multiplyScalar(0.9)).add(new THREE.Vector3(0, -0.8, 0));   // where the ray starts
  combat.spawn(origin, dir.clone().multiplyScalar(45), 'player', 6, muzzle);
  combat.muzzleFlash(muzzle, dir);
  fireCooldown = 0.9;
}

function enemyFire(from, target) {
  const g = 9.8, speed = 26;
  const dist = Math.hypot(target.x - from.x, target.z - from.z);
  const T = dist / speed, spread = dist * 0.05;
  const tx = target.x + (Math.random() - 0.5) * 2 * spread;
  const tz = target.z + (Math.random() - 0.5) * 2 * spread;
  const ty = target.y + 1.5 + (Math.random() - 0.5) * spread * 0.6;
  const vel = new THREE.Vector3((tx - from.x) / T, (ty - from.y) / T + 0.5 * g * T, (tz - from.z) / T);
  combat.spawn(from, vel, 'enemy', g);
}

function onPlayerHit() {
  P.hp -= 12; shake = 0.4;
  HUD.setHealth(P.hp); HUD.flash();
  if (P.hp <= 0 && state === 'sail') {
    state = 'lost';
    document.exitPointerLock();
    HUD.showOverlay('Your ship was sunk!', '<p>The pirates got you this time. Dodge their cannonballs by changing speed and direction.</p>', 'Try again');
  }
}

function onEnemyHit(shipGroup) {
  const enemy = enemies.find(e => e.ship === shipGroup);
  if (!enemy) return;
  if (enemy.takeHit()) {                                    // sunk!
    sunk++;
    combat.explosion(shipGroup.position.clone().add(new THREE.Vector3(0, 2, 0)));
    HUD.showMsg('SHIP SUNK!', '#ff5a3c');
    HUD.setStats(sunk, enemies.length, coinsTaken, coins.length);
    refreshObjective();
  } else HUD.showMsg('HIT!', '#ffd27a');
}

// Highlight what the crosshair points at (lab: raycaster + emissive colour).
function updateHover() {
  let targets = [], colour = 0x555500, range = 14;
  if (state === 'walk') targets = interactables;
  else if (state === 'sail') { targets = enemies.filter(e => e.alive).map(e => e.ship.userData.hull); colour = 0x771111; range = 90; }
  hoverRay.setFromCamera(CENTER, camera);
  hoverRay.far = range;
  const hit = (locked && !freeCam) ? hoverRay.intersectObjects(targets, false)[0] : null;
  const obj = hit ? hit.object : null;
  if (obj !== hovered) {
    if (hovered) hovered.material.emissive.setHex(0x000000);
    if (obj) obj.material.emissive.setHex(colour);
    hovered = obj;
  }
}

// ---------------------------------------------------------------- per-frame updates
function updateWalk(dt) {
  const move = new THREE.Vector3();
  if (keys.KeyW) move.add(forwardVec());
  if (keys.KeyS) move.sub(forwardVec());
  if (keys.KeyD) move.add(rightVec());
  if (keys.KeyA) move.sub(rightVec());
  const moving = move.lengthSq() > 0;
  if (moving) {
    move.normalize().multiplyScalar((keys.ShiftLeft || keys.ShiftRight ? SPRINT_SPEED : WALK_SPEED) * dt);
    tryMove(move);
    bob += dt * (keys.ShiftLeft ? 14 : 9);
  }
  pos.y = groundHeight(pos.x, pos.z);
  camera.position.set(pos.x, pos.y + EYE_HEIGHT + (moving ? Math.sin(bob) * 0.04 : 0), pos.z);

  // collect coins by walking close to them
  for (const c of coins) {
    if (c.taken) continue;
    if (Math.hypot(c.obj.position.x - pos.x, c.obj.position.z - pos.z) < 1.8 && Math.abs(c.obj.position.y - pos.y - 1.1) < 2) {
      c.taken = true; c.obj.visible = false; coinsTaken++;
      HUD.setStats(sunk, enemies.length, coinsTaken, coins.length);
    }
  }

  // context prompts
  let prompt = '';
  if (pos.distanceTo(playerShip.position) < 14) prompt = 'Press <b>E</b> to board the ship';
  else if (pos.distanceTo(chest.position) < 4 && !chest.userData.opened) prompt = 'Press <b>E</b> to open the treasure chest';
  HUD.setPrompt(prompt);
  if (onMainIsland() !== updateWalk.wasMain) { updateWalk.wasMain = onMainIsland(); refreshObjective(); }
}

function updateSail(dt) {
  // steering: A = left, D = right; W/S change speed
  const target = keys.KeyW ? 9 : keys.KeyS ? -3 : 0;
  P.speed += (target - P.speed) * Math.min(1, dt * 0.8);
  let turn = 0;
  if (keys.KeyA) turn += 1;
  if (keys.KeyD) turn -= 1;
  const dh = turn * 0.7 * dt * (0.4 + 0.6 * Math.min(1, Math.abs(P.speed) / 4));
  P.h += dh; yaw += dh;                                   // the view turns with the ship

  const nx = playerShip.position.x + Math.cos(P.h) * P.speed * dt;
  const nz = playerShip.position.z - Math.sin(P.h) * P.speed * dt;
  if (!shipBlocked(nx, nz, P.h)) { playerShip.position.x = nx; playerShip.position.z = nz; }
  else P.speed *= 0.3;                                    // bump into the shore

  const y = waveY(playerShip.position.x, playerShip.position.z, time) + 0.2;
  playerShip.position.y = y;
  playerShip.rotation.set(Math.sin(time * 1.2) * 0.03 + turn * -0.05, P.h, Math.sin(time * 1.0) * 0.04);

  camera.position.set(playerShip.position.x + Math.cos(P.h) * 2.9, y + 3.1, playerShip.position.z - Math.sin(P.h) * 2.9);
  pos.copy(playerShip.position);

  const land = findLanding();
  HUD.setPrompt(land ? 'Press <b>E</b> to go ashore' : '');
}

function updateWorld(dt) {
  // the sea, clouds and spinning coins keep moving even when paused/finished
  animateWater(water, time, camera.position.x, camera.position.z);
  clouds.children.forEach(c => { c.position.x += dt * 1.2; if (c.position.x > 300) c.position.x = -300; });
  coins.forEach(c => { if (!c.taken) c.obj.rotation.y += dt * 2.5; });

  const cu = chest.userData;                               // chest lid animation
  const lidTarget = cu.opened ? -1.9 : 0;
  cu.lidPivot.rotation.x += (lidTarget - cu.lidPivot.rotation.x) * Math.min(1, dt * 3);
  const glowTarget = cu.opened ? 70 : 8 + dayNight.night * 30 + Math.sin(time * 3) * 2;   // brighter at night
  cu.light.intensity += (glowTarget - cu.light.intensity) * Math.min(1, dt * 3);
  cu.beam.material.opacity = 0.14 + dayNight.night * 0.3;  // the beam is easier to see at night
  lanternLight.intensity = dayNight.night * 60;            // ship lantern turns on at night
}

function updateCombat(dt) {
  const playing = state === 'sail';
  const ctx = {
    target: playerShip.position, targetActive: playing, blocked: shipBlocked,
    fire: enemyFire, remove: s => scene.remove(s),
  };
  enemies.forEach(e => e.update(dt, time, ctx));
  combat.update(dt, {
    targetMeshes: enemies.filter(e => e.alive).flatMap(e => e.ship.userData.hitMeshes),
    playerPos: playerShip.position, playerAlive: playing, groundFn: groundHeight,
    onEnemyHit, onPlayerHit,
  });
}

// ---------------------------------------------------------------- main loop
const clock = new THREE.Clock();
let lastClock = '';
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const playing = (state === 'walk' || state === 'sail') && (locked || freeCam);

  if (playing || state === 'won') time += dt;
  updateWorld(playing || state === 'won' ? dt : 0);

  if (playing) {
    fireCooldown = Math.max(0, fireCooldown - dt);
    if (!freeCam) {
      if (state === 'walk') updateWalk(dt); else updateSail(dt);
      if (shake > 0) {                                       // camera shake when hit
        shake -= dt;
        camera.position.x += (Math.random() - 0.5) * shake * 0.4;
        camera.position.y += (Math.random() - 0.5) * shake * 0.4;
      }
      camera.rotation.set(pitch, yaw, 0);
    } else controls.update();
    updateCombat(dt);
    updateHover();
  } else if (state === 'menu') {
    camera.position.set(pos.x, pos.y + EYE_HEIGHT, pos.z);   // idle view from the spawn point
    camera.rotation.set(0, yaw, 0);
  }

  // shadows + sky follow the camera
  const cx = Math.round(camera.position.x / 2) * 2, cz = Math.round(camera.position.z / 2) * 2;
  sun.target.position.set(cx, 0, cz);
  moon.target.position.set(cx, 0, cz);
  dayNight.update(playing || state === 'won' ? dt : 0, cx, cz);   // moves sun/moon, recolours sky, fog, sea
  if (dayNight.label !== lastClock) { lastClock = dayNight.label; HUD.setClock(lastClock); }
  sky.position.copy(camera.position);

  renderer.render(scene, camera);
}

// ---------------------------------------------------------------- start
HUD.setHealth(100);
HUD.setStats(0, enemies.length, 0, coins.length);
HUD.setMode('ON FOOT');
HUD.setObjective('Explore the island on foot and find a ship on the shore.');
HUD.showOverlay('&#x2693; Pirate Island Adventure',
  `<p>You are stranded on a tropical island. Find a ship, fight the pirates guarding the big island in the middle, and take their <b>treasure</b>!</p>
   <ul>
     <li><b>W A S D</b> &ndash; walk / sail &nbsp; <b>Shift</b> &ndash; sprint</li>
     <li><b>Mouse</b> &ndash; look around</li>
     <li><b>E</b> &ndash; board ship, go ashore, open chest</li>
     <li><b>Space / Left click</b> &ndash; fire cannon</li>
     <li><b>C</b> &ndash; free camera (OrbitControls) &nbsp; <b>Esc</b> &ndash; pause</li>
   </ul>`, 'Start adventure');

// Handy for debugging in the browser console (F12): window.__game
window.__game = { dayNight, combat, P, pos, playerShip, enemies, chest, camera, islands, get state() { return state; }, set yaw(v) { yaw = v; }, set pitch(v) { pitch = v; }, get yaw() { return yaw; }, keys, get sunk() { return sunk; }, get coins() { return coinsTaken; } };

scene.updateMatrixWorld(true);   // make sure collider matrices are ready before the first ray
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
