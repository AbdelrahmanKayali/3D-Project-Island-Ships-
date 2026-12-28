import * as THREE from 'three';
import { waveY } from './utils.js';

const SIZE = 560, SEGMENTS = 140, STEP = SIZE / SEGMENTS; // 4 units per grid cell

// A big plane of water. It follows the player so the sea always reaches the horizon.
export function createWater() {
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS);
  const material = new THREE.MeshPhongMaterial({
    color: 0x1b7fbf,
    specular: 0x99ddff,
    shininess: 90,
    transparent: true,
    opacity: 0.9,
    flatShading: true,   // low-poly facets, and no need to recompute normals
  });
  const water = new THREE.Mesh(geometry, material);
  water.rotation.x = -Math.PI / 2;
  water.receiveShadow = true;
  return water;
}

// Move the plane under the player (snapped to the grid so waves don't "swim"), then wave the vertices.
export function animateWater(water, time, followX, followZ) {
  water.position.x = Math.round(followX / STEP) * STEP;
  water.position.z = Math.round(followZ / STEP) * STEP;
  const pos = water.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + water.position.x;   // local x -> world x
    const wz = -pos.getY(i) + water.position.z;  // local y -> world -z (plane is rotated)
    pos.setZ(i, waveY(wx, wz, time));            // local z is "up"
  }
  pos.needsUpdate = true;
}
