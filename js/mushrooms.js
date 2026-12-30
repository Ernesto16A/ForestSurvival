// Mushrooms on the old fallen trunks in the forest, see world.js. Every trunk has three on its first piece, as long as the axe leaves that there.
// This file remembers which are picked. They grow back.
import * as THREE from 'three';
import { SQUARE, trunksOf } from './world.js';
import { KINDS } from './items.js';

/** How many grow on one trunk. */
export const SHROOMS = 3;
const REGROW = 2 * 1440, REACH = 1.75, MOST = 180;      // game minutes until they are back, how far the player can reach, and how many are drawn
/** Where each of them stands: how far along the trunk, how far round it from the top, and how big it is drawn. */
const SPOTS = [[0.12, 0.5, 1.45], [0.42, -0.35, 1.8], [0.78, 0.3, 1.3]];

/** The patch on a trunk, { id, x, z, y, spots: [{ x, y, z, tilt, way, size }] }, with its middle where someone would look. */
function patch({ id, x, z, r, way }) {
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973; const side = h % 2 ? 1 : -1, sx = Math.sin(way), sz = Math.cos(way);
  const spots = SPOTS.map(([along, a, size], i) => { a = a * side + (h % (7 + i)) / 40; const out = Math.sin(a) * r * 0.93; return { x: x + sx * along + sz * out, y: r * 0.8 + Math.cos(a) * r * 0.93, z: z + sz * along - sx * out, tilt: a * 0.5, way, size: size * (0.9 + (h * (i + 3) % 17) / 80) }; });
  return { id, x: spots[1].x, z: spots[1].z, y: spots[1].y + 0.1, spots };
}

export class Mushrooms {
  constructor(scene, saved) {
    this.mesh = new THREE.InstancedMesh(KINDS.mushroom.geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), MOST); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; scene.add(this.mesh);
    this.reset(saved);
  }
  reset(saved) { this.picked = new Map(saved?.picked); this.near = []; this.stale = true; }
  /** Those that can be picked from here. */
  reach(pos) { return this.near.filter(p => Math.hypot(p.x - pos.x, p.z - pos.z) < REACH && this.ripe(p)); }
  ripe(p) { return !this.picked.has(p.id); }
  points(p) { return p.spots.map(({ x, y, z }) => ({ x, y: y + 0.1, z })); }
  pick(p, minutes) { this.picked.set(p.id, minutes + REGROW); this.stale = true; }
  /** The patch on a piece of a trunk, if it is still on it. */
  on(piece) { return this.near.find(p => p.id === piece && this.ripe(p)); }

  /** cut: how many pieces of old trunks are gone. Those have no mushrooms any more. */
  update(minutes, pos, cut) {
    const cx = Math.floor(pos.x / SQUARE), cz = Math.floor(pos.z / SQUARE);
    if (cx !== this.cx || cz !== this.cz || cut !== this.cut) { this.cx = cx; this.cz = cz; this.cut = cut; this.stale = true; }
    for (const [id, when] of this.picked) if (minutes >= when) { this.picked.delete(id); this.stale = true; }
    if (!this.stale) return;
    this.stale = false; this.near = []; this.mesh.position.set(cx * SQUARE, 0, cz * SQUARE); const at = new THREE.Object3D(); at.rotation.order = 'YXZ'; let n = 0;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) this.near.push(...trunksOf(cx + i, cz + j).map(patch));
    this.near.sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z));
    for (const p of this.near) if (this.ripe(p)) for (const s of p.spots) {
      if (n === MOST) break; const up = KINDS.mushroom.low * s.size - 0.02; at.rotation.set(0, s.way, -s.tilt); at.scale.setScalar(s.size); at.updateMatrix();
      const lift = new THREE.Vector3(0, up, 0).applyEuler(at.rotation); at.position.set(s.x - cx * SQUARE + lift.x, s.y + lift.y, s.z - cz * SQUARE + lift.z); at.updateMatrix(); this.mesh.setMatrixAt(n++, at.matrix);
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true;
  }
  save() { return { picked: [...this.picked] }; }
}
