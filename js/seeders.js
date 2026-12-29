// What a tractor takes over a field, two squares wide. The cultivator, which it pulls, loosens the squares that were harvested, and the seeder, which hangs on its back,
// sows the ones that are loose with what is in its box. They are up on the road, and go down in the work mode of the tractor. Neither makes new squares, only the hoe does that, and what is growing is left alone.
import * as THREE from 'three';
import { bench, C, TYRE, weld } from './truck.js';
import { cropOf } from './fields.js';

/** What they are made of. */
export const SEEDER = { beam: 2, panel: 2, iron: 4 }, CULTIVATOR = { beam: 2, wheel: 2, iron: 4 };
/** most: how many seeds the box holds, half: how far to each side they reach. bar: how far the hitch is ahead of the middle, at: where along it they work, first for the cultivator, then for the seeder. */
export const DRILL = { most: 100, half: 0.98, bar: { cultivator: 2.3, seeder: 0.38 }, at: { cultivator: -0.6, seeder: -0.4 } };
const LIFT = 0.26, PACE = 0.45;      // LIFT: how high it is when it doesn't work, PACE: how fast it goes up and down
const FLOOR = 0.9, RIM = 1.4, DEEP = 0.52, COLORS = { seeds: '#c9a468', cornseed: '#f2c230', carrot: '#e8762b', potato: '#b98a4e' };

export function buildCultivator(has, ghost) {
  const { root, body, piece, add, box } = bench(has, ghost), spins = [], tines = new THREE.Group(), bar = DRILL.bar.cultivator; body.add(tines);
  // One beam is the axle with the frame, the other the drawbar with the leg it stands on.
  piece('beam', 0); box(C.dark, 1.5, 0.1, 0.1, 0, TYRE, 0); box(C.green, 1.94, 0.1, 0.12, 0, 0.8, 0.16); box(C.green, 1.94, 0.1, 0.12, 0, 0.8, -0.46); for (const s of [-1, 1]) { box(C.green, 0.1, 0.09, 0.52, s * 0.5, 0.8, -0.15); box(C.dark, 0.09, 0.32, 0.12, s * 0.5, 0.6, 0); box(C.green, 0.1, 0.09, 0.62, s * 0.62, 0.8, -0.72); }
  piece('beam', 1); box(C.dark, 0.12, 0.1, 0.52, 0, 0.56, bar - 0.22); for (const s of [-1, 1]) { const g = box(C.green, 0.09, 0.1, 1.92, s * 0.27, 0.68, 1.09); g.rotation.set(0.12, -s * 0.24, 0, 'YXZ'); }
  add(new THREE.TorusGeometry(0.09, 0.03, 6, 12), C.metal, 0, 0.6, bar).rotation.x = Math.PI / 2;
  const stand = [box(C.metal, 0.07, 0.54, 0.07, 0, 0.27, bar - 0.4), box(C.metal, 0.22, 0.04, 0.22, 0, 0.02, bar - 0.4)];
  // Four iron bars are strong tines in two rows.
  for (const [row, z] of [-0.36, -0.86].entries()) {
    piece('iron', row * 2); box(C.ochre, 1.92, 0.09, 0.09, 0, 0.56, z, tines); for (const s of [-1, 1]) box(C.ochre, 0.07, 0.24, 0.07, s * 0.62, 0.66, z, tines);
    for (let i = 0; i < 4; i++) { const x = (i * 2 + row - 3.5) * 0.25; piece('iron', row * 2 + (i >> 1)); box(C.metal, 0.06, 0.4, 0.07, x, 0.34, z - 0.06, tines).rotation.x = 0.3; box(C.metal, 0.058, 0.2, 0.06, x, 0.1, z - 0.06, tines).rotation.x = -0.55; box(C.dark, 0.16, 0.13, 0.03, x, 0.05, z + 0.005, tines).rotation.x = -0.75; }
  }
  const tyre = new THREE.CylinderGeometry(TYRE, TYRE, 0.2, 14).rotateZ(Math.PI / 2), hub = new THREE.CylinderGeometry(0.2, 0.2, 0.22, 8).rotateZ(Math.PI / 2);
  for (const [i, s] of [[0, -1], [1, 1]]) { const spin = new THREE.Group(); spin.position.set(s * 0.76, TYRE, 0); root.add(spin); piece('wheel', i); add(tyre, C.tyre, 0, 0, 0, spin); add(hub, C.hub, 0, 0, 0, spin); box(C.dark, 0.23, 0.08, 0.28, 0, 0, 0, spin); spins.push(spin); }
  tines.position.y = LIFT; weld(tines); weld(body, tines, ...stand);
  return { root, body, spins, stand, tines };
}

