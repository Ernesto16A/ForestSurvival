// The trailers the player builds, like the trucks in trucks.js: a blueprint is placed, and parts from a factory and some planks are
// added by hand. A finished one is loaded like a truck and hitched to one, see trailer.js.
import * as THREE from 'three';
import { groundAt, obstaclesNear, setPlaced } from './world.js';
import { nameOf, namesOf } from './items.js';
import { BLOCKED, GHOST } from './fires.js';
import { Tops } from './tops.js';
import { Trailer, TRAILERS } from './trailer.js';
import { partsOf } from './vehicle.js';
import { carried, fleet, seatAll } from './ramps.js';

const none = kind => Object.fromEntries(Object.keys(TRAILERS[kind].parts).map(k => [k, 0]));
const REACH = 1.4;      // how far from its outline the player can be
export function ghostTrailer(kind = 'trailer') {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; object.clear(); object.add(TRAILERS[kind].build(none(kind), yes ? GHOST : BLOCKED).root); } } };
}

/** The bed in a trailer home, for whoever lives there. It is like the ones in beds.js, but it goes where its trailer goes. inside: whether they are at home, see workers.js. */
const berthOf = (t, { hired = null, kept = false, offered = false } = {}) => ({
  trailer: t, set: 'trailer', hired, kept, offered, inside: false, spot([side, along]) { return t.point(side, along); },
  get x() { return this.spot(t.model.room.bed).x; }, get z() { return this.spot(t.model.room.bed).z; }, get turn() { return t.heading + Math.PI / 2; } });
/** Why a row can't be driven yet, or null: someone who lives in one of its homes is not inside. */
export const outside = row => { const t = row.flatMap(t => [t, ...t.riders]).find(t => t.berth?.hired && !t.berth.inside); return t ? `Wait until ${t.berth.hired.name} is inside the ${t.model.name}` : null; };
fleet.waits = outside;

