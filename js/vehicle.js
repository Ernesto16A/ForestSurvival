// What the trucks and the trailers share: how they run into each other, the row they stand in and the tailgate at the back.
import * as THREE from 'three';
import { allNear, groundAt, obstaclesNear, wheelAt } from './world.js';
import { handItem, LIQUIDS, LITRES, TANKS } from './items.js';
import { GHOST } from './fires.js';
import { fuse } from './fuse.js';
import { draw, dropPicture, makeDisplay, makePicture, TALL, WIDE } from './displays.js';
import { floorOf, foldRamp, holds, ridersOf, slices } from './ramps.js';

/** How two vehicles run into each other by their real shapes: null, or { deep, nx, nz, x, z }: how far, which way a has to go to be clear, and where. shell in a model: its boxes, low and high are the heights each one is between,
 *  so that a dolly or the back of a semi-truck goes under the front of a semi-trailer. */
export function contact(a, b) {
  const corners = (v, s) => [[-s.hw, s.mid - s.hl], [s.hw, s.mid - s.hl], [s.hw, s.mid + s.hl], [-s.hw, s.mid + s.hl]].map(p => v.point(...p)); let worst = null;
  for (const s of a.shell) for (const o of b.shell) {
    if (s.low >= o.high || o.low >= s.high) continue;
    const A = corners(a, s), B = corners(b, o); let hit = { deep: Infinity };
    for (const { sin, cos } of [a, b]) for (const [x, z] of [[sin, cos], [-sin, -cos], [cos, -sin], [-cos, sin]]) {
      const deep = Math.max(...B.map(q => q.x * x + q.z * z)) - Math.min(...A.map(q => q.x * x + q.z * z)); if (deep < hit.deep) hit = { deep, nx: x, nz: z };
    }
    if (hit.deep <= 0 || worst && hit.deep <= worst.deep) continue;
    const within = (v, t) => q => { const dx = q.x - v.pos.x, dz = q.z - v.pos.z; return Math.abs(dx * v.cos - dz * v.sin) <= t.hw + 0.01 && Math.abs(dx * v.sin + dz * v.cos - t.mid) <= t.hl + 0.01; };
    const at = [...A.filter(within(b, o)), ...B.filter(within(a, s))], n = at.length; worst = { ...hit, x: n ? at.reduce((sum, q) => sum + q.x, 0) / n : a.pos.x, z: n ? at.reduce((sum, q) => sum + q.z, 0) / n : a.pos.z };
  }
  return worst;
}
/** The loose semi-trailers near some places. They are met by their real shapes, everything else by circles. */
export const semisNear = spots => new Set(spots.flatMap(p => obstaclesNear(p.x, p.z)).map(o => o.truck).filter(t => t?.model.long));

const CURB = 0.36;      // what a wheel gets over, or down from
const SWING = 2.6;      // how much of the way a tailgate moves in a second
/** How many of each part a vehicle has. parts: what it is made of, has: what was saved, or nothing for a new blueprint. Tanks, hitches, wool for the seats and electric parts came later:
 *  a vehicle that was finished without them has them. Older ones also had planks for sides, which are gone. */