/** All of it goes up and down on the arms of the tractor. Loose it stands on two legs and its discs. */
export function buildSeeder(has, ghost) {
  const { root, body, piece, add, box } = bench(has, ghost), tines = new THREE.Group(); body.add(tines);
  // One beam is the frame, the other the arms to the tractor: two low ones and one in the middle above.
  piece('beam', 0); for (const z of [0.24, -0.2]) box(C.green, 1.94, 0.1, 0.1, 0, 0.82, z, tines); for (const s of [-1, 1]) box(C.green, 0.1, 0.09, 0.36, s * 0.72, 0.82, 0.02, tines);
  piece('beam', 1); for (const s of [-1, 1]) { box(C.dark, 0.09, 0.66, 0.08, s * 0.3, 0.73, 0.35, tines); box(C.metal, 0.06, 0.07, 0.5, s * 0.3, 0.44, 0.62, tines); } box(C.dark, 0.52, 0.09, 0.07, 0, 1.0, 0.35, tines); box(C.metal, 0.05, 0.05, 0.5, 0, 1.0, 0.62, tines);
  const stand = [-1, 1].flatMap(s => [box(C.metal, 0.06, 0.78, 0.06, s * 0.84, 0.39, 0.24, tines), box(C.metal, 0.18, 0.04, 0.18, s * 0.84, 0.02, 0.24, tines)]);
  // Two panels are the box for the seeds, which is open at the top.
  piece('panel', 0); box(C.ochre, 1.8, 0.04, DEEP - 0.04, 0, FLOOR, 0, tines); for (const s of [-1, 1]) box(C.ochre, 1.8, RIM - FLOOR, 0.04, 0, (RIM + FLOOR) / 2, s * DEEP / 2, tines);
  piece('panel', 1); for (const s of [-1, 1]) box(C.ochre, 0.04, RIM - FLOOR + 0.03, DEEP + 0.06, s * 0.92, (RIM + FLOOR) / 2, 0, tines); box(C.trim, 0.5, 0.18, 0.02, 0, 1.2, -DEEP / 2 - 0.03, tines);
  // Four iron bars are discs that open a groove, with a tube behind each that the seeds come down through.
  const at = DRILL.at.seeder; piece('iron', 0); box(C.metal, 1.9, 0.07, 0.07, 0, 0.62, at + 0.08, tines); for (const s of [-1, 1]) box(C.metal, 0.07, 0.2, 0.17, s * 0.6, 0.71, at + 0.14, tines);
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.25; piece('iron', i >> 1); box(C.metal, 0.045, 0.5, 0.06, x, 0.36, at + 0.07, tines).rotation.x = 0.16; add(new THREE.CylinderGeometry(0.13, 0.13, 0.026, 12), C.dark, x + 0.036, 0.13, at + 0.05, tines).rotation.z = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.8, 5), C.lead, x, 0.5, at - 0.0, tines).rotation.x = 0.3;
  }
  weld(tines, ...stand); weld(body, tines); let heap = null;
  return { root, body, spins: [], stand, tines,
    /** Shows the seeds in the box. */
    fill(kind, n) { if (!heap) { if (!n) return; heap = new THREE.Mesh(new THREE.BoxGeometry(1.79, 1, DEEP - 0.045), new THREE.MeshLambertMaterial()); heap.receiveShadow = true; tines.add(heap); } heap.visible = n > 0; if (!n) return; const high = 0.04 + 0.38 * n / DRILL.most; heap.scale.y = high; heap.position.set(0, FLOOR + 0.021 + high / 2, 0); heap.material.color.set(COLORS[kind]); } };
}

export class Seeders {
  /** spray: throws up soil at a place. */
  constructor(trailers, fields, spray) { Object.assign(this, { trailers, fields, spray }); }
  /** Whether it has something to do on a square. */
  wants(t, f) { return t.kind === 'cultivator' ? f.spent : t.seeds.n > 0 && this.fields.ready(f); }
  /** How much is in it, as { kind, n }. */
  add(t, kind) { t.seeds = { kind, n: t.seeds.n + 1 }; }
  take(t) { const { kind, n } = t.seeds; t.seeds = { kind: n > 1 ? kind : null, n: n - 1 }; return kind; }
  /** Why a kind of seed doesn't go in, or null. */
  refusal(t, kind, many) { const { seeds } = t; return seeds.n && seeds.kind !== kind ? `There are ${many(seeds.kind)} in the seeder. Take them out first` : seeds.n >= DRILL.most ? 'The seeder is full' : null; }
  update(dt, say) {
    for (const t of this.trailers.list) {
      if (t.kind !== 'seeder' && t.kind !== 'cultivator' || !t.done) continue; const v = t.truck?.driver ? t.speed : 0, at = DRILL.at[t.kind], down = !!t.truck?.works;
      if (down && v > 0.1 && t.pos.y < 0.1 && t.tines.position.y < 0.08) for (const f of this.fields.list) {
        const dx = f.x - t.x, dz = f.z - t.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4 || Math.abs(dx * t.cos - dz * t.sin) > DRILL.half || !this.wants(t, f)) continue;
        const along = dx * t.sin + dz * t.cos - at; if (along < -v * dt - 0.15 || along > 0.1) continue;
        if (f.spent) this.fields.till(f.x, f.z); else { this.fields.sow(f, cropOf(this.take(t))); if (!t.seeds.n) say('The seeder is empty'); } this.spray(f);
      }
      const y = t.tines.position.y, goal = down || t.model.fixed && !t.front ? 0 : LIFT; if (y !== goal) t.tines.position.y = y + Math.max(-PACE * dt, Math.min(PACE * dt, goal - y));
      if (t.fill && (t.shown !== t.seeds || t.filled !== t.root)) { t.shown = t.seeds; t.filled = t.root; t.fill(t.seeds.kind, t.seeds.n); }      // also after it was built anew
    }
  }
}
