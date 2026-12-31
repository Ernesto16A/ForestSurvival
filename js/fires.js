// Campfires: a ring of stones with sticks in the middle. Every stick burns for one game hour.
import * as THREE from 'three';
import { TALL, groundAt, obstaclesNear, setPlaced } from './world.js';
import { handItem } from './items.js';

export const NEEDS = { stone: 5, stick: 3 };
const LOG = 4;               // a log burns as long as this many sticks
const HOUR = 60, MOST = 10, SIZE = 0.52;      // game minutes in a stick, the most sticks a fire holds, radius of the ring in metres
const flameGeo = new THREE.ConeGeometry(0.13, 1, 6); flameGeo.translate(0, 0.5, 0);
const flameMats = ['#ff6a1a', '#ff9a26', '#ffd76a'].map(color => new THREE.MeshBasicMaterial({ color, toneMapped: false }));
const sparkGeo = new THREE.TetrahedronGeometry(0.014), sparkMat = new THREE.MeshBasicMaterial({ color: '#ffb84d', toneMapped: false });
const ashMat = new THREE.MeshLambertMaterial({ color: '#2b241f' }), ashGeo = new THREE.CircleGeometry(SIZE * 0.95, 12); ashGeo.rotateX(-Math.PI / 2);
const glowMat = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,150,60,.55)'); r.addColorStop(0.4, 'rgba(255,110,30,.16)'); r.addColorStop(1, 'rgba(255,90,20,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
})();
// Where the flames stand: x, z, height, width, colour.
const FLAMES = [[0, 0, 0.85, 1.15, 0], [0.1, 0.07, 0.6, 0.9, 0], [-0.1, 0.06, 0.66, 0.95, 0], [0.02, -0.11, 0.56, 0.9, 1], [0.03, 0.04, 0.56, 0.75, 1], [-0.03, 0, 0.36, 0.6, 2]];

const ghostly = color => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, depthWrite: false });
export const GHOST = ghostly('#7cc8ff'), BLOCKED = ghostly('#ff5a48');
/** Lays out the ring and the sticks. Whatever is there less than needed is drawn with the ghost material. */
function arrange(pieces, stones, sticks, wanted, ghost) {
  pieces.clear();
  const put = (m, parent, real) => { if (!real) { m.material = ghost; m.castShadow = m.receiveShadow = false; } parent.add(m); };
  for (let i = 0; i < NEEDS.stone; i++) {
    const a = i / NEEDS.stone * Math.PI * 2 + 0.3, m = handItem('stone'); m.scale.set(1.75, 1.6, 1.5);
    m.position.set(Math.cos(a) * SIZE * 0.85, 0.09, Math.sin(a) * SIZE * 0.85); m.rotation.y = -a + Math.PI / 2 + i; put(m, pieces, i < stones);
  }
  for (let i = 0; i < Math.max(sticks, wanted); i++) {     // leaning together in the middle
    const lean = new THREE.Group(), m = handItem('stick'); m.rotation.set(0.62, 0, 0); m.position.set(0, 0.29, -0.17); m.scale.setScalar(0.9);
    lean.rotation.y = i * 2.2 + 0.4; put(m, lean, i < sticks); pieces.add(lean);
  }
}
/** The see-through campfire that is moved around before it is placed. */
export function ghostFire() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, 0, 0, NEEDS.stick, yes ? GHOST : BLOCKED); } } };
}

export class Fires {
  constructor(scene, saved, calm) {
    this.scene = scene; this.calm = calm; this.list = []; this.clock = 0;
    // Two lights, always there so that nothing has to be rebuilt when a fire is lit. They go to the closest fires.
    this.lights = [0, 1].map(() => { const l = new THREE.PointLight('#ff8a3c', 0, 30, 1.15); scene.add(l); return l; });
    this.reset(saved);
  }
  reset(saved) {
    for (const f of this.list) this.scene.remove(f.group);
    this.home = saved?.home ?? null;      // the fire lit last
    this.list = (saved?.list ?? []).map(s => this.make(s)); this.settle();
  }
  settle() { setPlaced('fires', this.list.filter(f => f.stones || f.fuel).map(f => ({ x: f.x, z: f.z, r: SIZE + 0.05, top: TALL }))); }