export class Trailers extends Tops {
  get snaps() { return true; }
  /** trucks: what they can be hitched to. */
  constructor(scene, saved, trucks) { super(TRAILERS.trailer.top); this.scene = scene; this.trucks = trucks; this.list = []; fleet.trucks = () => trucks.list; fleet.trailers = () => this.list; this.reset(saved); }
  /** The one behind the truck that is being driven. */
  get pulled() { return this.list.find(t => t.truck?.driver) ?? null; }
  /** Comes after the trucks, which the saved ones may hang on. The ones that hang on another trailer come last, from the front to the back. */
  reset(saved) {
    for (const t of this.list) { t.unhitch(); t.solid(false); this.scene.remove(t.group); t.blank(); }
    this.list = (saved ?? []).map(s => this.make(s)); const on = (s, i, front) => { const t = this.list[i]; if (front?.done && t.done && !front.trailer && !t.front && t.hook(front) && t.heldBy(front) && !t.train.includes(front)) t.hitch(front); };
    (saved ?? []).forEach((s, i) => on(s, i, this.trucks.list[s.truck])); (saved ?? []).forEach((s, i) => on(s, i, this.list[s.front]));
    for (const t of [...this.trucks.list, ...this.list]) { const c = this.list[t.up]; t.onto = c && c !== t && c.model.gate?.ramp && c.done ? c : null; t.up = undefined; if (t.onto) t.place(0); } for (const t of this.trucks.list) if (t.perch) { if (t.model.fork) t.stay(t.perch); t.perch = null; } this.trucks.settle(); seatAll(); this.settle();      // what stands on a trailer with a ramp
  }
  topOf(t) { return t.model.top; }
  make({ kind = 'trailer', x, z, turn = 0, has, heap, load = heap ? Array.from({ length: heap[1] }, () => ({ kind: heap[0], x: 0, z: 0, y: 0, turn: 0 })) : [], open = false, gap = false, up, liquid, seeds, bears, stack, small = false, berth, gauge, perch }) {
    if (kind === 'trailer' && has && !('hitch' in has)) has = { ...has, hitch: 0 };      // small ones had no hitch before
    if ((kind === 'rampsemi' || kind === 'shortramp') && has && 'plank' in has) { const { plank, ...rest } = has; has = { ...rest, iron: Math.round(plank / 1.5) }; }      // their floor was of planks before, 18 or 12 of them
    const t = new Trailer(kind, x, z, turn, partsOf(TRAILERS[kind].parts, has), GHOST); if (liquid) t.liquid = { kind: liquid[0], n: liquid[1], ...(liquid[2] && { used: liquid[2] }) }; if (gauge && t.model.vessel) t.setGauge(true); if (perch) t.stay(perch); if (bears) { t.bears = { kind: bears[0], has: { ...bears[1] }, way: bears[2] }; t.dress(); } if (stack && t.model.shelves) { t.stack = t.stack.map((_, i) => stack[i] ? { kind: stack[i][0], has: { ...stack[i][1] }, way: stack[i][2] } : null); t.dress(); } if (seeds) t.seeds = { kind: seeds[0], n: seeds[1] }; const { top, bed } = t.model; for (const it of load) t.load.push({ ...it });
    if (bed) t.bed = { along: top?.mid, high: top?.high, ...bed, back: false, wall: (end, sign) => t.wall(end, sign), top: (side, along) => !top ? 0 : this.hill(t, side, along + t.bed.along - top.mid) };
    if (t.model.room) t.berth = berthOf(t, berth);
    if (t.model.gate && open) { t.open = true; t.ajar = 1; } if (gap) { t.gap = true; t.dress(); } t.up = up; t.shrunk = kind === 'trailer' && !small && t.load.length > 0; t.swing(0); this.scene.add(t.group); if (!top?.bulk) this.sink(t.load); this.heap(t); return t;      // logs in the middle used to float when the ends were loaded
  }
  settle() { for (const t of this.list) t.solid(t.begun); setPlaced('trailers', this.list.filter(t => t.begun && !t.truck?.driver && !carried(t)).flatMap(t => t.circles())); }
  nameOf(t) { return t.model.name; }
  done(t) { return t.done; }
  left(t) { const { name, parts } = t.model; return t.done ? `The ${name} can take a hitch here` : `The ${name} needs ` + Object.keys(parts).map(k => [k, k === 'hitch' ? 0 : parts[k] - t.has[k]]).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${n > 1 ? namesOf(k) : nameOf(k)}`).join(', ') + (t.lacks ? '. A hitch is optional' : ''); }
  takes(t, kind) { return t.has[kind] < t.model.parts[kind]; }
  add(t, kind, i) { if (kind === 'hitch') t.mount(i); else t.has[kind]++; t.dress(); this.heap(t); this.settle(); }
  /** Takes hitch number i off. */
  unmount(t, i) { t.unmount(i); t.dress(); this.heap(t); this.settle(); }
  points(t) { return t.points(); }
  reach(pos) { return this.list.filter(t => t.distance(pos) < REACH); }
  check(x, z, turn, things, kind) {
    const [broad, thin] = TRAILERS[kind].spots, spots = broad.flatMap(a => (TRAILERS[kind].sides ?? [-0.8, 0, 0.8]).map(s => [s, a])).concat(thin.map(a => [0, a])).map(([s, a]) => ({ x: x + Math.cos(turn) * s + Math.sin(turn) * a, z: z - Math.sin(turn) * s + Math.cos(turn) * a }));
    if (spots.some(p => Math.abs(groundAt(p.x, p.z) - groundAt(x, z)) > 0.1)) return 'The ground is not level here';
    return spots.some(p => obstaclesNear(p.x, p.z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.45) || things.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.55)) ? 'Something is in the way' : null;
  }
  /** The small trailer was twice as long once. Its load from then: the front half stays on it, the rest is given back, as places around the middle of the back half. */
  halve(t) {
    t.shrunk = false; const front = t.load.filter(o => o.z >= 0), back = t.load.filter(o => o.z < 0), stay = front.length ? front : back, off = front.length ? back : []; for (const o of t.load) o.z += o.z < 0 ? 1 : -1;
    t.load = stay; this.sink(t.load); this.heap(t); return off;
  }
  lay(x, z, turn, kind) { this.list.push(this.make({ kind, x, z, turn })); this.settle(); }
  remove(t) { t.trailer?.unhitch(); t.unhitch(); t.solid(false); this.scene.remove(t.group); t.blank(); this.list.splice(this.list.indexOf(t), 1); this.settle(); return t.made; }
  /** The closest one, with how far it is. any: also when it isn't finished. */
  nearest(pos, any = false) { let best = null; for (const t of this.list) if (any || t.done) { const far = Math.hypot(t.x - pos.x, t.z - pos.z); if (!best || far < best.far) best = { cart: t, far }; } return best; }
  /** A loose one that a truck, or the last trailer behind it, stands right for, or null. */
  behind(truck, bare) { return this.list.find(t => t.fits(truck.tail, bare)) ?? null; }
  /** The truck or trailer that stands right for a loose one, or null. */
  before(t, bare) { return [...this.trucks.list, ...this.list].find(front => front !== t && Math.abs(front.speed) < 0.5 && t.fits(front, bare)) ?? null; }
  hitch(t, truck) { t.hitch(truck); this.settle(); }
  unhitch(t) { t.unhitch(); this.settle(); }
  update(dt, pos, far) { for (const t of this.list) { t.swing(dt); t.raise(dt); t.readOut(dt); if (t.berth) { const b = t.berth; b.pass = Math.max(0, (b.pass ?? 0) - dt); b.ajar = (b.ajar ?? 0) + ((b.pass > 0 ? 1 : 0) - (b.ajar ?? 0)) * (1 - Math.exp(-9 * dt)); t.door.rotation.y = b.ajar * 1.75; } t.group.visible = !!t.truck?.driver || Math.hypot(t.x - pos.x, t.z - pos.z) < far; } }
  clearings() { return this.list.flatMap(t => t.begun ? [] : ({ semi: [-1, 1, 3, 5], tiptrailer: [-1, 1, 3, 5], shortsemi: [-0.5, 1.5, 3.4], shorttip: [-0.5, 1.5, 3.4], tanktrailer: [-1, 1, 3, 5], shorttank: [-0.5, 1.5, 3.4], rampsemi: [-1, 1, 3, 5], shortramp: [-0.5, 1.5, 3.4], logsemi: [-1, 1, 3, 5], shortlog: [-0.5, 1.5, 3.4], dolly: [0, 1.8], loader: [-0.8, 0.8], claw: [-0.8, 0.8], smalltip: [0, 1.6], sprayer: [-0.5, 1.6], headtrailer: [-1.5, 0.2, 1.8, 3.4], wheathead: [0], headrack: [-0.6, 0.5], cornhead: [0], roothead: [0], seeder: [0], cultivator: [-0.5, 1.5] }[t.kind] ?? [-1, 1, 3]).map(a => ({ ...t.point(0, a), wide: 1.6 }))); }
  save() { return this.list.map(t => ({ ...(t.raisedUp && { perch: [Math.round(t.pos.y * 1000) / 1000, Math.round(t.slope * 1e4) / 1e4] }), kind: t.kind, x: t.x, z: t.z, turn: t.turn, has: t.has, ...t.packed, ...(t.seeds.n && { seeds: [t.seeds.kind, t.seeds.n] }), ...(t.bears && { bears: [t.bears.kind, t.bears.has, t.bears.way] }), ...(t.stack.some(Boolean) && { stack: t.stack.map(s => s && [s.kind, s.has, s.way]) }), open: t.open, ...(t.berth && { berth: { ...(t.berth.hired && { hired: t.berth.hired }), ...(t.berth.kept && { kept: true }), ...(t.berth.offered && { offered: true }) } }), ...(t.kind === 'trailer' && !t.shrunk && { small: true }), ...(t.gap && { gap: true }), ...(t.onto && { up: this.list.indexOf(t.onto) }), truck: this.trucks.list.indexOf(t.front), front: this.list.indexOf(t.front) })); }
}
/** A finished one, to be put in the world as it is. */
export const WHOLE_TRAILER = { ...TRAILERS.trailer.parts };