export function partsOf(parts, has) {
  const all = Object.fromEntries(Object.keys(parts).map(k => [k, Math.min(parts[k], has?.[k] ?? 0)])), late = ['tank', 'hitch', 'wool', 'cable', 'circuit', 'screen'].filter(k => k in parts && has && !(k in has));
  if (late.length && Object.keys(parts).every(k => k === 'hitch' || late.includes(k) || all[k] >= parts[k])) for (const k of late) all[k] = parts[k];
  return all;
}
const DRIP = 0.25, TILT = 1.7;      // DRIP: seconds for a litre out of a canister, TILT: how far it leans over
export class Vehicle {
  /** Whether it is finished. The engine and the fuel tanks go in after that, and a hitch can: without one it just can't pull anything. */
  get done() { const { parts } = this.model; return Object.keys(parts).every(k => k === 'hitch' || k === 'engine' || k === 'tank' || this.has[k] >= parts[k]); }
  // motorless: there is no engine in it, like in every new one. It can't be driven then. mould: the ghost of its engine then.
  motorless = false; mould = null;
  // motorKind: which size its engine is.
  motorKind = 'engine';
  // turbo: whether its engine has one. snail: the ghost of it when not.
  turbo = false; snail = null;
  // tanksOff: the numbers of the fuel tanks that aren't on it.
  tanksOff = [];
  // fitted: the kind of each fuel tank, where it isn't the one of the middle size.
  fitted = [];
  tankKind(i) { return this.fitted[i] ?? 'tank'; }
  /** The numbers of the fuel tanks that are on it, in the order in which they are used and filled: of two the left one, number 1, comes first. */
  get tankOrder() { return Array.from({ length: this.model.parts.tank ?? 0 }, (_, i) => i).filter(i => !this.tanksOff.includes(i) && (this.tanksOff.length || i < this.has.tank)).reverse(); }
  /** Their kinds. */
  get tanksOn() { return this.tankOrder.map(i => this.tankKind(i)).reverse(); }
  // litresIn: the fuel in each tank. fuel: all of it. Less of it comes out of the first tank that has some, more goes into the first one with room.
  litresIn = [];
  get fuel() { return this.tankOrder.reduce((n, i) => n + (this.litresIn[i] ?? 0), 0); }
  set fuel(v) {
    const order = this.tankOrder, all = this.litresIn; if (!order.length) return; if (!(v > 0)) { for (const i of order) all[i] = 0; return; } let more = v - this.fuel;
    for (const i of order) { const now = all[i] ?? 0, d = more < 0 ? -Math.min(now, -more) : Math.min(more, Math.max(0, TANKS[this.tankKind(i)].litres - now)); all[i] = now + d; more -= d; } if (more > 0) all[order[0]] += more;
  }
  /** How many litres those hold, and how many iron bars more they are made of than ones of the middle size. */
  get roomy() { return this.tanksOn.reduce((n, kind) => n + TANKS[kind].litres, 0); }
  get tankIron() { return this.tanksOn.reduce((n, kind) => n + TANKS[kind].iron, 0) - (this.model.parts.tank ?? 0) * TANKS.tank.iron; }
  /** How much fuel fits. One tank can bring more than fits in another kind of vehicle, that counts until it is used up. */
  get tankful() { return Math.max(this.roomy, Math.ceil(this.fuel)); }
  /** What is missing to drive, in words, or null. */
  get misses() { return this.motorless ? 'engine' : this.tanksOff.length && this.tanksOff.length === this.model.parts.tank ? 'fuel tank' : null; }
  /** All of that together, for: it has no ... */
  get without() { return [this.motorless && 'engine', this.model.parts.tank && !this.tankOrder.length && 'fuel tank'].filter(Boolean).join(' and no '); }
  /** Takes fuel tank number i off with the fuel in it: gives how many litres. Puts one on, with what is in it. */
  dropTank(i) { const n = this.model.parts.tank - this.tanksOff.length, litres = Math.floor((this.litresIn[i] ?? 0) + 0.05); this.litresIn[i] = 0; this.tanksOff.push(i); this.has.tank = n - 1; return litres; }
  fitTank(i, litres = 0, kind = 'tank') { this.fitted[i] = kind; this.tanksOff = this.tanksOff.filter(k => k !== i); this.has.tank++; this.litresIn[i] = litres; }
  /** Whether a hitch can still go on. */
  get lacks() { return this.has.hitch < this.model.parts.hitch; }
  /** Of two hitches only the second one is on. */
  gap = false;
  /** Whether hitch number i is on, and the numbers of all it has room for. */
  mounts(i) { const n = this.has.hitch ?? 0; return n === 1 && this.gap ? i === 1 : i < n; }
  get seats() { return Array.from({ length: this.model.parts.hitch ?? 0 }, (_, i) => i); }
  /** Whether something hangs on hitch number i. */
  pullsBy(i) { return !!this.trailer && (this.trailer.hook(this).nth ?? 0) === i; }
  /** Where hitch number i belongs. */
  seatPoints(i) { const { at } = Object.values(this.model.hitches).find(h => (h.nth ?? 0) === i); return [0.55, 0.75, 0.95].map(y => ({ ...this.point(0, at), y: this.heightAt(at) + y })); }
  /** Puts hitch number i on, or the first one that is missing, and takes one off. */
  mount(i = this.seats.find(i => !this.mounts(i))) { this.gap = !this.has.hitch && i === 1; this.has.hitch++; }
  unmount(i) { this.gap = this.has.hitch === 2 && i === 0; this.has.hitch--; }
  /** Puts its pieces together. */
  build() {
    const { done, ghost } = this; Object.assign(this, this.model.build({ ...this.has, motorKind: this.motorKind, turbo: this.turbo, fitted: this.fitted.map((kind, i) => this.tanksOff.includes(i) ? 'tank' : kind), ...(this.motorless && { motorless: true, engine: +done }), ...(this.tanksOff.length && { tanksOff: this.tanksOff }), mounts: i => this.mounts(i) }, ghost)); this.group.add(this.root); if (this.gauge) this.setGauge(true);
    this.spare = []; if (done) this.root.traverse(m => { if (m.material === ghost) { m.visible = false; this.spare.push(m); } });
    this.mould = this.root.userData.mould ?? null; if (this.mould) { this.mould.visible = false; this.root.add(this.mould); }
    this.snail = this.root.userData.snail ?? null; if (this.snail) { this.snail.visible = false; this.root.add(this.snail); }
    for (const g of this.root.userData.tanks ?? []) if (g) { g.visible = false; this.root.add(g); }
    this.hangCans();
    for (const s of this.spins ?? this.wheels ?? []) fuse(s.spin ?? s, [], true);
  }
  // cans: the litres in the canister on each fuel tank that has one. They run into that tank, and nobody can drive until it is taken off. canGhosts: where one could go.
  cans = []; canGhosts = []; dripped = 0;
  /** How much still fits in fuel tank number i, and pours some litres in there: gives how many went in. */
  roomIn(i) { return Math.max(0, TANKS[this.tankKind(i)].litres - (this.litresIn[i] ?? 0)); }
  pourTank(i, n) { const m = Math.min(n, this.roomIn(i)); this.litresIn[i] = (this.litresIn[i] ?? 0) + m; return m; }
  hasCan(i) { return this.cans[i] !== undefined && this.cans[i] !== null; }
  get canned() { return this.cans.some((n, i) => this.hasCan(i)); }
  setCan(i, litres = null) { this.cans[i] = litres; this.dripped = 0; this.hangCans(); }
  /** Puts the canisters where they are: upside down beside the cap of the tank, with the spout in it. */
  hangCans() {
    for (const m of [...this.canGhosts, ...this.canMeshes ?? []]) m?.removeFromParent(); this.canGhosts = []; this.canMeshes = [];
    for (const i of this.tankOrder) {
      const [x, y, z, , across, r] = this.root.userData.tankAt[i], s = Math.sign(x) || 1, make = () => { const o = new THREE.Group(), tilt = new THREE.Group(), m = handItem('canister'); m.position.set(0, 0.006, -0.131); tilt.rotation.x = TILT; tilt.add(m); o.add(tilt); o.position.set(across ? x : x + s * r * 0.8, y + r * 0.8, across ? z - r * 0.8 : z); o.rotation.y = across ? 0 : -s * Math.PI / 2; return [o, m]; };
      const [o, m] = make(); this.body.add(o); if (this.hasCan(i)) this.canMeshes.push(o); else { m.material = GHOST; m.castShadow = m.receiveShadow = false; o.visible = false; this.canGhosts[i] = o; }
    }
  }
  /** Where to look at the canister on tank number i. */
  canPoints(i) { const [x, y, z, , across, r] = this.root.userData.tankAt[i], s = Math.sign(x) || 1; return [0.05, 0.15, 0.27].map(d => ({ ...(across ? this.point(x, z - r - d) : this.point(x + s * (r * 0.8 + d), z)), y: this.heightAt(z) + y + r * 0.8 + 0.12 })); }
  /** The canisters run empty, a litre at a time. */
  drain(dt) {
    if (!this.cans.length || !this.canned) return; this.dripped += dt;
    while (this.dripped >= DRIP) { this.dripped -= DRIP; for (const i of this.tankOrder) if (this.cans[i] > 0 && this.pourTank(i, 1) > 0.05) this.cans[i]--; }
  }
  // gauge: whether a screen is on the back of its long tank, which shows what is in it.
  gauge = false; picture = null; drawn = 0;
  /** Where that is: on the back of the tank, to the left of the ladder as seen from behind. k: how big it is, next to the ones on a silo. */
  get gaugeAt() { const { z, y, wide, tall } = this.model.vessel; return { side: wide * 0.36, along: z - 0.25, y: y + tall * 0.54, k: wide * 0.52 }; }
  gaugePoints() { const { side, along, y, k } = this.gaugeAt; return [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => ({ ...this.point(side + a * WIDE * k * 0.36, along - 0.05), y: this.heightAt(along) + y + b * TALL * k * 0.36 }))); }
  /** Puts something in that place, facing backwards. */
  atBack(object) { const { side, along, y, k } = this.gaugeAt; object.position.set(side, y, along); object.rotation.y = Math.PI; object.scale.setScalar(k); this.body.add(object); }
  /** Whether a place is behind it. */
  behindIt(pos) { return (pos.x - this.pos.x) * this.sin + (pos.z - this.pos.z) * this.cos < this.gaugeAt.along; }
  setGauge(on) { this.gauge = on; this.screen?.removeFromParent(); this.screen = null; if (!on) return this.blank(); this.picture ??= makePicture(); this.readOut(); this.atBack(this.screen = makeDisplay(this.picture, false)); }
  blank() { if (this.picture) dropPicture(this.picture); this.picture = null; }
  /** Shows how much is in it now. dt: it is drawn again a few times a second at most. */
  readOut(dt = 1) { if (!this.gauge || (this.drawn += dt) < 0.15) return; this.drawn = 0; const { kind, n } = this.liquid; draw(this.picture, kind, this.litres, this.model.vessel.most * LITRES, n ? LIQUIDS[kind].name : null, ' L'); }
  /** Its brake lights. */
  lights(on) { this.root.userData.brake.emissiveIntensity = on ? 1.6 : 0.1; }
  /** Shows where a hitch would go on a finished one. */
  lure(on) { for (const m of this.spare) m.visible = on; }
  // onto: the trailer with a ramp that it stands on or drives up, see ramps.js. denied: one that it is too long for.
  onto = null; denied = null;
  /** What stands on it. */
  get riders() { return ridersOf(this); }
  /** Whether a forklift on a raised floor may lean over the flat bed of a vehicle, to get its fork to the far side: the floor ends before it, so it never gets onto it. at: a place, which then has to belong to the bed and not to the cab. */
  reaches(c, at) {
    const top = c.model.top; if (!this.model.fork || !this.raisedUp || !c.done || !top?.flat || c.onto || this.pos.y < c.pos.y + top.high - 0.36) return false;
    return !at || (at.x - c.pos.x) * c.sin + (at.z - c.pos.z) * c.cos < top.mid + top.long + 0.4;
  }
  /** Forklifts could once drive onto flat beds: one that was saved up there comes down. */
  alight() { if (this.model.fork && this.raisedUp && [0, 0.5, 1].every(k => { const p = this.point(0, this.model.rear + this.model.base * k); return groundAt(p.x, p.z, this.pos.y) < this.pos.y - 0.5; })) { this.pos.y = 0; this.slope = 0; this.place(0); } }
  /** How high the ground is for it at a place, or the trailer it is on. */
  floorAt(x, z) {
    if (this.onto) return floorOf(this.onto, x, z); const along = (x - this.pos.x) * this.sin + (z - this.pos.z) * this.cos, y = Math.max(0, this.heightAt(along)), g = groundAt(x, z, y); if (g > y - CURB) return g;
    const p = this.point(0, along), mid = groundAt(p.x, p.z, y); return g < mid - CURB ? mid : g;      // no wheel drops off the side of a stone ramp or a raised floor
  }
  /** Back up on what it stood on when the game was saved. */
  stay([y, slope]) { this.pos.y = y; this.slope = slope; this.place(0); }
  /** Whether it is up on a stone ramp or a raised floor. */
  get raisedUp() { return !this.onto && this.pos.y > 0.5; }
  /** What it can run into. */
  get near() { return this.raisedUp ? allNear(this.pos.x, this.pos.z) : obstaclesNear(this.pos.x, this.pos.z); }
  /** How high what it rolls over is, all along it, from one of its axles on: a function of the place along it. What it can't climb and where it would drop counts as level. */
  path() {
    const { mid, hl, rear = 0 } = this.model, step = 0.1, at = (a, y) => { const p = this.point(0, a), g = groundAt(p.x, p.z, y - 0.08); return g < y - CURB ? y : g; }, ways = [1, -1].map(way => {
      const out = [at(rear, Math.max(0, this.heightAt(rear)) + 0.08)]; for (let a = rear + way * step; way * a < way * mid + hl + 1.6; a += way * step) out.push(at(a, out.at(-1))); return out;
    });
    return a => { const list = ways[a < rear ? 1 : 0]; return list[Math.min(list.length - 1, Math.round(Math.abs(a - rear) / step))]; };
  }
  /** Whether something isn't in its way because of its height: it carries the ramp or the floor that this rolls over, or is a storey above or below. path: see there. */
  clears(o, path) {
    const a = (o.x - this.pos.x) * this.sin + (o.z - this.pos.z) * this.cos, y = path(a); if (!o.house && y < 0.5 && !(o.low > 1.6 && o.truck)) return false; if (o.top <= y + 0.1 || o.low >= y + 2.3 && y > 0.5 || o.truck && o.low >= y + 2) return true;
    if (!o.house) return false; const m = this.point(0, a), d = Math.hypot(m.x - o.x, m.z - o.z) || 1, k = Math.min(1, 0.2 / d); return o.top <= groundAt(o.x + (m.x - o.x) * k, o.z + (m.z - o.z) * k, y - 0.1) + 0.1;      // a bit further in than a wall at the side
  }
  /** Circles of it up there are that much higher. */
  lifted(list) { return this.raisedUp ? list.map(c => ({ ...c, low: (c.low ?? 0) + this.pos.y, top: c.top + this.pos.y })) : list; }
  /** How high the ground is under its axles. */
  footing() { const { rear = 0, base } = this.model; return this.onto || this.model.fixed ? [] : (base === undefined ? [0] : [rear, rear + base]).map(a => { const p = this.point(0, a); return groundAt(p.x, p.z, Math.max(0, this.heightAt(a))); }); }
  // open: whether the tailgate is or goes down. ajar: how far it is, from 0 to 1.
  open = false; ajar = 0;
  /** What it is made of now. */
  get made() { const tanks = {}; for (const kind of this.tanksOn) tanks[kind] = (tanks[kind] ?? 0) + 1; return { ...this.has, ...(this.motorKind !== 'engine' && this.has.engine && { engine: 0, [this.motorKind]: this.has.engine }), ...('tank' in this.has && { tank: 0 }), ...tanks, ...(this.turbo && { turbo: 1 }), ...(this.gauge && { screen: (this.has.screen ?? 0) + 1 }) }; }
  /** Whether something holds the player at an edge of the bed. end: at the front or the back, sign: which one of the two edges. */
  wall(end, sign) { if (this.model.gate?.ramp) return !!end && (sign > 0 || this.ajar < 0.9); return this.model.gate ? !end || sign > 0 || this.ajar <= 0.5 : !!this.model.board && end && sign > 0; }
  // slope: how much it climbs over a metre of its length, lean: the same from its right side to its left. pos.y is how high its middle stands.
  slope = 0; lean = 0;
  heightAt(along) { return this.pos.y + along * this.slope; }
  /** Stands on its wheels. back: where the rear ones are. front: where the front ones are, or for a trailer { at, y }: how high its drawbar is held. dt: how long that took, or nothing to be there at once. */
  restOn(back, front, rolled, dt) {
    const r = this.model.tyre, pair = z => [0.77, -0.77].map(s => wheelAt(this.point(s, z), this.sin, this.cos, r, (x, z) => this.floorAt(x, z))), b = pair(back), f = typeof front === 'number' ? pair(front) : null, mid = p => (p[0] + p[1]) / 2;
    const slope = ((f ? mid(f) : front.y) - mid(b)) / ((f ? front : front.at) - back), y = mid(b) - back * slope, lean = (b[0] - b[1] + (f ? f[0] - f[1] : b[0] - b[1])) / 2 / 1.54, k = dt === undefined ? 1 : 1 - Math.exp(-Math.abs(rolled) * 7 - dt * 6);
    this.pos.y += (y - this.pos.y) * k; this.slope = f ? this.slope + (slope - this.slope) * k : (front.y - this.pos.y) / front.at; this.lean += (lean - this.lean) * k;
    this.group.position.copy(this.pos); this.group.rotation.set(-Math.atan(this.slope), this.heading, Math.atan(this.lean), 'YXZ');
  }
  /** Everything it pulls, one behind the other, and the last vehicle of the row, which the next trailer goes on. */
  get train() { const row = []; for (let t = this.trailer; t; t = t.trailer) row.push(t); return row; }
  get tail() { return this.train.at(-1) ?? this; }
  /** How far the tailgate sticks out behind the bed now. */
  get out() { return this.model.gate ? this.model.gate.long * Math.sin(this.ajar * Math.PI / 2) : 0; }
  /** The circles along it that run into trees and other things, and its real shape. An open tailgate belongs to both. */
  get hull() { const { hull, gate } = this.model; return this.open && gate.ramp ? [gate.z - gate.long + 0.9, gate.z - 0.6, ...hull] : this.open ? [hull[0] - this.model.gate.long, ...hull] : hull; }
  get shell() { const { shell, gate } = this.model; return this.open ? [...shell, { mid: gate.z - gate.long / 2, hw: gate.wide / 2, hl: gate.long / 2, low: gate.ramp ? 0 : gate.y - 0.08, high: gate.y + 0.05 }] : shell; }
  /** How far a place, side and along as seen from the vehicle, is from the open tailgate. */
  offGate(side, along) { if (!this.open) return Infinity; const { z, long, wide } = this.model.gate; return Math.hypot(Math.max(0, Math.abs(side) - wide / 2), Math.max(0, along - z, z - long - along)); }
  gatePoints() {
    const { z, y, long, wide, ramp } = this.model.gate; if (ramp) return [-0.35, 0, 0.35].flatMap(s => (this.open ? [0.25, 0.5, 0.75] : [0.2, 0.5, 0.8]).map(k => { const p = this.point(s * wide, this.open ? z - long * k : z - 0.1); return { ...p, y: this.open ? floorOf(this, p.x, p.z) : this.heightAt(z) + y + k * 1.5 }; }));
    return [-0.35, 0, 0.35].map(s => ({ ...this.point(s * wide, this.open ? z - long / 2 : z), y: this.pos.y + (this.open ? y : y + long / 2) }));
  }
  /** Whether a place is where the tailgate can be reached: behind it, or up on the bed. */
  atGate(pos) { return this.model.gate && (this.bed && pos.y > this.pos.y + 0.5 || (pos.x - this.pos.x) * this.sin + (pos.z - this.pos.z) * this.cos < this.model.gate.z + 0.2); }
  /** Whether the player stands on the open tailgate. */
  onGate(pos) {
    if (!this.open) return false; const { gate } = this.model, along = (pos.x - this.pos.x) * this.sin + (pos.z - this.pos.z) * this.cos, side = (pos.x - this.pos.x) * this.cos - (pos.z - this.pos.z) * this.sin;
    return pos.y > (gate.ramp ? floorOf(this, pos.x, pos.z) : this.pos.y + gate.y) - 0.2 && along < gate.z + 0.1 && along > gate.z - gate.long - 0.3 && Math.abs(side) < gate.wide / 2 + 0.2;
  }
  /** Opens or closes it. pos: where the player is. Gives why it can't, or null. */
  turnGate(pos) {
    const { gate, hull, r } = this.model; if (gate.ramp) return this.turnRamp(pos);
    if (this.open) { if (this.onGate(pos)) return 'Step off the tailgate first'; this.open = false; return null; }
    this.open = true; const at = this.point(0, hull[0] - gate.long), row = [this, ...this.train], own = o => o.truck && (row.includes(o.truck) || o.truck === this.front || o.truck.front === this);
    const full = obstaclesNear(at.x, at.z).some(o => !own(o) && !(o.top < gate.y - 0.1) && !(o.low > gate.y + 0.2) && Math.hypot(o.x - at.x, o.z - at.z) < o.r + r) || [...semisNear([at]), ...this.train].some(t => t !== this && contact(this, t));
    if (full) this.open = false; return full ? 'There is no room behind it to open the tailgate' : null;
  }
  /** The same for a ramp. */
  turnRamp(pos) {
    const { z, long } = this.model.gate, { riders } = this;
    if (this.open) { const v = riders.find(v => !v.riding); if (this.onGate(pos)) return 'Step off the ramp first'; if (v) return `The ${v.model.name} is still on the ramp`; this.open = false; return null; }
    this.open = true; const at = [0.6, 1.5, 2.3].map(d => this.point(0, z - d)), row = [this, ...this.train], own = o => o.truck && (row.includes(o.truck) || o.truck === this.front || riders.includes(o.truck) || this.onto && o.truck === this.onto);
    const full = !!this.onto || at.some(p => obstaclesNear(p.x, p.z).some(o => !own(o) && !(o.top < 0.12) && !(o.low > 1.6) && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 1)) || [...semisNear(at), ...this.train].some(t => t !== this && !riders.includes(t) && contact(this, t));
    this.open = !full; return full ? this.onto ? `Take it off the ${this.onto.model.name} first` : `It needs ${Math.ceil(long)} metres of room behind it to lower the ramp` : null;
  }
  /** Whether all of it is on the trailer it is on. */
  get riding() { return !!this.onto && holds(this.onto, this); }
  // tipping: the bunker it tips its load into, or null. tilt: how far its tub is up, from 0 to 1.
  tipping = null; tilt = 0;
  /** Raises or lowers the tub. */
  raise(dt) {
    if (!this.tub) return; const goal = this.tipping ? 1 : 0; if (dt && this.tilt === goal) return; this.tilt += Math.max(-0.5 * dt, Math.min(0.4 * dt, goal - this.tilt));
    const { z, y, long, steep } = this.model.tub, a = steep * this.tilt * this.tilt * (3 - 2 * this.tilt), foot = [z + long * 0.8, y - 0.2], head = [z + Math.cos(a) * long * 0.62 + Math.sin(a) * 0.05, y + Math.sin(a) * long * 0.62 - 0.05], dy = head[1] - foot[1], dz = head[0] - foot[0];
    this.tub.rotation.x = -a; this.tub.gate.rotation.x = a; const { ram } = this.tub; ram.visible = this.tilt > 0.01; ram.position.set(0, (foot[1] + head[1]) / 2, (foot[0] + head[0]) / 2); ram.scale.y = Math.hypot(dy, dz); ram.rotation.x = Math.atan2(dz, dy);
  }
  // liquid: what is in the tank of a tanker, n: how much of it, in tens of litres. used: how many litres of the last ten are gone already, for a sprayer.
  liquid = { kind: null, n: 0 };
  /** What is in it, in words, and where its tank can be looked at and where a hose goes, on one side, 1 or -1. */
  get litres() { const { n, used = 0 } = this.liquid; return n * LITRES - used; }
  get liquidText() { const { kind, n } = this.liquid, most = (this.model.vessel.most * LITRES).toLocaleString('en-US'); return n ? `${this.litres.toLocaleString('en-US')} of ${most} L of ${LIQUIDS[kind].name}` : `Empty, room for ${most} L`; }
  get tankPoints() { const { z, y, long, wide, tall, tap, drop } = this.model.vessel, n = Math.ceil(long), p = (s, a, h) => ({ ...this.point(s, a), y: this.heightAt(a) + h }); return [...Array.from({ length: n + 1 }, (_, i) => z + long * i / n).flatMap(a => [-1, 0, 1].flatMap(s => [0.25, 0.6].map(k => p(s * wide * 0.9, a, y + tall * k)))), p(0.95, tap, y - drop), p(-0.95, tap, y - drop)]; }
  tapAt(s) { const { y, tap, drop } = this.model.vessel; return { ...this.point(s * 0.95, tap), y: this.heightAt(tap) + y - drop }; }
  /** Its load for a save: a heap is only a kind and a number. */
  get packed() { return this.model.vessel ? { ...(this.liquid.n && { liquid: [this.liquid.kind, this.liquid.n, ...(this.liquid.used ? [this.liquid.used] : [])] }), ...(this.gauge && { gauge: true }) } : this.model.tub ? this.load.length ? { heap: [this.load[0].kind, this.load.length] } : {} : { load: this.load }; }
  /** Moves the tailgate, and the loading area, which reaches over it when it is down. */
  swing(dt) {
    const goal = this.open ? 1 : 0; if (dt && this.ajar === goal) return;
    const ramp = this.model.gate?.ramp, pace = ramp ? 0.8 : SWING; this.ajar += Math.max(-pace * dt, Math.min(pace * dt, goal - this.ajar)); if (!this.gate) return;
    if (ramp) { foldRamp(this); this.parts = this.ajar >= 0.9 ? [...this.model.boxes, ...slices(this.model.gate)] : this.model.boxes; return; }
    this.gate.rotation.x = -this.ajar * Math.PI / 2;
    if (this.bed) { const { bed, top } = this.model; this.bed.hl = bed.hl + this.out / 2; this.bed.along = top.mid - this.out / 2; this.bed.back = this.ajar > 0.5; }
  }
}
