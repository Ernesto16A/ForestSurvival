// The front loader of a tractor at work: it scoops up what lies in a heap and tips it into a tipper or a seeder, or back on the ground. The bucket finds its
// height by itself, like the fork of a forklift: up as soon as a loaded one comes close to a tipper, and down again when it is away from it.
import * as THREE from 'three';
import { handItem } from './items.js';
import { BUCKET, HANG } from './tractor.js';
import { cropOf } from './fields.js';
import { DRILL } from './seeders.js';
import { cradleBefore, HEAD, HEADERS, loadHead } from './harvester.js';

const RISE = 0.85, LEAN = 1.8, CARRY = 0.1, LOW = 0.42, DUMP = 1, CURL = -0.42, FILL = 110, RATE = 75;      // RISE: how much of the way up the arms go in a second, LEAN: how fast the bucket turns. CARRY, LOW: how high it is while it drives with a load, and while it tips on the ground. DUMP, CURL: how far it leans to tip and to carry. FILL, RATE: pieces a second in and out
const POUR = 2.95, MOUTH = 3.05, HEAP = 3.4, CLOSE = 1.6;      // where the load falls into a tipper, where the bucket digs, where a heap on the ground gets its middle, all seen from the tractor. CLOSE: how far from a tipper the bucket goes up
const BOX = { wide: 0.9, long: 0.24, mid: 0, high: 1.05 };      // the box of a seeder, like the tub of a tipper
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), toward = (a, b, step) => a + Math.max(-step, Math.min(step, b - a));

