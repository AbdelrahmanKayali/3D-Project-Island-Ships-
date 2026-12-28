import * as THREE from 'three';

const ballGeo = new THREE.SphereGeometry(0.3, 10, 10);
const playerBallMat = new THREE.MeshPhongMaterial({ color: 0x222222, shininess: 60 });
const enemyBallMat = new THREE.MeshPhongMaterial({ color: 0x6a0000, shininess: 30 });

// shared geometries for the visual effects
const sphereGeo = new THREE.SphereGeometry(1, 10, 8);
const ringGeo = new THREE.RingGeometry(0.55, 0.8, 32);
const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);   // unit tube, scaled to length/radius
const UP = new THREE.Vector3(0, 1, 0);

// Glowing additive material (looks like light) - not affected by fog or tone mapping.
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({
  color, transparent: true, opacity, blending: THREE.AdditiveBlending,
  depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
});
const rnd = (a, b) => a + Math.random() * (b - a);

// Cannonballs + all the visual effects: hit rays (primary + reflected), flashes, sparks, smoke, splashes.
export class Combat {
  constructor(scene) {
    this.scene = scene;
    this.balls = [];
    this.effects = [];
    this.ray = new THREE.Raycaster();    // tests each ball's path against enemy ships
    this._dir = new THREE.Vector3();
    this._next = new THREE.Vector3();
    // ONE pooled light that flashes at impacts (adding/removing lights later would make the game stutter)
    this.hitLight = new THREE.PointLight(0xffaa44, 0, 40);
    this.hitT = 0;
    scene.add(this.hitLight);
  }

  spawn(origin, velocity, owner, gravity, muzzle) {
    const mesh = new THREE.Mesh(ballGeo, owner === 'player' ? playerBallMat : enemyBallMat);
    mesh.castShadow = true;
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.balls.push({ mesh, vel: velocity.clone(), g: gravity, owner, origin: (muzzle || origin).clone(), age: 0 });
  }

  _add(obj, kind, life, extra = {}) {
    this.scene.add(obj);
    this.effects.push({ obj, kind, life, max: life, ...extra });
  }

