import * as THREE from 'three';

// Creates the sea: a subdivided PlaneGeometry whose vertices are moved to make waves.
export function createWater() {
  const geometry = new THREE.PlaneGeometry(120, 120, 60, 60);
  const material = new THREE.MeshPhongMaterial({
    color: 0x1E90FF,
    transparent: true,
    opacity: 0.75,
    flatShading: true,      // low-poly look
    specular: 0xA6E7FF,
    shininess: 60,
  });
  const water = new THREE.Mesh(geometry, material);
  water.rotation.x = -Math.PI / 2; // lay the plane flat
  water.receiveShadow = true;      // ships and island cast shadows onto it
  return water;
}

function getWaveHeight(x, y, time) {
  return (
    Math.sin(x * 0.22 + y * 0.11 + time * 0.9) * 0.32 +
    Math.cos(x * 0.12 - y * 0.2 + time * 0.7) * 0.3 +
    Math.sin((x + y) * 0.42 - time * 1.3) * 0.075
  );
}

// World z maps to negative local y because the water plane is rotated.
export function getWaterHeight(x, z, time) {
  return getWaveHeight(x, -z, time);
}

// Called every frame: moves each vertex up/down with sine waves.
export function animateWater(water, time) {
  const pos = water.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, getWaveHeight(x, y, time));
  }
  pos.needsUpdate = true;
  water.geometry.computeVertexNormals();
}