  make({ x, z, stones = 0, fuel = 0, lit = false }) {
    const group = new THREE.Group(), pieces = new THREE.Group(), flames = new THREE.Group(), ash = new THREE.Mesh(ashGeo, ashMat);
    group.position.set(x, groundAt(x, z), z); ash.position.y = 0.012; ash.receiveShadow = true;
    for (const [fx, fz, , , c] of FLAMES) { const m = new THREE.Mesh(flameGeo, flameMats[c]); m.position.set(fx, 0.04, fz); flames.add(m); }
    const sparks = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(sparkGeo, sparkMat); flames.add(m); return m; });
    const glow = new THREE.Sprite(glowMat); glow.position.y = 0.5; flames.add(glow);
    group.add(ash, pieces, flames); flames.visible = false; this.scene.add(group);
    const f = { x, z, stones, fuel, lit, group, pieces, flames, sparks, glow, shown: '', size: lit ? 1 : 0 };
    this.dress(f);
    return f;
  }
  sticks(f) { return Math.ceil(f.fuel / HOUR - 1e-6); }
  /** Whether it is more than a blueprint. */
  laid(f) { return f.stones >= NEEDS.stone; }
  ready(f) { return !f.lit && f.stones >= NEEDS.stone && this.sticks(f) >= NEEDS.stick; }
  /** Shows the stones and sticks that are in it, and ghosts of the ones it still needs. */
  dress(f) {
    const n = Math.min(6, this.sticks(f)), key = [f.stones, n, f.lit].join();
    if (key === f.shown) return;
    f.shown = key; arrange(f.pieces, f.stones, n, f.lit ? 0 : NEEDS.stick, GHOST); f.group.children[0].visible = f.stones + n > 0;
  }

  reach(pos) { return this.list.filter(f => Math.hypot(f.x - pos.x, f.z - pos.z) < 1.95); }
  /** Why a fire can't be laid here, or null when it can. */
  check(x, z, things) {
    const hit = this.list.some(f => Math.hypot(f.x - x, f.z - z) < SIZE * 2 + 0.4) || obstaclesNear(x, z).some(o => Math.hypot(o.x - x, o.z - z) < o.r + SIZE + 0.15) || things.some(o => Math.hypot(o.x - x, o.z - z) < SIZE + 0.2);
    return hit ? 'Something is in the way' : null;
  }
  /** Marks out a fire. It is only a blueprint until stones and sticks are brought to it. */
  lay(x, z) { this.list.push(this.make({ x, z })); }
  /** Takes it apart. Gives back how many stones and sticks were in it. */
  remove(f) {
    this.scene.remove(f.group); this.list.splice(this.list.indexOf(f), 1); this.settle();
    if (this.home && this.home.x === f.x && this.home.z === f.z) this.home = null;
    return { stone: f.stones, stick: Math.floor(f.fuel / HOUR + 0.01) };
  }
  takes(f, kind) { return kind === 'stone' ? f.stones < NEEDS.stone : kind === 'stick' ? f.fuel <= (MOST - 1) * HOUR : kind === 'log' && f.fuel <= (MOST - LOG) * HOUR; }
  add(f, kind) { if (kind === 'stone') f.stones++; else f.fuel += kind === 'log' ? LOG * HOUR : HOUR; this.dress(f); this.settle(); }

  /** The closest fire around a place that burns, or that still burned ago minutes earlier. */
  glows(x, z, far, ago = 0) { let best = null; for (const f of this.list) { const off = Math.hypot(f.x - x, f.z - z); if (off < far && (f.lit || this.clock - f.ended < ago)) { far = off; best = f; } } return best; }
  /** The rain of a storm puts out what isn't under a roof. The sticks stay. Gives how many. */
  drown(roofed) { let n = 0; for (const f of this.list) if (f.lit && !roofed(f.x, f.z)) { f.lit = false; f.ended = this.clock; n++; } return n; }
  light(f) { f.lit = true; this.home = { x: f.x, z: f.z }; }

  /** passed: game minutes since the last call. */
  update(passed, dt, time, pos) {
    const pace = this.calm ? 0.35 : 1; this.clock += passed;
    for (const f of this.list) {
      if (f.lit) { const left = f.fuel - passed; f.fuel = Math.max(0, left); if (!f.fuel) { f.lit = false; f.ended = this.clock + left; } } this.dress(f);
      const want = f.lit ? 0.45 + 0.55 * Math.min(1, f.fuel / 45) : 0;      // sinks during its last hour
      f.size += (want - f.size) * (1 - Math.exp(-2.5 * dt)); f.flames.visible = f.size > 0.02;
      if (!f.flames.visible || Math.hypot(f.x - pos.x, f.z - pos.z) > 170) continue;
      FLAMES.forEach(([, , h, w], i) => {
        const m = f.flames.children[i], t = time * pace, wave = Math.sin(t * (7 + i) + i * 2) * 0.16 + Math.sin(t * 13.7 + i * 5) * 0.09;
        m.scale.set(w * 1.15 * f.size, h * 1.2 * f.size * (1 + wave), w * 1.15 * f.size); m.rotation.set(Math.sin(t * 3.1 + i) * 0.1, t * 0.7 + i, Math.cos(t * 2.7 + i * 3) * 0.1);
      });
      f.sparks.forEach((m, i) => {
        const u = (time * pace * (0.45 + i % 3 * 0.12) + i * 0.37) % 1;
        m.position.set(Math.sin(i * 9 + u * 4) * (0.06 + u * 0.16), 0.3 + u * 1.5 * f.size, Math.cos(i * 7 + u * 5) * (0.06 + u * 0.16)); m.scale.setScalar(f.size * (1 - u)); m.rotation.y = u * 9;
      });
      f.glow.scale.setScalar(3.4 * f.size);
    }
    const lit = this.list.filter(f => f.size > 0.02).sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z));
    this.lights.forEach((l, i) => {
      const f = lit[i]; if (!f) { l.intensity = 0; return; }
      l.position.set(f.x, f.group.position.y + 1.5, f.z);
      l.intensity = 13 * f.size * (1 + (Math.sin(time * 9.1 + i) * 0.07 + Math.sin(time * 15.3) * 0.05) * pace);
    });
  }
  save() { return { home: this.home, list: this.list.map(({ x, z, stones, fuel, lit }) => ({ x, z, stones, fuel, lit })) }; }
}
