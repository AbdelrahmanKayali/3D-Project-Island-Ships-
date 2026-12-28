import * as THREE from 'three';
import { clamp, angleDiff, waveY } from './utils.js';

// One enemy pirate ship. It patrols in a circle around the main island and
// chases + shoots the player's ship when it gets close.
export class EnemyShip {
  constructor(ship, orbitR, startAngle) {
    this.ship = ship;
    this.orbitR = orbitR;
    this.hp = 3;
    this.state = 'alive';          // alive -> sinking -> gone
    this.sinkT = 0;
    this.cooldown = 2 + Math.random() * 3;
    this.phase = Math.random() * 6;
    this.mode = 'patrol';
    ship.position.set(Math.cos(startAngle) * orbitR, 0, Math.sin(startAngle) * orbitR);
    // Counter-clockwise tangent: forward = (cos h, -sin h) must equal (-sin a, cos a)
    this.h = -startAngle - Math.PI / 2;
  }

  get alive() { return this.state === 'alive'; }

  takeHit() {
    if (!this.alive) return false;
    this.hp--;
    if (this.hp <= 0) { this.state = 'sinking'; return true; }   // true = just sunk
    return false;
  }

  // ctx: { target:Vector3, targetActive, blocked(x,z,h), fire(from, target), remove(ship) }
  update(dt, t, ctx) {
    const ship = this.ship, p = ship.position;
    if (this.state === 'sinking') {
      this.sinkT += dt;
      p.y -= dt * 1.1;
      ship.rotation.z += dt * 0.3;
      ship.rotation.x += dt * 0.12;
      if (this.sinkT > 5) { this.state = 'gone'; ctx.remove(ship); }
      return;
    }
    if (this.state !== 'alive') return;

    const dx = ctx.target.x - p.x, dz = ctx.target.z - p.z;
    const dist = Math.hypot(dx, dz);
    let tx, tz, speed;
    if (ctx.targetActive && dist < 70) {
      this.mode = 'chase';
      if (dist > 20) { tx = ctx.target.x; tz = ctx.target.z; speed = 5.5; }          // close the distance
      else {                                                                         // circle for a broadside
        const hd = Math.atan2(-dz, dx) + Math.PI / 2;
        tx = p.x + Math.cos(hd) * 10; tz = p.z - Math.sin(hd) * 10; speed = 4;
      }
    } else {
      this.mode = 'patrol';
      const a = Math.atan2(p.z, p.x);
      tx = Math.cos(a + 0.35) * this.orbitR; tz = Math.sin(a + 0.35) * this.orbitR; speed = 3.8;
    }

    const wanted = Math.atan2(-(tz - p.z), tx - p.x);
    this.h += clamp(angleDiff(this.h, wanted), -0.9 * dt, 0.9 * dt);
    const nx = p.x + Math.cos(this.h) * speed * dt, nz = p.z - Math.sin(this.h) * speed * dt;
    if (!ctx.blocked(nx, nz, this.h)) { p.x = nx; p.z = nz; } else { this.h += 0.8 * dt; }

    p.y = waveY(p.x, p.z, t) + 0.15;
    ship.rotation.set(Math.sin(t * 1.3 + this.phase) * 0.03, this.h, Math.sin(t * 1.1 + this.phase) * 0.05);

    this.cooldown -= dt;
    if (ctx.targetActive && dist < 46 && this.cooldown <= 0) {
      ctx.fire(new THREE.Vector3(p.x, p.y + 2.8, p.z), ctx.target);
      this.cooldown = 3.2 + Math.random() * 1.6;
    }
  }
}
