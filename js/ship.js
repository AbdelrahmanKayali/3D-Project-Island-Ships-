import * as THREE from 'three';

// Builds a pirate ship. Forward direction is +X. Enemy ships are black with red details.
export function createShip({ hullColor, sailColor, enemy }, woodTex) {
  const ship = new THREE.Group();
  const hullMat = new THREE.MeshPhongMaterial({ color: hullColor, map: woodTex, shininess: 25 });
  const darkWood = new THREE.MeshLambertMaterial({ color: 0x4a2f18 });
  const sailMat = new THREE.MeshLambertMaterial({ color: sailColor, side: THREE.DoubleSide });
  const metal = new THREE.MeshPhongMaterial({ color: 0x222222, shininess: 80 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(5, 1.1, 2), hullMat);
  hull.position.y = 0.55;
  const bow = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.4), hullMat);  // rotated box = pointed bow
  bow.rotation.y = Math.PI / 4;
  bow.position.set(2.5, 0.55, 0);
  const stern = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.9), hullMat);
  stern.position.set(-1.7, 1.55, 0);

  const mast1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8), darkWood);
  mast1.position.set(0.7, 3.6, 0);
  const mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.2, 8), darkWood);
  mast2.position.set(-0.9, 3.1, 0);
  const sail1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 2.3), sailMat);
  sail1.position.set(0.8, 4.0, 0);
  const sail2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 1.9), sailMat);
  sail2.position.set(-0.8, 3.4, 0);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.9),
    new THREE.MeshLambertMaterial({ color: enemy ? 0xCC0000 : 0x2255CC, side: THREE.DoubleSide }));
  flag.position.set(0.7, 6.4, -0.5);

  // Lanterns (glow in the dark): one on the stern, one at the top of the mast.
  const lanternMat = new THREE.MeshBasicMaterial({ color: enemy ? 0xFF3322 : 0xFFB347, toneMapped: false });
  const lantern1 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), lanternMat);
  lantern1.position.set(-2.3, 2.3, 0.6);
  const lantern2 = lantern1.clone();
  lantern2.position.set(0.7, 6.2, 0);

  const parts = [hull, bow, stern, mast1, mast2, sail1, sail2, flag, lantern1, lantern2];

  if (enemy) {   // red stripe on the black sails
    for (const [s, y] of [[sail1, 4.0], [sail2, 3.4]]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, s.geometry.parameters.depth), new THREE.MeshLambertMaterial({ color: 0xBB0000 }));
      stripe.position.set(s.position.x + 0.01, y, 0);
      parts.push(stripe);
    }
  }
  // Cannons: 3 on each side.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.9, 10), metal);
      cannon.rotation.x = Math.PI / 2;
      cannon.position.set(-0.8 + i * 1.1, 1.0, side * 1.05);
      parts.push(cannon);
    }
  }
  parts.forEach(p => { p.castShadow = p !== lantern1 && p !== lantern2; p.receiveShadow = true; p.userData.ship = ship; });
  ship.add(...parts);
  ship.scale.setScalar(1.3);
  ship.rotation.order = 'YXZ';   // yaw first, then roll/pitch in the ship's own frame
  // Parts that cannonballs can hit.
  ship.userData.hull = hull;
  ship.userData.hitMeshes = [hull, bow, stern, sail1, sail2, mast1, mast2];
  return ship;
}
