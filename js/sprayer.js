// The sprayer: a tank on two wheels with a boom at its back that only a tractor pulls. With water in it, it waters what grows on the squares it is
// driven over. With bitumen it makes asphalt of stone foundations, but only while the driver wants it to, so that a floor isn't covered by mistake.
import * as THREE from 'three';
import { C, weld } from './truck.js';
import { DRINK, LIQUIDS, LITRES } from './items.js';

/** What it is made of. */
export const SPRAYER = { beam: 2, wheel: 2, panel: 4, iron: 2 };
/** at: where along it the boom is, high: how high, half: how far to each side it reaches, takes: what may go in its tank. */
export const BOOM = { at: -1.24, high: 0.74, half: 1.98, takes: ['water', 'bitumen'] };
const HINGE = 0.86, PACE = 1.1, LAST = 0.35;      // HINGE: where the two arms fold up, PACE: how fast, LAST: how long it goes on spraying after the last one
const MIST = Object.fromEntries(BOOM.takes.map(k => [k, new THREE.MeshBasicMaterial({ color: k === 'water' ? '#9fd6ee' : LIQUIDS[k].color, transparent: true, opacity: k === 'water' ? 0.38 : 0.6, depthWrite: false, side: THREE.DoubleSide })]));
const DROPS = Object.fromEntries(BOOM.takes.map(k => [k, new THREE.MeshLambertMaterial({ color: LIQUIDS[k].color, flatShading: true })]));

/** The boom, put on the back of the small tank trailer in trailer.js. */
export function buildBoom({ body, piece, add, box }) {
  const { at, high } = BOOM, fans = [], cone = new THREE.CylinderGeometry(0.03, 0.27, high - 0.12, 8, 1, true).scale(1, 1, 0.4);
  const nozzle = (x, parent, dx = 0) => { box(C.ochre, 0.07, 0.12, 0.07, x - dx, -0.08, 0, parent); const m = new THREE.Mesh(cone, MIST.water); m.position.set(x - dx, -0.12 - (high - 0.12) / 2, 0); m.visible = false; parent.add(m); fans.push(m); };
  const rail = new THREE.Group(); rail.position.set(0, high, at); body.add(rail);
  piece('iron', 0); box(C.green, HINGE * 2, 0.08, 0.08, 0, 0, 0, rail); for (const s of [-1, 1]) box(C.dark, 0.08, 0.08, 0.36, s * 0.5, 0.0, 0.2, rail); for (const x of [-0.75, -0.25, 0.25, 0.75]) nozzle(x, rail);
  piece('iron', 1); const arms = [-1, 1].map(s => {
    const arm = new THREE.Group(); arm.position.set(s * HINGE, high, at); body.add(arm); const long = BOOM.half - HINGE; box(C.metal, 0.1, 0.12, 0.12, 0, 0, 0, arm); box(C.green, long, 0.065, 0.065, s * long / 2, 0, 0, arm);
    for (const x of [1.25, 1.75]) nozzle(s * x, arm, s * HINGE); arm.side = s; return arm;
  });
  for (const g of [rail, ...arms]) weld(g, ...fans); return { arms, fans, rail };
}

export class Sprayers {
  /** houses: for the foundations. spray(place, material): throws up drops. */
  constructor(trailers, fields, houses, spray) { Object.assign(this, { trailers, fields, houses, spray }); this.on = null; this.idle = 0; }
  /** Whether it lays asphalt when the driver wants it to. */
  lays(t) { return t?.kind === 'sprayer' && t.done && t.liquid.kind === 'bitumen' && t.liquid.n > 0; }
  /** Whether a place is under the boom, or comes under it within `ahead`. */
  under(t, x, z, ahead, back) { const dx = x - t.x, dz = z - t.z, along = dx * t.sin + dz * t.cos - BOOM.at; return Math.abs(dx * t.cos - dz * t.sin) <= BOOM.half && along < ahead && along > -back; }
  /** The finished stone foundations and floors without asphalt under the boom. */
  slabs(t, back) {
    const p = t.point(0, BOOM.at), out = [], mid = v => Math.floor(v / 2) * 2 + 1;
    for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) { const x = mid(p.x) + i * 2, z = mid(p.z) + k * 2; if (!this.under(t, x, z, 0.5, back)) continue; const b = this.houses.slabAt(x, z, t.pos.y + 0.35); if (b?.mat && !b.tar && this.houses.done(b)) out.push(b); }
    return out;
  }
  update(dt, say) {
    if (this.on && !this.lays(this.on)) this.on = null; if (!this.on) this.idle = 0;
    for (const t of this.trailers.list) {
      if (t.kind !== 'sprayer' || !t.done) continue; const v = t.truck?.driver ? Math.abs(t.speed) : 0, back = v * dt + 0.5, { liquid } = t, take = litres => { const { kind } = liquid, left = t.litres - litres, n = Math.ceil(left / LITRES), used = n * LITRES - left; t.liquid = left > 0 ? { kind, n, ...(used && { used }) } : { kind: null, n: 0 }; if (!t.liquid.n) say('The sprayer is empty'); return t.liquid.n; }, open = !!t.truck?.works, ready = open && (t.wing ?? 1) < 0.1; t.mist = Math.max(0, (t.mist ?? 0) - dt);
      if (ready && liquid.kind === 'water' && v > 0.1 && t.pos.y < 0.1) for (const f of this.fields.list) {
        if (Math.abs(f.x - t.x) > 7 || Math.abs(f.z - t.z) > 7 || !this.fields.dry(f) || !this.under(t, f.x, f.z, 0.2, back)) continue;
        this.fields.pour(f); t.mist = LAST; t.wets = 'water'; if (!take(DRINK)) break;
      }
      if (this.on === t && ready) {
        t.mist = LAST; t.wets = 'bitumen'; const found = v > 0.1 ? this.slabs(t, back) : []; let laid = null; this.idle = found.length ? 0 : this.idle + (v > 0.5 ? dt : 0);
        for (const b of found) { b.tar = true; laid = b; if (!take(LITRES)) break; } if (laid) { this.houses.settle(); this.spray({ x: laid.x, y: t.pos.y + 0.4, z: laid.z }, DROPS.bitumen); } if (this.idle > 2.5 && !this.told) { this.told = true; say('Asphalt goes on stone foundations and stone floors. Drive over them'); }
      } else if (this.told && !this.on) this.told = false;
      // The arms: out in the work mode of the tractor, up without it. They are set anew after it was built anew.
      const was = t.wing ?? 1, now = open ? Math.max(0, was - PACE * dt) : Math.min(1, was + PACE * dt); if (now !== was || t.posed !== t.root) { t.wing = now; t.posed = t.root; for (const a of t.arms) a.rotation.z = a.side * now * Math.PI / 2; }
      const on = t.mist > 0 && now < 0.4; if (on !== t.shows || t.sprayed !== t.root || on && t.tint !== t.wets) { t.shows = on; t.sprayed = t.root; t.tint = t.wets; for (const m of t.fans) { m.visible = on; m.material = MIST[t.wets ?? 'water']; } }
    }
  }
}
