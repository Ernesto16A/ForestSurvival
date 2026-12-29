// The pistol and the rifle: what a shot looks like. A bullet is there at once, so nothing flies: a flash at the muzzle, a thin line of light, and dust or wool where it lands.
import * as THREE from 'three';
import { baseOf, KINDS } from './items.js';

export const isGun = kind => !!KINDS[baseOf(kind ?? '')]?.gun;
/** What fits in a gun: { mag, holds, far, power, wait }. */
export const gunOf = kind => KINDS[kind].gun;
const LOAD = 0.7, LINE = 0.07, FLASH = 0.05, UP = new THREE.Vector3(0, 1, 0);
const light = color => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, fog: false });

export class Guns {
  constructor(scene) {
    this.line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1, 0.012), light('#ffe7a3')); this.flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), light('#ffd05a'));
    for (const m of [this.line, this.flash]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
    this.wait = 0; this.time = 9;
  }
  get ready() { return this.wait <= 0; }
  /** A magazine is put in: it takes a moment. */
  load() { this.wait = LOAD; }
  /** from: the muzzle, to: where the bullet lands. */
  shoot(from, to, kind) {
    const v = new THREE.Vector3().subVectors(to, from), far = v.length() || 1; this.wait = gunOf(kind).wait; this.time = 0;
    this.line.position.copy(from).addScaledVector(v, 0.5); this.line.scale.set(1, far, 1); this.line.quaternion.setFromUnitVectors(UP, v.divideScalar(far)); this.flash.position.copy(from).addScaledVector(v, 0.05); this.flash.quaternion.copy(this.line.quaternion); this.flash.scale.set(1, 1.7, 1); this.show();
  }
  show() { this.line.visible = this.time < LINE; this.flash.visible = this.time < FLASH; this.line.material.opacity = 0.85 * Math.max(0, 1 - this.time / LINE); }
  update(dt) { this.wait = Math.max(0, this.wait - dt); if (this.time > 1) return; this.time += dt; this.show(); }
  reset() { this.wait = 0; this.time = 9; this.show(); }
}
