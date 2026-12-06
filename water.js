import * as THREE from 'three';

// Creates the sea: a subdivided PlaneGeometry whose vertices are moved to make waves.
export function createWater() {
  const geometry = new THREE.PlaneGeometry(120, 120, 60, 60);
  const material = new THREE.MeshPhongMaterial({
    color: 0x1E90FF,
    transparent: true,
    opacity: 0.85,
    flatShading: true,      // low-poly look
    shininess: 80,
  });
  const water = new THREE.Mesh(geometry, material);
  water.rotation.x = -Math.PI / 2; // lay the plane flat
  water.receiveShadow = true;      // ships and island cast shadows onto it
  return water;
}

// Called every frame: moves each vertex up/down with sine waves.
export function animateWater(water, time) {
  const pos = water.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // z is "up" in the plane's local space
    pos.setZ(i, Math.sin(x * 0.3 + time) * 0.15 + Math.cos(y * 0.4 + time * 0.8) * 0.15);
  }
  pos.needsUpdate = true;
  water.geometry.computeVertexNormals();
}