  // A thick glowing ray between two points: bright white core + coloured glow.
  addRay(a, b, color, radius = 0.12, life = 1.6) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 0.01) return;
    dir.divideScalar(len);
    for (const [col, r, op] of [[color, radius * 2.2, 0.55], [0xffffff, radius, 1]]) {
      const m = new THREE.Mesh(beamGeo, glow(col, op));
      m.position.copy(a).lerp(b, 0.5);
      m.quaternion.setFromUnitVectors(UP, dir);
      m.scale.set(r, len, r);
      this._add(m, 'beam', life, { radius: r, op });
    }
  }

  flash(p, size, color = 0xffd27a, life = 0.35) {
    const m = new THREE.Mesh(sphereGeo, glow(color, 1));
    m.position.copy(p);
    m.scale.setScalar(size * 0.3);
    this._add(m, 'flash', life, { s0: size * 0.3, s1: size });
  }

  ring(p, normal, size = 4, color = 0xffaa44, life = 0.6) {
    const m = new THREE.Mesh(ringGeo, glow(color, 0.9));
    m.position.copy(p).addScaledVector(normal, 0.05);
    m.lookAt(p.clone().add(normal));
    this._add(m, 'ring', life, { s0: 0.5, s1: size });
  }

  sparks(p, dir, count = 18, speed = 7) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(sphereGeo, glow(Math.random() < 0.5 ? 0xffe27a : 0xff8a30, 1));
      m.position.copy(p);
      const s = rnd(0.05, 0.12);
      m.scale.setScalar(s);
      const vel = new THREE.Vector3(rnd(-1, 1), rnd(-0.2, 1), rnd(-1, 1)).addScaledVector(dir, 1.2).multiplyScalar(rnd(0.4, 1) * speed);
      this._add(m, 'spark', rnd(0.5, 1.0), { vel, s });
    }
  }

  smoke(p, count = 4, size = 1.2) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: 0x3a3a3a, transparent: true, opacity: 0.55, depthWrite: false }));
      m.position.set(p.x + rnd(-0.4, 0.4), p.y + rnd(0, 0.5), p.z + rnd(-0.4, 0.4));
      const vel = new THREE.Vector3(rnd(-0.5, 0.5), rnd(0.3, 1.0), rnd(-0.5, 0.5));
      this._add(m, 'smoke', rnd(1.2, 2.0), { vel, s0: size * 0.4, s1: size * 1.8 });
    }
  }

  lightFlash(p, life = 0.3) { this.hitLight.position.copy(p); this.hitT = life; this.hitMax = life; }

  // Everything that happens when a cannonball hits an enemy ship.
  impact(origin, hitPoint, incoming, normal) {
    const reflected = incoming.clone().addScaledVector(normal, -2 * incoming.dot(normal));
    this.addRay(origin, hitPoint, 0xff2a2a, 0.12);                                           // primary ray (red)
    this.addRay(hitPoint, hitPoint.clone().addScaledVector(reflected, 14), 0xffe033, 0.1);   // reflected ray (yellow)
    this.flash(hitPoint, 2.2);
    this.ring(hitPoint, normal, 5);
    this.sparks(hitPoint, reflected, 20);
    this.smoke(hitPoint, 3, 1.4);
    this.lightFlash(hitPoint.clone().addScaledVector(normal, 1.5));
  }

  muzzleFlash(p, dir) {
    this.flash(p, 1.2, 0xfff0b0, 0.15);
    this.sparks(p, dir, 8, 5);
    this.smoke(p, 3, 1.0);
  }

  explosion(p) {            // when a ship sinks
    this.flash(p, 7, 0xffb040, 0.7);
    this.ring(p, UP, 12, 0xff7a20, 0.9);
    this.sparks(p, UP, 45, 14);
    this.smoke(p, 10, 3.5);
    this.lightFlash(p.clone().add(new THREE.Vector3(0, 3, 0)), 0.6);
  }

  addSplash(p) {
    const m = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
    m.position.set(p.x, 0.1, p.z);
    m.scale.setScalar(0.3);
    this._add(m, 'splash', 0.6, { s0: 0.3, s1: 2.5 });
  }

  // ctx: { targetMeshes, playerPos, playerAlive, groundFn(x,z), onEnemyHit(ship, hit), onPlayerHit() }
  update(dt, ctx) {
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      b.age += dt;
      const prev = b.mesh.position;
      b.vel.y -= b.g * dt;
      this._next.copy(prev).addScaledVector(b.vel, dt);
      let remove = false;

      if (b.owner === 'player') {
        // Raycast along the segment this frame: from the old position to the new one.
        this._dir.subVectors(this._next, prev);
        const len = this._dir.length();
        if (len > 0) {
          this._dir.divideScalar(len);
          this.ray.set(prev, this._dir);
          this.ray.far = len;
          const hit = this.ray.intersectObjects(ctx.targetMeshes, false)[0];
          if (hit) {
            const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
            if (normal.dot(this._dir) > 0) normal.negate();
            this.impact(b.origin, hit.point, this._dir, normal);
            ctx.onEnemyHit(hit.object.userData.ship, hit);
            remove = true;
          }
        }
      } else {
        const dx = this._next.x - ctx.playerPos.x, dz = this._next.z - ctx.playerPos.z;
        if (ctx.playerAlive && dx * dx + dz * dz < 3.6 * 3.6 && Math.abs(this._next.y - (ctx.playerPos.y + 1.5)) < 3) {
          ctx.onPlayerHit();
          remove = true;
        }
      }

      if (!remove) {
        const ground = ctx.groundFn(this._next.x, this._next.z);
        if (this._next.y < Math.max(0, ground)) {       // hit the sea or land
          if (ground < 0.1) this.addSplash(this._next);
          remove = true;
        }
      }
      if (b.age > 8) remove = true;

      if (remove) { this.scene.remove(b.mesh); this.balls.splice(i, 1); }
      else b.mesh.position.copy(this._next);
    }

    // impact light fades out
    if (this.hitT > 0) {
      this.hitT -= dt;
      this.hitLight.intensity = Math.max(0, this.hitT / this.hitMax) * 220;
    } else this.hitLight.intensity = 0;

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.life -= dt;
      const k = Math.max(0, e.life / e.max), u = 1 - k, o = e.obj;
      switch (e.kind) {
        case 'beam':   o.material.opacity = e.op * k; o.scale.x = o.scale.z = e.radius * (0.4 + 0.6 * k); break;
        case 'flash':  o.scale.setScalar(e.s0 + (e.s1 - e.s0) * u); o.material.opacity = k; break;
        case 'ring':   o.scale.setScalar(e.s0 + (e.s1 - e.s0) * u); o.material.opacity = 0.9 * k; break;
        case 'spark':  e.vel.y -= 9 * dt; o.position.addScaledVector(e.vel, dt); o.material.opacity = k; o.scale.setScalar(e.s * k + 0.01); break;
        case 'smoke':  o.position.addScaledVector(e.vel, dt); o.scale.setScalar(e.s0 + (e.s1 - e.s0) * u); o.material.opacity = 0.55 * k; break;
        case 'splash': o.scale.setScalar(e.s0 + (e.s1 - e.s0) * u); o.material.opacity = 0.7 * k; break;
      }
      if (e.life <= 0) {
        this.scene.remove(o);
        o.material.dispose();               // geometries are shared, so only the material is disposed
        this.effects.splice(i, 1);
      }
    }
  }
}
