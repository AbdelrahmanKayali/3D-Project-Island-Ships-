// ============================================================
// Interactive 3D Island and Ship Environment  (CSCI452 - Phase 1)
// ============================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createWater, animateWater, getWaterHeight } from './water.js';
import { createIsland } from './island.js';
import { createShip } from './ship.js';

// ---------- Scene, camera, renderer ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07152B); // deep night sky

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 14, 28);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;                  // step 1: enable shadows on renderer
renderer.shadowMap.type = THREE.PCFSoftShadowMap;   // soft shadows
document.body.appendChild(renderer.domElement);

// ---------- Camera controls ----------
const controls = new OrbitControls(camera, renderer.domElement);
controls.maxPolarAngle = Math.PI / 2.1; // keep the camera above the water
controls.update();

// ---------- Day/night lighting ----------
const ambientLight = new THREE.AmbientLight(0x30466F, 0.65);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0x8AAEFF, 0.9);
sunLight.position.set(25, 35, 15);
sunLight.castShadow = true;                         // step 2: light casts shadows
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -30;
sunLight.shadow.camera.right = 30;
sunLight.shadow.camera.top = 30;
sunLight.shadow.camera.bottom = -30;
sunLight.shadow.camera.far = 100;
scene.add(sunLight);

// Visible moon (MeshBasicMaterial = unlit, always bright)
const sun = new THREE.Mesh(
  new THREE.SphereGeometry(2, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xC6DCFF })
);
sun.position.copy(sunLight.position).multiplyScalar(2);
scene.add(sun);

let isNight = true;
window.addEventListener('keydown', event => {
  if (event.key.toLowerCase() !== 't' || event.repeat) return;

  isNight = !isNight;
  scene.background.setHex(isNight ? 0x07152B : 0x87CEEB);
  sunLight.color.setHex(isNight ? 0x8AAEFF : 0xFFF2CC);
  sunLight.intensity = isNight ? 0.9 : 1.2;
});

// ---------- Water ----------
const water = createWater();
scene.add(water);

// ---------- Island ----------
const { group: island, chest, chestParts } = createIsland();
scene.add(island);

// ---------- Ships ----------
// Each entry: orbit radius, speed, starting angle, hull colour, sail colour
const shipConfigs = [
  { radius: 12, speed: 0.30, angle: 0,   hull: 0x8B4513, sail: 0xFFFFFF },
  { radius: 16, speed: 0.22, angle: 2.1, hull: 0x654321, sail: 0xFF6347 },
  { radius: 20, speed: 0.16, angle: 4.2, hull: 0x2F4F4F, sail: 0xFFD700 },
];
const ships = shipConfigs.map(cfg => {
  const ship = createShip(cfg.hull, cfg.sail);
  ship.userData.cfg = cfg;
  scene.add(ship);
  return ship;
});

// Floating buoys (TorusGeometry) as sea decoration
for (let i = 0; i < 5; i++) {
  const a = (i / 5) * Math.PI * 2;
  const buoy = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.15, 8, 16),
    new THREE.MeshPhongMaterial({ color: 0xFF0000 })
  );
  buoy.rotation.x = Math.PI / 2;
  buoy.position.set(Math.cos(a) * 9, 0.1, Math.sin(a) * 9);
  buoy.castShadow = true;
  scene.add(buoy);
}

// ---------- Raycasting (click interaction) ----------
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const clickable = [...chestParts];
ships.forEach(s => clickable.push(...s.userData.parts));
const sailColors = [0xFFFFFF, 0xFF6347, 0xFFD700, 0x32CD32, 0x9370DB, 0xFF69B4];

let downX = 0, downY = 0;
renderer.domElement.addEventListener('pointerdown', e => { downX = e.clientX; downY = e.clientY; });
renderer.domElement.addEventListener('pointerup', e => {
  // ignore drags (those are camera rotations)
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;

  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);

  const hit = raycaster.intersectObjects(clickable)[0];
  if (!hit) return;
  const obj = hit.object;

  if (obj.userData.sail) {
    // Ship clicked -> random new sail colour
    const color = sailColors[Math.floor(Math.random() * sailColors.length)];
    obj.userData.sail.material.color.setHex(color);
  } else if (obj.userData.chest) {
    // Chest clicked -> toggle lid open/closed
    const c = obj.userData.chest;
    c.userData.open = !c.userData.open;
    c.userData.lid.position.y = c.userData.open ? 1.0 : 0.72;
    c.userData.lid.rotation.z = c.userData.open ? 0.5 : 0;
  }
});

// ---------- Animation loop ----------
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  animateWater(water, t);

  // Ships follow the animated water surface as they sail around the island.
  ships.forEach(ship => {
    const cfg = ship.userData.cfg;
    const a = cfg.angle + t * cfg.speed;
    const x = Math.cos(a) * cfg.radius;
    const z = Math.sin(a) * cfg.radius;
    ship.position.set(x, getWaterHeight(x, z, t) + 0.02, z);
    ship.rotation.y = -a - Math.PI / 2; // face the direction of travel
    ship.rotation.z = Math.sin(t * 1.5 + cfg.radius) * 0.04; // gentle rolling
  });

  controls.update();
  renderer.render(scene, camera);
}
animate();

// ---------- Handle window resize ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
