import * as THREE from 'three';

// Builds a palm tree (trunk = CylinderGeometry, leaves = ConeGeometry).
function createPalm(x, z, groundY) {
  const palm = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.25, 3, 8),
    new THREE.MeshLambertMaterial({ color: 0x8B5A2B })
  );
  trunk.position.y = 1.5;
  trunk.castShadow = true;

  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 1.6, 8),
    new THREE.MeshLambertMaterial({ color: 0x228B22 })
  );
  leaves.position.y = 3.4;
  leaves.castShadow = true;

  palm.add(trunk, leaves);
  palm.position.set(x, groundY, z);
  return palm;
}

// Builds the island and returns { group, chest } so main.js can make the chest clickable.
export function createIsland() {
  const group = new THREE.Group();

  // Sand base with an external PNG texture
  const sandTexture = new THREE.TextureLoader().load('assets/sand.png');
  sandTexture.colorSpace = THREE.SRGBColorSpace;
  sandTexture.wrapS = sandTexture.wrapT = THREE.RepeatWrapping;
  sandTexture.repeat.set(4, 2);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(5, 7, 1.5, 24),
    new THREE.MeshPhongMaterial({ map: sandTexture, shininess: 5 })
  );
  base.position.y = 0.3;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Grass patch on top
  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(3.3, 3.8, 0.3, 24),
    new THREE.MeshLambertMaterial({ color: 0x3CB043 })
  );
  grass.position.y = 1.2;
  grass.receiveShadow = true;
  group.add(grass);

  // Palm trees on the grass (top of grass is y = 1.35)
  group.add(createPalm(-1.5, 0.5, 1.35));
  group.add(createPalm(1.2, -1.5, 1.35));
  group.add(createPalm(0.8, 2, 1.35));

  // A short stepping-stone path leads toward the treasure chest.
  const pathStone = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 8, 6),
    new THREE.MeshLambertMaterial({ color: 0xC2A77D })
  );
  pathStone.scale.set(1.2, 0.18, 0.8);
  for (let i = 0; i < 4; i++) {
    const stone = pathStone.clone();
    stone.position.set(
      -0.3 + (Math.random() - 0.5) * 0.7,
      1.39,
      2.8 - i * 0.8 + (Math.random() - 0.5) * 0.3
    );
    stone.rotation.y = Math.random() * Math.PI;
    group.add(stone);
  }

  // Rock (SphereGeometry squashed)
  const rock = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 12, 12),
    new THREE.MeshLambertMaterial({ color: 0x808080 })
  );
  rock.scale.set(1.3, 0.7, 1);
  rock.position.set(-3, 1.3, -1.5);
  rock.castShadow = true;
  group.add(rock);

  // Treasure chest: a box body + a box lid
  const chest = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.6, 0.7),
    new THREE.MeshPhongMaterial({ color: 0x8B4513, shininess: 30 })
  );
  body.position.y = 0.3;
  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.25, 0.75),
    new THREE.MeshPhongMaterial({ color: 0xFFD700, shininess: 100 })
  );
  lid.position.y = 0.72;
  body.castShadow = lid.castShadow = true;
  chest.add(body, lid);
  chest.position.set(-0.3, 1.35, -0.2);
  group.add(chest);

  // Remember pieces for the click interaction
  body.userData.chest = lid.userData.chest = chest;
  chest.userData.lid = lid;
  chest.userData.open = false;

  return { group, chest, chestParts: [body, lid] };
}
