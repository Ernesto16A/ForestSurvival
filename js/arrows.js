// Arrows in the air. One flies until it meets an animal, something solid or the ground, and then it is used up: it stays there for a moment and is gone.
import * as THREE from 'three';
import { groundAt, obstaclesAt } from './world.js';
import { handItem } from './items.js';

/** The three stages of a drawn bow. from: after how many seconds, fast: how fast the arrow flies, in metres a second, true: up to how far away it lands right where the bow was aimed, power: how much it hurts, like a stone, iron and steel sword. */
export const STAGES = [{ from: 0, fast: 18, true: 10, power: 1 }, { from: 0.6, fast: 30, true: 20, power: 2 }, { from: 1.2, fast: 46, true: 35, power: 3 }];
const FALL = 9, STEP = 0.12, FAR = 70, LONG = 0.62, STAYS = 2;      // STAYS: for how many seconds it is still seen where it landed
const UP = new THREE.Vector3(0, 1, 0);
/** What is solid at a point, out of a list from obstaclesAt. */
const solid = (list, p) => list.find(o => !o.sheep && !((o.top ?? 9) < p.y) && !((o.low ?? 0) > p.y) && Math.hypot(o.x - p.x, o.z - p.z) < o.r);

export class Arrows {
  /** beasts: gives the animals that can be hit as [{ kit, s, points, r }]. hit: called with one of those. missed(x, z), if it is set: called where one lands. */
  constructor(scene, items, beasts, hit) { this.scene = scene; this.items = items; this.beasts = beasts; this.hit = hit; this.list = []; }
  reset() { for (const a of this.list) this.scene.remove(a.mesh); this.list = []; }
  struck(list, p) { return list.find(b => b.points.some(q => Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < b.r)); }
  /** Where the middle of the view meets something. from: how far away from the camera to begin. */
  aim(camera, from) { return this.ray(camera.position, camera.getWorldDirection(new THREE.Vector3()), from).p; }
  /** The same for any line: gives the point, and what is there: a beast, something else, or nothing. d: which way, as long as 1. */
  ray(o, d, from, most = FAR) {
    let beast = null, met = false; const p = new THREE.Vector3(), beasts = this.beasts(); let near = [], at = -99;
    for (let t = from; t < most; t += from ? 0.2 : 0.1) { p.copy(o).addScaledVector(d, t); if (t - at > 8) { at = t; near = obstaclesAt(p.x, p.z); } beast = this.struck(beasts, p) ?? null; if (beast || p.y <= groundAt(p.x, p.z, p.y) || solid(near, p)) { met = true; break; } }
    return { p, beast, met };
  }
  /** from and to: where it starts and what it should hit. stage: one of STAGES. */
  shoot(from, to, { fast, true: sure, power }) {
    const v = new THREE.Vector3().subVectors(to, from), far = v.length() || 1; v.multiplyScalar(fast / far); v.y += FALL * Math.min(far, sure) / fast / 2;      // up a little, so that it comes down where it should
    const mesh = handItem('arrow'); mesh.position.copy(from); mesh.quaternion.setFromUnitVectors(UP, v.clone().normalize()); this.scene.add(mesh); this.list.push({ mesh, pos: new THREE.Vector3().copy(from), v, power, time: 0 });
  }
  update(dt) {
    if (!this.list.length) return; const beasts = this.beasts(), dir = new THREE.Vector3();
    for (const a of [...this.list]) {
      if (a.rest) { if ((a.rest -= dt) <= 0) this.drop(a); continue; }
      const { pos, v } = a, near = obstaclesAt(pos.x, pos.z), n = Math.max(1, Math.ceil(v.length() * dt / STEP)), h = dt / n; a.time += dt;
      for (let i = 0; i < n; i++) {
        const x = pos.x, y = pos.y, z = pos.z; pos.addScaledVector(v, h); v.y -= FALL * h; const beast = this.struck(beasts, pos), wall = !beast && solid(near, pos), floor = groundAt(pos.x, pos.z, y);
        if (!beast && !wall && pos.y > floor && a.time < 12) continue;
        if (wall) { pos.x = x; pos.z = z; } if (beast) this.drop(a); else this.missed?.(pos.x, pos.z), this.land(a, wall, groundAt(pos.x, pos.z, y)); if (beast) this.hit(beast, a.power); break;
      }
      if (a.rest || !this.list.includes(a)) continue; a.mesh.position.copy(pos); a.mesh.quaternion.setFromUnitVectors(UP, dir.copy(v).normalize());
    }
  }
  drop(a) { this.scene.remove(a.mesh); this.list.splice(this.list.indexOf(a), 1); }
  /** It sticks in the grass, or falls down flat when it met something. */
  land(a, falls, floor) {
    a.rest = STAYS; const { pos, v } = a, turn = Math.atan2(-v.x, v.z), y = Math.max(-0.05, floor), flat = falls || floor > 0.02;
    const lean = Math.min(-0.45, Math.atan2(v.y, Math.hypot(v.x, v.z))), back = flat ? 0 : Math.cos(lean) * LONG * 0.4;      // lean: how steeply it points down
    a.mesh.position.set(pos.x + Math.sin(turn) * back, y + (flat ? 0.02 : -Math.sin(lean) * LONG * 0.4), pos.z - Math.cos(turn) * back); a.mesh.quaternion.setFromUnitVectors(UP, new THREE.Vector3(-Math.sin(turn) * Math.cos(flat ? 0 : lean), flat ? 0 : Math.sin(lean), Math.cos(turn) * Math.cos(flat ? 0 : lean)));
  }
}