export class Loaders {
  /** seeders: fills the box of a seeder. many: a material in words. */
  constructor(scene, trucks, trailers, bunkers, seeders, many) {
    Object.assign(this, { scene, trucks, trailers, bunkers }); this.fall = null;
    this.drills = { get list() { return trailers.list; }, fits: (c, kind) => !!cropOf(kind) && !seeders.refusal(c, kind, many), refusal: (c, kind) => cropOf(kind) ? seeders.refusal(c, kind, many) : 'The seeder only takes seeds, carrots and potatoes', stow: (c, kind) => kind, put: (c, kind) => seeders.add(c, kind), nameOf: c => trailers.nameOf(c) };      // seeders, filled like tippers
  }
  /** How much is in a tipper or a seeder, and how much goes in: [n, most]. */
  inside(c) { return c.kind === 'seeder' ? [c.seeds.n, DRILL.most] : [c.load.length, c.model.top.room]; }
  /** A loose front loader or log claw that a tractor stands right for, or a header that a harvester does, or null. */
  before(t) {
    const { reaps } = t.model; if (!t.model.tools && !reaps || t.tool || !t.done || t.onto) return null; if (reaps) { const on = cradleBefore(t, this.trailers.list); if (on) return on.c; } const at = t.point(0, reaps ? HEAD.from : BUCKET.from);
    return this.trailers.list.find(l => (reaps ? l.kind in HEADERS : l.kind === 'loader' || l.kind === 'claw') && l.done && !l.onto && Math.hypot(l.x - at.x, l.z - at.z) < 0.95 && Math.abs(wrap(l.heading - t.heading)) < 0.45) ?? null;
  }
  mount(t, l) {
    if (l.bears) { const { kind, has } = l.bears; l.bears = null; loadHead(l); t.tool = { has, header: kind }; t.high = 0.45 / 0.35; t.wear(); this.trucks.settle(); this.trailers.settle(); return; }      // off a header trailer
    const has = this.trailers.remove(l); t.tool = l.kind in HEADERS ? { has, header: l.kind } : { has, ...(l.kind === 'claw' && { claw: true }), kind: null, n: 0 }; t.claw = { ...HANG }; t.now = null; t.arm = t.tip = 0; t.wear();
  }
  /** The header trailer that the header of a harvester would go on now, or null. */
  onto(t) { return t.tool?.header && t.done && !t.onto ? cradleBefore(t, this.trailers.list)?.c ?? null : null; }
  /** Sets it down where it is. Gives why it can't, or null. */
  drop(t) {
    const { claw, header } = t.tool, over = () => { if (header) t.working = false; }; if (t.task || t.pour) return `Wait until the ${claw ? 'claw' : 'bucket'} is done`; if (t.tool.n) return claw ? 'Put the logs down first' : 'Empty the bucket first'; if (t.onto) return `Drive off the ${t.onto.model.name} first`; if (claw && t.claw.y > 1) return 'Back away first, so that the claw comes down'; if (t.arm > 0.15) return 'Back away from the tipper first, so that the bucket comes down';
    const cradle = header && cradleBefore(t, this.trailers.list); if (cradle) { const { c, way } = cradle; c.bears = { kind: header, has: t.tool.has, way }; t.tool = null; over(); t.wear(); loadHead(c); this.trucks.settle(); this.trailers.settle(); return null; }
    const at = t.point(0, header ? HEAD.from : BUCKET.from), { has } = t.tool; t.tool = null; over(); t.arm = t.tip = 0; t.wear(); this.trailers.lay(at.x, at.z, t.heading, header ?? (claw ? 'claw' : 'loader')); const l = this.trailers.list.at(-1); Object.assign(l.has, has); l.dress(); this.trailers.settle(); return null;
  }
  /** The tipper or seeder in front of the bucket: { kit, c }, or null. room: how far beside its tub still counts. */
  over(t, room) {
    const p = t.point(0, POUR); let best = null;
    for (const kit of [this.trucks, this.trailers]) for (const c of kit.list) {
      const drill = c.kind === 'seeder', top = c !== t && c.done && (drill ? BOX : c.model.top); if (!top || !drill && !top.bulk || c.tipping) continue; const dx = p.x - c.pos.x, dz = p.z - c.pos.z, side = Math.max(0, Math.abs(dx * c.cos - dz * c.sin) - top.wide), along = Math.max(0, Math.abs(dx * c.sin + dz * c.cos - top.mid) - top.long), far = Math.hypot(side, along);
      if (far < room && (!best || far < best.far)) best = { kit: drill ? this.drills : kit, c, far };
    }
    return best;
  }
  /** The heap or the filled bunker that the bucket is in, or null. */
  heap(t) {
    const p = t.point(0, MOUTH); let best = null;
    for (const b of this.bunkers.list) {
      if (!b.n || b.from || !this.bunkers.done(b)) continue; const dx = p.x - b.x, dz = p.z - b.z, far = Math.hypot(dx, dz), c = Math.cos(b.turn), s = Math.sin(b.turn);
      if ((b.pile ? far < this.bunkers.wide(b) + 0.55 : Math.abs(dx * c - dz * s) < 1.7 && Math.abs(dx * s + dz * c) < 2.3) && (!best || far < best.far)) best = { b, far };
    }
    return best?.b ?? null;
  }
  /** What Space does now: { scoop: a heap }, { into: a tipper, kit }, { ground: true }, or null. no: why it can't. */
  seek(t) {
    const { tool } = t, at = this.over(t, 0.32), b = this.heap(t); if (t.onto) return null;
    if (at && tool.n) return { into: at.c, kit: at.kit, no: at.kit.fits(at.c, tool.kind) ? null : at.kit.refusal(at.c, tool.kind) };
    const poured = t.poured && Math.hypot(t.x - t.poured.x, t.z - t.poured.z) < 1.2 && tool.n;      // it goes on tipping where it was let go, and doesn't scoop that up again
    if (b && (!at || !tool.n && at.c.kind === 'seeder') && !poured && tool.n < BUCKET.most && (!tool.n || tool.kind === b.kind)) return { scoop: b };
    const pit = tool.n ? this.bunkers.silos?.pitAt(t.point(0, HEAP), 0.1) : null; if (pit) return { pit, no: this.bunkers.fits(pit, tool.kind) ? null : this.bunkers.refusal(pit) };
    return tool.n ? { ground: true } : null;
  }
  scoop(t, b) { t.task = { scoop: b }; t.poured = null; }
  /** Starts tipping, which goes on until `pour` of the tractor is null. Gives why it can't, or null. */
  tip(t, now) {
    if (now.no) return now.no; if (now.into) { t.pour = { into: now.into, kit: now.kit }; return null; }
    if (now.pit) { t.pour = { heap: now.pit }; return null; }
    const at = t.point(0, HEAP), walled = this.bunkers.list.find(b => { if (b.pile || !this.bunkers.done(b)) return false; const dx = at.x - b.x, dz = at.z - b.z, c = Math.cos(b.turn), s = Math.sin(b.turn); return Math.abs(dx * c - dz * s) < 1.7 && Math.abs(dx * s + dz * c) < 1.9; });
    if (!walled && t.raisedUp) return 'Drive down to the ground to tip this'; const b = walled ?? this.bunkers.heapAt(at, t.heading, t.tool.kind, 'in front of it', 'Go somewhere else'); if (typeof b === 'string') return b; if (!this.bunkers.fits(b, t.tool.kind)) return this.bunkers.refusal(b);
    t.pour = { heap: b }; b.held = true; return null;
  }
  /** Lets go: the rest stays in the bucket. */
  stop(t) {
    const { pour } = t; t.pour = null; if (!pour) return; t.poured = { x: t.x, z: t.z }; const b = pour.heap; if (b) { b.held = false; if (b.pile && !b.n && this.bunkers.list.includes(b)) this.bunkers.remove(b); else this.bunkers.settle(); }
  }
  update(dt, say) {
    let falls = null;
    for (const t of this.trucks.list) {
      const { tool } = t; if (!tool || tool.claw || tool.header) continue; const { task, pour } = t, was = t.n0, high = this.over(t, CLOSE), arm = t.arm, tip = t.tip;
      let up = tool.n ? CARRY : 0, lean = tool.n ? CURL : 0;
      if (high && (tool.n || t.raised)) { up = 1; lean = tool.n ? CURL * 0.6 : 0; }
      if (task?.scoop) {
        const b = task.scoop, more = tool.n < BUCKET.most && this.bunkers.list.includes(b) && b.n && (!tool.n || b.kind === tool.kind); lean = CURL * Math.min(1, tool.n / BUCKET.most * 1.2); up = 0;
        if (!more) { t.task = null; if (this.bunkers.list.includes(b)) this.bunkers.settle(); }
        else if (t.arm < 0.03) { t.due = Math.min(12, (t.due ?? 0) + dt * FILL); while (t.due >= 1 && tool.n < BUCKET.most && b.n) { t.due--; tool.kind = this.bunkers.take(b); tool.n++; } }
      } else if (pour) {
        const { into, kit, heap } = pour, gone = Math.abs(t.speed) > 0.4 || (into ? !kit.list.includes(into) || this.over(t, 0.5)?.c !== into : !this.bunkers.stands(heap) || heap.pit && this.bunkers.silos.pitAt(t.point(0, HEAP), 0.4) !== heap), full = !gone && !(into ? kit.fits(into, tool.kind) : this.bunkers.fits(heap, tool.kind));
        if (gone || full || !tool.n) { if (full && tool.n) say?.(into ? `The ${kit.nameOf(into)} is full` : heap.pit ? this.bunkers.refusal(heap) : 'The heap is full'); this.stop(t); if (!tool.n) t.poured = null; }
        else {
          up = into ? 1 : LOW; lean = Math.abs(t.arm - up) < 0.08 ? DUMP : lean;
          if (t.tip > 0.55 && Math.abs(t.arm - up) < 0.1) {
            t.due = Math.min(12, (t.due ?? 0) + dt * RATE); while (t.due >= 1 && tool.n && (into ? kit.fits(into, tool.kind) : this.bunkers.fits(heap, tool.kind))) { t.due--; tool.n--; if (into) kit.put(into, kit.stow(into, tool.kind)); else this.bunkers.put(heap, tool.kind); }
            falls = { t, kind: tool.kind, floor: into ? into.pos.y + (into.kind === 'seeder' ? BOX.high : into.model.top.high + 0.3) : 0.15, y: into ? 2.2 : 0.75, z: into ? 3.0 : 3.35 };
          }
        }
      }
      t.arm = toward(t.arm, up, RISE * dt); t.tip = toward(t.tip, lean, LEAN * dt); if (!tool.n) tool.kind = null;
      if (t.arm !== arm || t.tip !== tip) t.gear.pose(t.arm, t.tip); if (tool.n !== was) { t.n0 = tool.n; t.gear.fill(tool.kind, tool.n); }
      if ((arm > 0.6) !== t.raised) { t.bulk(); this.trucks.settle(); }
    }
    this.rain(dt, falls);
  }
  /** The pieces that fall out of the bucket. */
  rain(dt, f) {
    if (!f) { if (this.fall) this.fall.visible = false; return; }
    if (this.fall?.kind !== f.kind) { if (this.fall) this.scene.remove(this.fall); const o = handItem(f.kind); this.fall = new THREE.InstancedMesh(o.geometry, o.material, 24); this.fall.kind = f.kind; this.fall.frustumCulled = false; this.scene.add(this.fall); }
    const m = new THREE.Matrix4(), { t } = f, y = t.pos.y + f.y; this.age = ((this.age ?? 0) + dt * 2) % 1; this.fall.visible = true;
    for (let i = 0; i < 24; i++) { const k = (i / 24 + this.age) % 1, p = t.point(Math.sin(i * 4.1) * 0.8, f.z + k * 0.15); this.fall.setMatrixAt(i, m.makeRotationY(i * 2 + k * 4).setPosition(p.x, y - k * k * (y - f.floor), p.z)); } this.fall.instanceMatrix.needsUpdate = true;
  }
}
