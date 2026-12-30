// Berry bushes. The world decides where the wild ones grow, this file remembers which are picked and which are chopped away, and
// has those that the player planted, see planting.js.
import * as THREE from 'three';
import { bushesOf, SQUARE, lumpy } from './world.js';

/** How many handfuls of berries one bush gives. */
export const BERRIES = 3;
const CHOPS = 3;                         // how many blows of the axe a bush takes
const REGROW = 2 * 1440, REACH = 1.75;      // game minutes until the berries are back, and how far the player can reach
const body = lumpy(new THREE.IcosahedronGeometry(1, 1), 0.45, 9); body.scale(0.72, 0.6, 0.72); body.translate(0, 0.42, 0);
const berries = (() => {      // on the corners of the bush, two or three together
  const p = body.attributes.position, spots = new Map(), out = [], ball = new THREE.OctahedronGeometry(0.046, 0).attributes.position.array;
  for (let i = 0; i < p.count; i++) spots.set([p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), [p.getX(i), p.getY(i), p.getZ(i)]);
  [...spots.values()].filter(s => s[1] > 0.25).forEach(([x, y, z], i) => {
    for (let k = 0; k < 2 + i % 2; k++) for (let j = 0; j < ball.length; j += 3) out.push(x * 1.02 + ball[j] + Math.sin(i * 3 + k * 2.1) * 0.05 * k, y + ball[j + 1] + k * 0.035, z * 1.02 + ball[j + 2] + Math.cos(i * 5 + k * 2.1) * 0.05 * k);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); g.computeVertexNormals();
  return g;
})();

const GREEN = '#3f6b3a';
/** How a planted one looks, by its seed. */
const lookOf = seed => ({ turn: seed % 628 / 100, size: 0.85 + seed % 1000 / 2500 });
/** The same as treeModel in world.js, for a sapling that grows into a bush. The player can push through it. */
export function bushModel(seed) {
  const { turn, size } = lookOf(seed), at = new THREE.Object3D(); at.rotation.y = turn; at.scale.setScalar(size); at.updateMatrix();
  return { pieces: [{ geo: body, m: at.matrix.toArray(), color: new THREE.Color(GREEN) }], solid: null };
}

export class Bushes {
  constructor(scene, saved) {
    this.group = new THREE.Group(); scene.add(this.group);
    const pool = (geo, color) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: true }), 200); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); return m; };
    this.leaves = pool(body, GREEN); this.berries = pool(berries, '#d3222f'); this.berries.castShadow = false;
    this.reset(saved);
  }
  /** Older games only saved the list of picked ones. planted: { id, x, z, seed }. */
  reset(saved) {
    const s = Array.isArray(saved) ? { picked: saved } : saved ?? {};
    this.picked = new Map(s.picked); this.gone = new Set(s.gone); this.planted = (s.planted ?? []).map(b => ({ ...b, ...lookOf(b.seed) })); this.blows = new Map(); this.near = []; this.stale = true;
  }
  /** A planted one is fully grown, with berries on it. */
  add({ id, x, z, seed }) { this.planted.push({ id: 'b' + id, x, z, seed, ...lookOf(seed) }); this.stale = true; }
  /** The bushes with berries that the player could reach. */
  reach(pos) { return this.close(pos).filter(b => this.ripe(b)); }
  /** All around a place anywhere in the world, also far from the player. */
  at(x, z) { const cx = Math.floor(x / SQUARE), cz = Math.floor(z / SQUARE); return [...this.planted, ...[-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => bushesOf(cx + i, cz + j).filter(b => !this.gone.has(b.id))))].filter(b => Math.hypot(b.x - x, b.z - z) < 30); }
  /** The ones in one square of the world. */
  inSquare(cx, cz) { return [...bushesOf(cx, cz).filter(b => !this.gone.has(b.id)), ...this.planted.filter(b => Math.floor(b.x / SQUARE) === cx && Math.floor(b.z / SQUARE) === cz)]; }
  stands(b) { return this.planted.includes(b) || !b.seed && !this.gone.has(b.id); }
  /** All that are in reach, for the axe. */
  close(pos) { return this.near.filter(b => Math.hypot(b.x - pos.x, b.z - pos.z) < REACH); }
  ripe(b) { return !this.picked.has(b.id); }
  pick(b, minutes) { this.picked.set(b.id, minutes + REGROW); this.stale = true; }

  /** One blow of the axe. Gives whether the bush is gone. */
  chop(b, power = 1) {
    const n = (this.blows.get(b.id) ?? 0) + power; if (n < CHOPS) { this.blows.set(b.id, n); return false; }
    this.blows.delete(b.id); this.picked.delete(b.id); if (this.planted.includes(b)) this.planted.splice(this.planted.indexOf(b), 1); else this.gone.add(b.id);
    this.near = this.near.filter(o => o !== b); this.stale = true; return true;
  }

  update(minutes, pos) {
    const cx = Math.floor(pos.x / SQUARE), cz = Math.floor(pos.z / SQUARE);
    if (cx !== this.cx || cz !== this.cz) { this.cx = cx; this.cz = cz; this.stale = true; }
    for (const [id, when] of this.picked) if (minutes >= when) { this.picked.delete(id); this.stale = true; }
    if (!this.stale) return;
    this.stale = false; this.near = []; this.group.position.set(cx * SQUARE, 0, cz * SQUARE);
    const at = new THREE.Object3D(); let ripe = 0;
    this.near.push(...this.planted.filter(b => Math.abs(b.x - pos.x) < 160 && Math.abs(b.z - pos.z) < 160));
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) this.near.push(...bushesOf(cx + i, cz + j).filter(b => !this.gone.has(b.id)));
    this.near.length = Math.min(this.near.length, 200);
    this.near.forEach((b, i) => {
      at.position.set(b.x - cx * SQUARE, 0, b.z - cz * SQUARE); at.rotation.y = b.turn; at.scale.setScalar(b.size); at.updateMatrix();
      this.leaves.setMatrixAt(i, at.matrix); if (!this.picked.has(b.id) && Math.hypot(b.x - pos.x, b.z - pos.z) < 100) this.berries.setMatrixAt(ripe++, at.matrix);
    });
    this.leaves.count = this.near.length; this.berries.count = ripe; this.leaves.instanceMatrix.needsUpdate = this.berries.instanceMatrix.needsUpdate = true;
  }
  save() { return { picked: [...this.picked], gone: [...this.gone], planted: this.planted.map(({ id, x, z, seed }) => ({ id, x, z, seed })) }; }
}
