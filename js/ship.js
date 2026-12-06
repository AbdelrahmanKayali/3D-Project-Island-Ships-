import * as THREE from 'three';

// Builds one small sailing ship. Returns the group; clickable meshes are in group.userData.parts.
export function createShip(hullColor, sailColor) {
  const ship = new THREE.Group();

  // Hull
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(3, 0.8, 1.2),
    new THREE.MeshPhongMaterial({ color: hullColor, shininess: 20 })
  );
  hull.position.y = 0.4;

  // Bow (front point) made from a cone laid on its side
  const bow = new THREE.Mesh(
    new THREE.ConeGeometry(0.6, 1, 4),
    new THREE.MeshPhongMaterial({ color: hullColor, shininess: 20 })
  );
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4; // square cross-section lines up with hull
  bow.position.set(2, 0.4, 0);

  // Mast
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 3, 8),
    new THREE.MeshLambertMaterial({ color: 0x5C3A1E })
  );
  mast.position.y = 2.3;

  // Sail (thin box) - this is the part that changes colour when clicked
  const sail = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 2, 1.6),
    new THREE.MeshLambertMaterial({ color: sailColor, side: THREE.DoubleSide })
  );
  sail.position.set(0, 2.5, 0);

  [hull, bow, mast, sail].forEach(m => { m.castShadow = true; });
  ship.add(hull, bow, mast, sail);

  // Link clickable parts back to the sail so one click on the ship recolours it
  hull.userData.sail = sail;
  sail.userData.sail = sail;
  ship.userData.parts = [hull, sail];

  return ship;
}
