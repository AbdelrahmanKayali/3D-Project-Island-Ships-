import * as THREE from 'three';
import { smoothstep } from './utils.js';

// Colour/intensity "palettes" for night, twilight (sunrise/sunset) and day.
const C = h => new THREE.Color(h);
const PAL = {
  night: { top: C(0x050a1e), hor: C(0x0c1838), water: C(0x082a52), cloud: C(0x2a3350), amb: 0.15, hemi: 0.3 },
  twi:   { top: C(0x3a4c86), hor: C(0xFF9A5C), water: C(0x145a8a), cloud: C(0xFFC9A0), amb: 0.3,  hemi: 0.8 },
  day:   { top: C(0x2E86DE), hor: C(0xBFE3F5), water: C(0x1b7fbf), cloud: C(0xFFFFFF), amb: 0.4,  hemi: 1.2 },
};
const SUN_DAY = C(0xFFF0D0), SUN_LOW = C(0xFF8A3D);

// One full day lasts DAY_SECONDS of real time. Handles sun, moon, stars, sky, fog, lights and sea colour.
export class DayNight {
  constructor(o) {
    Object.assign(this, o);        // scene, sky, sunDisc, moonDisc, stars, ambient, hemi, sun, moon, water, clouds
    this.DAY_SECONDS = 240;
    this.tod = 0.33;               // time of day 0..1 (0.25 = 6am, 0.5 = noon, 0.75 = 6pm)
    this.night = 0;                // 0 = full day, 1 = full night (used by other code)
    this.sunDir = new THREE.Vector3();
    this.label = '';
    this._top = new THREE.Color(); this._hor = new THREE.Color(); this._c = new THREE.Color();
  }

  skip(amount = 0.125) { this.tod = (this.tod + amount) % 1; }

  _mix(key, nightW, dayW, target) {         // blend palette colour: night -> twilight -> day
    return target.copy(PAL.night[key]).lerp(PAL.twi[key], nightW).lerp(PAL.day[key], dayW);
  }

  update(dt, tx, tz) {
    this.tod = (this.tod + dt / this.DAY_SECONDS) % 1;
    const phi = (this.tod - 0.25) * Math.PI * 2;
    this.sunDir.set(Math.cos(phi), Math.sin(phi), 0.35).normalize();
    const e = this.sunDir.y;                                   // sun elevation: +1 noon, -1 midnight

    const twiW = smoothstep(-0.2, 0.0, e);                     // 0 deep night -> 1 at the horizon
    const dayW = smoothstep(0.05, 0.35, e);                    // 0 at horizon -> 1 high sun
    this.night = 1 - twiW;

    // sky gradient, fog and background follow the horizon colour
    const top = this._mix('top', twiW, dayW, this._top);
    const hor = this._mix('hor', twiW, dayW, this._hor);
    const attr = this.sky.geometry.attributes.color, k = this.sky.userData.k;
    for (let i = 0; i < k.length; i++) {
      this._c.copy(hor).lerp(top, k[i]);
      attr.setXYZ(i, this._c.r, this._c.g, this._c.b);
    }
    attr.needsUpdate = true;
    this.scene.fog.color.copy(hor);
    this.scene.background.copy(hor);

    // lights
    this.ambient.intensity = PAL.night.amb + (PAL.twi.amb - PAL.night.amb) * twiW + (PAL.day.amb - PAL.twi.amb) * dayW;
    this.hemi.intensity = PAL.night.hemi + (PAL.twi.hemi - PAL.night.hemi) * twiW + (PAL.day.hemi - PAL.twi.hemi) * dayW;
    this.sun.intensity = 3.0 * smoothstep(-0.08, 0.3, e);
    this.sun.color.copy(SUN_LOW).lerp(SUN_DAY, smoothstep(0.0, 0.4, e));
    this.moon.intensity = 0.9 * smoothstep(0.02, -0.25, e);

    const moonDir = this.sunDir.clone().negate();
    this.sun.position.set(tx + this.sunDir.x * 120, this.sunDir.y * 120, tz + this.sunDir.z * 120);
    this.moon.position.set(tx + moonDir.x * 120, moonDir.y * 120, tz + moonDir.z * 120);

    // sun, moon, stars (they sit on the sky dome which follows the camera)
    this.sunDisc.position.copy(this.sunDir).multiplyScalar(400);
    this.sunDisc.visible = e > -0.12;
    this.sunDisc.material.color.copy(SUN_LOW).lerp(C(0xFFF3B0), smoothstep(0.0, 0.3, e));
    this.moonDisc.position.copy(moonDir).multiplyScalar(400);
    this.moonDisc.visible = moonDir.y > -0.12;
    this.stars.material.opacity = smoothstep(0.05, -0.2, e);
    this.stars.visible = this.stars.material.opacity > 0.01;
    this.stars.rotation.z = phi * 0.4;

    // sea and clouds
    this._mix('water', twiW, dayW, this.water.material.color);
    this._mix('cloud', twiW, dayW, this.clouds.userData.mat.color);

    const hour = this.tod * 24, hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
    this.label = `${e > 0 ? '\u2600' : '\u263E'} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
}
