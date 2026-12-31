// Hoses: made of rubber, with copper couplings. Whoever holds one clicks on two things, and it hangs between them as long as both stay there. What is
// in the one runs into the other by itself: from the tap of an oil pump, or from a barrel, into a barrel, the tank of a vehicle or a
// generator that runs on fuel, a tanker, or crude oil into the tank of a refinery, sulfur into that of a powder mill. The clicking itself is in main.js.
// A well with a tap on it gives water without end, s says on which side the tap is.
// The gas station has 'nozzle', the hose of a pump, with its number as s, and 'depot', its big tank.
// An end is { type, o }: 'tower' for the tap of the monument, 'well', 'trough' for a water trough, whose taps work like those of a well, 'pump' or 'gen' from power.js, 'vat' for the tank of a refinery from halls.js, 'out' for one of the tanks for what it made, where s says which one, 'truck', for a fuel tank of a vehicle, where s is its number, 'cargo' for the long tank of a tanker, or 'barrel', which also has kit and c when it stands on the vehicle c. s: which side of it the hose is on.
import * as THREE from 'three';
import { groundAt } from './world.js';
import { BARREL, barrelOf, inBarrel, LIQUIDS, LITRES } from './items.js';
import { TANK, TAP } from './oil.js';
import { OUTS, VAT } from './halls.js';
import { LITRES_IN } from './troughs.js';

/** How long a hose is, in metres. */
export const HOSE = 10;
const QUICK = 0.1, FLOW = 0.4, LOOK = 0.2, THICK = 0.042, STEPS = 32, ARM = 2.6;      // FLOW: seconds for ten litres, QUICK: the same at a gas station, LOOK: how often it is looked at what moved, ARM: how far away one can be taken off
const RUBBER = new THREE.MeshLambertMaterial({ color: '#26252a' }), COPPER = new THREE.MeshLambertMaterial({ color: '#c46a3c', flatShading: true }), GOOD = new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), BAD = new THREE.MeshBasicMaterial({ color: '#ff5a48' });
const CUFF = new THREE.CylinderGeometry(0.05, 0.05, 0.15, 8), LUMP = new THREE.SphereGeometry(0.058, 8, 6); CUFF.rotateX(Math.PI / 2); CUFF.translate(0, 0, 0.05);
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), at = (o, x, z) => ({ x: o.x + Math.cos(o.turn) * x + Math.sin(o.turn) * z, z: o.z - Math.sin(o.turn) * x + Math.cos(o.turn) * z });
/** Which side of a thing a place is on, 1 or -1: across it for a vehicle, along it for the others. */
const sideOf = (e, p) => { const { o } = e, dx = p.x - o.x, dz = p.z - o.z; return (e.type === 'cargo' || e.type === 'vat' || e.type === 'depot' ? dx * Math.cos(o.turn) - dz * Math.sin(o.turn) : dx * Math.sin(o.turn) + dz * Math.cos(o.turn) - (e.type === 'pump' ? TAP[2] : 0)) < 0 ? -1 : 1; };
const same = (a, b) => !!a && !!b && a.o === b.o && a.type === b.type && (a.type !== 'out' && a.type !== 'nozzle' && a.type !== 'truck' && a.type !== 'well' && a.type !== 'trough' || a.s === b.s);
/** Which of the tanks for fuel, bitumen and sulfur an end is on: the side says it. */
const nth = e => OUTS.findIndex(o => o.side === e.s);

export class Hoses {
  /** list: { a, b, mesh, ... }: it runs from a to b. from: the end that was clicked first. kits: the lists of vehicles that barrels stand on. drop(place): puts one on the ground that fell off. */
  constructor(scene, saved, { items, power, halls, trucks, kits, wells, troughs, tower, drop, calm }) { Object.assign(this, { scene, items, power, wells, troughs, tower, halls, trucks, kits, drop, calm, list: [], from: null, wait: 0 }); this.trial = null; this.reset(saved); }
  reset(saved) {
    for (const h of this.list) this.clear(h); this.list = []; this.from = null; this.show(null);
    for (const s of saved ?? []) { const [a, b] = s.map(p => this.find(p)); if (a && b && !this.why(a, b, true)) this.join(a, b, true); else if (s[0][0] !== 'nozzle') this.items.scatter(s[0][1], s[0][2], { hose: 1 }, 0); }
  }
  save() { const about = e => [e.type, ...[e.c ? e.c.x : e.o.x, e.c ? e.c.z : e.o.z].map(v => Math.round(v * 1000) / 1000), e.s, ...(e.type === 'barrel' ? [e.c ? e.c.load.indexOf(e.o) : e.o.y, e.c ? 1 : 0] : [])]; return this.list.map(h => [about(h.a), about(h.b)]); }
  /** The end that was saved, or undefined. */
  find([type, x, z, s, more, on]) {
    const near = o => [o, o.was].some(p => p && Math.hypot(p.x - x, p.z - z) < 0.12); if (type === 'truck') { const o = this.trucks.list.find(near), i = o && (o.tankOrder.includes(s) ? s : o.tankOrder[0]); return i === undefined || o.hasCan(i) ? undefined : { type, o, s: i }; }
    if (type === 'cargo') { const o = this.tankers.find(near); return o && { type, o, s }; }
    if (type === 'well') { const o = this.wells.list.find(near); if (!o) return undefined; if (!o.taps.length) { s = s === -1 ? -1 : 1; this.wells.mount({ w: o, side: s }); } return { type, o, s: o.taps.includes(s) ? s : o.taps[0] }; }      // at first a hose went on wells without a tap: that one is given
    if (type === 'trough') { const o = this.troughs.list.find(near); return o?.taps.includes(s) ? { type, o, s } : undefined; }
    if (type === 'tower') { const o = this.tower.taps.find(near); return o && { type, o, s: 1 }; }
    if (type === 'vat' || type === 'out') { const o = this.vats.find(near); return o && { type, o, s }; }
    if (type !== 'barrel') { const o = this.power.list.find(near); return o && { type, o, s }; }
    if (on) { for (const kit of this.kits) for (const c of kit.list) if (near(c) && inBarrel(c.load?.[more]?.kind)) return { type, o: c.load[more], kit, c, s }; return undefined; }
    const o = this.items.loose.find(o => inBarrel(o.kind) && near(o) && Math.abs(o.y - more) < 0.1); return o && { type, o, s };
  }

  /** The vehicles with a long tank. */
  get tankers() { return this.kits.slice(0, 2).flatMap(kit => kit.list).filter(t => t.model.vessel && t.done); }

  /** The refineries and powder mills, which have a tank for crude oil or sulfur. */
  get vats() { return this.halls.list.filter(h => h.crude !== undefined && this.halls.done(h)); }
  /** What goes into the tank of one of those. */
  vatKind(e) { return e.o.plan.machines[0].vat; }

  // ---------- its ends ----------
  /** Whether what an end is on is still there. */
  there(e) { return e.type === 'tower' ? this.tower.taps.includes(e.o) : e.type === 'barrel' ? !!inBarrel(e.o.kind) && (e.c ? e.kit.list.includes(e.c) && e.c.load.includes(e.o) : this.items.loose.includes(e.o)) : e.type === 'truck' ? this.trucks.list.includes(e.o) && e.o.tankOrder.includes(e.s) : e.type === 'cargo' ? this.tankers.includes(e.o) : e.type === 'well' ? this.wells.list.includes(e.o) && e.o.taps.includes(e.s) : e.type === 'trough' ? this.troughs.list.includes(e.o) && e.o.taps.includes(e.s) : e.type === 'vat' || e.type === 'out' ? this.vats.includes(e.o) : this.power.list.includes(e.o) && this.power.done(e.o); }
  /** Where a barrel stands, wherever that is. */
  spot(e) { if (!e.c) return e.o; const top = e.kit.topOf(e.c); return { ...e.kit.place(e.c, e.o.x, e.o.z + top.mid), y: e.c.group.position.y + top.high + e.o.y }; }
  /** Where a hose is fixed, and which way it leaves from there: { x, y, z, dx, dz }. to: a place it goes to. */
  plug(e, to) {
    if (e.type === 'barrel') { const p = this.spot(e), d = apart(p, to) || 1, dx = (to.x - p.x) / d, dz = (to.z - p.z) / d; return { x: p.x + dx * 0.25, y: p.y + 0.6, z: p.z + dz * 0.25, dx, dz }; }
    if (e.type === 'tower') return this.tower.tapAt(e.o); if (e.type === 'well') return this.wells.tapAt(e.o, e.s); if (e.type === 'trough') return this.troughs.tapAt(e.o, e.s);
    if (e.type === 'truck') { const { o } = e, [x, y, z, , across, r] = o.root.userData.tankAt[e.s], w = Math.sign(x) || 1, sin = Math.sin(o.turn), cos = Math.cos(o.turn); return { ...(across ? o.point(x, z - r + 0.02) : o.point(x + w * (r - 0.02), z)), y: o.heightAt(z) + y, dx: across ? -sin : cos * w, dz: across ? -cos : -sin * w }; }
    if (e.type === 'nozzle') return this.power.spout(e.o, e.s); if (e.type === 'depot') return this.power.spout(e.o, e.s ?? sideOf(e, to), true);
    const { o } = e, s = e.s ?? sideOf(e, to), sin = Math.sin(o.turn), cos = Math.cos(o.turn);
    if (e.type === 'cargo') return { ...o.tapAt(s), dx: cos * s, dz: -sin * s };
    if (e.type === 'vat') return { ...at(o, VAT.x + s * (VAT.r + 0.42), VAT.z), y: o.group.position.y + VAT.tap * 0.9, dx: cos * s, dz: -sin * s };
    if (e.type === 'out') { const t = OUTS[nth(e)]; return { ...at(o, t.x, t.z + t.r + 0.42), y: o.group.position.y + t.tap * 0.9, dx: sin, dz: cos }; }
    const [x, y, mid, z] = e.type === 'pump' ? TAP : [-0.34, 0.73, 0, 0.36]; return { ...at(o, x, mid + z * s), y: o.group.position.y + y, dx: sin * s, dz: cos * s };
  }
  /** What a hose can go to close to a place, each with the points to aim at. */
  near(pos) {
    const out = [], hand = this.from?.type === 'nozzle'; for (const o of this.power.list) if (o.plan.serves && !hand && this.power.done(o) && apart(o, pos) < 9) { const e = { type: 'depot', o }; e.s = sideOf(e, pos); const p = this.plug(e, pos); if (apart(p, pos) < 2.8) out.push([e, [p, { ...p, y: p.y + 0.25 }, ...[-1, 0, 1].flatMap(d => [0.5, 1.2, 1.9].map(y => ({ x: p.x - e.s * Math.cos(o.turn) * 0.35 + Math.sin(o.turn) * d, y: o.group.position.y + y, z: p.z + e.s * Math.sin(o.turn) * 0.35 + Math.cos(o.turn) * d })))]]); }
    for (const o of this.power.list) if ((o.plan.pumps || o.plan.liquid) && this.power.done(o)) { const e = { type: o.plan.pumps ? 'pump' : 'gen', o, s: 1 }; e.s = sideOf(e, pos); const p = this.plug(e, pos); if (apart(p, pos) < 2.8) out.push([e, o.plan.pumps ? [p, { ...p, y: p.y + 0.25 }] : this.power.points(o)]); }
    for (const o of this.vats) if (apart(o, pos) < 7) { const e = { type: 'vat', o }; e.s = sideOf(e, pos); const p = this.plug(e, pos); if (apart(p, pos) < 2.8) out.push([e, [p, { ...p, y: p.y + 0.25 }, ...[0.5, 1, 1.4].flatMap(u => [-0.5, 0, 0.5].map(d => ({ ...at(o, VAT.x + e.s * VAT.r * 0.8, VAT.z + d), y: o.group.position.y + u })))]]); }
    for (const o of this.vats) if (o.goods && apart(o, pos) < 7) for (const t of OUTS) { const e = { type: 'out', o, s: t.side }, p = this.plug(e, pos); if (apart(p, pos) < 2.8) out.push([e, [p, { ...p, y: p.y + 0.25 }, ...[0.45, 0.9, 1.3].flatMap(u => [-0.3, 0, 0.3].map(d => ({ ...at(o, t.x + d, t.z + t.r * 0.8), y: o.group.position.y + u })))]]); }
    for (const t of this.trucks.list) if (t.done && !t.driver && Math.hypot(t.x - pos.x, t.z - pos.z) < 7) for (const i of t.tankOrder) if (!t.hasCan(i) && t.atTank(i, pos)) { const points = t.fuelPoints(i); if (points.some(p => apart(p, pos) < 2.6)) out.push([{ type: 'truck', o: t, s: i }, points]); }
    for (const o of this.tankers) if (!(o.truck ?? o).driver && Math.hypot(o.x - pos.x, o.z - pos.z) < 11) { const points = o.tankPoints; if (points.some(p => apart(p, pos) < 2.6)) { const e = { type: 'cargo', o }; e.s = sideOf(e, pos); out.push([e, points]); } }
    for (const o of this.tower.taps) if (apart(this.tower.tapAt(o), pos) < 2.8) out.push([{ type: 'tower', o, s: 1 }, this.tower.tapPoints(o)]);
    for (const { w, side } of this.wells.tapsNear(pos, true)) out.push([{ type: 'well', o: w, s: side }, this.wells.tapPoints({ w, side })]);
    for (const { w, side } of this.troughs.tapsNear(pos, true)) out.push([{ type: 'trough', o: w, s: side }, this.troughs.tapPoints({ w, side })]);
    const barrel = e => { const p = this.spot(e); if (apart(p, pos) < 2.8 && Math.abs(p.y - pos.y) < 2) out.push([e, [0.15, 0.4, 0.65].map(y => ({ x: p.x, y: p.y + y, z: p.z }))]); };
    for (const o of this.items.loose) if (inBarrel(o.kind) && Math.abs(o.x - pos.x) < 3) barrel({ type: 'barrel', o });
    for (const kit of this.kits) for (const c of kit.list) if (Math.hypot(c.x - pos.x, c.z - pos.z) < 12) for (const o of c.load ?? []) if (inBarrel(o.kind)) barrel({ type: 'barrel', o, kit, c });
    return hand ? out.filter(([e]) => e.type === 'truck' || e.type === 'gen' || e.type === 'barrel') : out;
  }
  nameOf(e) { return e.type === 'nozzle' ? 'pump' : e.type === 'depot' ? 'tank of the gas station' : e.type === 'tower' ? 'monument' : e.type === 'barrel' ? 'barrel' : e.type === 'well' ? 'tap of the well' : e.type === 'trough' ? e.o.pipe ? `tap of the ${e.o.kind}` : 'water trough' : e.type === 'pump' ? 'tap of the oil pump' : e.type === 'gen' ? 'fuel generator' : e.type === 'vat' ? `tank of the ${e.o.plan.machines[0].name}` : e.type === 'out' ? `${OUTS[nth(e)].kind} tank of the refinery` : e.type === 'truck' ? `fuel tank of the ${e.o.model.name}` : e.o.model.name; }
  /** What is in an end, in words. */
  text(e) {
    if (e.type === 'tower') return this.tower.tapText(e.o); if (e.type === 'well') return 'A well never runs dry'; if (e.type === 'trough') return this.troughs.text(e.o); if (e.type === 'pump') return `${(e.o.oil * LITRES).toLocaleString('en-US')} of ${(TANK * LITRES).toLocaleString('en-US')} L of crude oil`; if (e.type === 'gen' || e.type === 'nozzle' || e.type === 'depot') return this.power.tankText(e.o); if (e.type === 'vat') return `${(e.o.crude * LITRES).toLocaleString('en-US')} of ${(VAT.most * LITRES).toLocaleString('en-US')} L of ${LIQUIDS[this.vatKind(e)].name}`; if (e.type === 'out') { const i = nth(e); return `${(e.o.goods[i] * LITRES).toLocaleString('en-US')} of ${(OUTS[i].most * LITRES).toLocaleString('en-US')} L of ${LIQUIDS[OUTS[i].kind].name}`; } if (e.type === 'cargo') return e.o.liquidText; if (e.type === 'truck') return this.trucks.tankText(e.o);
    const { kind, n } = inBarrel(e.o.kind); return n ? `Barrel: ${n * LITRES} of ${BARREL * LITRES} L of ${LIQUIDS[kind].name}` : 'Empty barrel';
  }
  /** What can come out of an end: a kind of liquid, or null. */
  gives(e) { return e.type === 'nozzle' ? 'fuel' : e.type === 'pump' ? 'oil' : e.type === 'well' ? 'water' : e.type === 'out' ? OUTS[nth(e)].kind : e.type === 'barrel' ? inBarrel(e.o.kind).n ? inBarrel(e.o.kind).kind : null : e.type === 'cargo' && e.o.liquid.n ? e.o.liquid.kind : null; }
  /** How much there is in the tank of an oil pump, or in one of those of a refinery. Others are empty when they give nothing. */
  stock(e) { return e.type === 'nozzle' ? e.o.fuel : e.type === 'pump' ? e.o.oil : e.type === 'out' ? e.o.goods[nth(e)] : e.type === 'well' ? 10 : 1; }
  /** Two ends as [where it comes from, where it goes]. The first one that was clicked is emptied, when both would do. */
  sorted(a, b) { const last = e => e.type === 'tower' || e.type === 'truck' || e.type === 'gen' || e.type === 'vat' || e.type === 'depot' || e.type === 'trough', first = e => e.type === 'nozzle' || e.type === 'pump' || e.type === 'out' || e.type === 'well'; return last(a) && !last(b) || first(b) && !first(a) || !last(a) && !last(b) && !first(a) && !this.gives(a) && this.gives(b) ? [b, a] : [a, b]; }
  /** Turns two ends to the sides that face each other. */
  face(a, b) { const free = e => e.type !== 'nozzle' && e.type !== 'tower' && e.type !== 'truck' && e.type !== 'out' && e.type !== 'well' && e.type !== 'trough'; if (free(a)) a.s = sideOf(a, this.where(b)); if (free(b)) b.s = sideOf(b, this.where(a)); }
  /** Why a hose can't go between two ends, or null. */
  why(x, y, quiet) {
    const [a, b] = this.sorted(x, y); if (!quiet) this.face(a, b); const d = apart(this.plug(a, this.where(b)), this.plug(b, this.where(a))); if (a.type === 'pump' && b.type === 'pump') return 'A hose can’t go from pump to pump'; if (b.type === 'pump' || b.type === 'out' || b.type === 'well') return 'Both of these only give something out'; if (a.type === 'tower' || b.type === 'tower' && ['truck', 'gen', 'vat', 'trough', 'depot'].includes(a.type)) return 'The other end has to go to a tanker or a barrel'; if (a.type === 'trough' || b.type === 'trough' && ['truck', 'gen', 'vat', 'depot'].includes(a.type)) return 'The trough needs water, from a well, a tanker or a barrel'; if (a.type === 'vat' || b.type === 'vat' && (a.type === 'truck' || a.type === 'gen' || a.type === 'depot')) return this.vatKind(a.type === 'vat' ? a : b) === 'oil' ? 'The refinery needs crude oil, from an oil pump, a tanker or a barrel' : 'The powder mill needs sulfur, from a refinery, a tanker or a barrel'; if (a.type === 'depot' || b.type === 'depot' && (a.type === 'truck' || a.type === 'gen')) return 'The big tank is filled from a tanker, a barrel or a refinery'; if (a.type === 'truck' || a.type === 'gen') return 'One end has to go to a barrel or a tanker with fuel';
    const what = this.gives(a), tank = b.type === 'truck' || b.type === 'gen' || b.type === 'depot';
    if (b.type === 'tower') { if (what && !this.tower.wetRoom(b.o, what)) return `The monument needs no ${LIQUIDS[what].name} now`; return d > HOSE ? `Too far, ${d.toFixed(0)} m. A hose reaches ${HOSE} m` : null; }
    if (b.type === 'trough' && what && what !== 'water') return `The trough needs water, not ${LIQUIDS[what].name}`;
    if (b.type === 'vat') { const want = this.vatKind(b); if (what && what !== want) return `The ${b.o.plan.machines[0].name} needs ${LIQUIDS[want].name}, not ${LIQUIDS[what].name}`; } else if (tank && what && what !== 'fuel') return `The ${this.nameOf(b)} needs fuel, not ${LIQUIDS[what].name}`; const has = !tank && this.gives(b);
    const { takes } = b.type === 'cargo' ? b.o.model.vessel : {}; if (takes && what && !takes.includes(what)) return `The ${this.nameOf(b)} takes ${takes.join(' or ')}, not ${LIQUIDS[what].name}`;
    if (what && has && what !== has) return `There is ${LIQUIDS[has].name} in the ${b.type === 'barrel' ? 'other barrel' : this.nameOf(b)}`; return d > HOSE ? `Too far, ${d.toFixed(0)} m. A hose reaches ${HOSE} m` : null;
  }
  where(e) { return e.type === 'barrel' ? this.spot(e) : e.type === 'nozzle' ? this.power.spout(e.o, e.s) : e.type === 'depot' ? this.power.depotAt(e.o) : e.o; }
  /** Whether hose n of the pumps of a gas station is in the hand or on something. */
  busy(o, n) { const it = e => e?.type === 'nozzle' && e.o === o && e.s === n; return it(this.from) || this.list.some(h => it(h.a)); }
  /** Whether one is on a fuel tank of a vehicle, or on number i of those. */
  onTank(t, i) { return this.list.some(h => [h.a, h.b].some(e => e.type === 'truck' && e.o === t && (i === undefined || e.s === i))); }
  between(a, b) { return this.list.find(h => same(h.a, a) && same(h.b, b) || same(h.a, b) && same(h.b, a)) ?? null; }

  // ---------- hanging there ----------
  join(x, y, quiet) { const [a, b] = quiet ? [x, y] : this.sorted(x, y), h = { a, b, due: 0, runs: false, u: 0, mesh: new THREE.Group() }; this.scene.add(h.mesh); this.list.push(h); this.stretch(h); return h; }
  clear(h) { this.scene.remove(h.mesh); h.tube?.geometry.dispose(); }
  part(h) { this.clear(h); this.list.splice(this.list.indexOf(h), 1); }
  /** The way it lies: down from both ends, and along the ground in between. */
  way(p, q) {
    const d = apart(p, q) || 1, nx = (q.z - p.z) / d, nz = -(q.x - p.x) / d, v = (x, y, z) => new THREE.Vector3(x, y, z), low = (t, bend) => { const x = p.x + (q.x - p.x) * t + nx * bend, z = p.z + (q.z - p.z) * t + nz * bend; return v(x, Math.max(0, groundAt(x, z, Math.min(p.y, q.y))) + THICK + 0.02, z); };
    const out = (e, far) => v(e.x + e.dx * far, e.y - 0.05, e.z + e.dz * far), near = Math.min(0.32, 0.9 / d); if (d < 1.3) return [v(p.x, p.y, p.z), out(p, 0.18), low(0.5, 0.25), out(q, 0.18), v(q.x, q.y, q.z)];
    return [v(p.x, p.y, p.z), out(p, 0.22), low(near, 0.05), ...(d > 3 ? [low(0.35, 0.22), low(0.65, -0.22)] : [low(0.5, 0.15)]), low(1 - near, -0.05), out(q, 0.22), v(q.x, q.y, q.z)];
  }
  stretch(h) {
    const p = this.plug(h.a, this.where(h.b)), q = this.plug(h.b, this.where(h.a)), key = [p, q].flatMap(o => [o.x, o.y, o.z].map(n => n.toFixed(2))).join(); h.long = apart(p, q); if (h.key === key) return; h.key = key;
    const curve = new THREE.CatmullRomCurve3(this.way(p, q), false, 'centripetal'), g = new THREE.TubeGeometry(curve, STEPS, THICK, 6); h.points = curve.getPoints(STEPS * 2);
    if (h.tube) { h.tube.geometry.dispose(); h.tube.geometry = g; } else { h.tube = new THREE.Mesh(g, RUBBER); h.cuffs = [0, 1].map(() => new THREE.Mesh(CUFF, COPPER)); h.lump = new THREE.Mesh(LUMP, RUBBER); for (const m of [h.tube, ...h.cuffs]) m.castShadow = m.receiveShadow = true; h.lump.visible = false; h.mesh.add(h.tube, ...h.cuffs, h.lump); }
    [p, q].forEach((e, i) => { h.cuffs[i].position.set(e.x, e.y, e.z); h.cuffs[i].rotation.y = Math.atan2(e.dx, e.dz); });
  }
  /** The hose that is being laid, from the first end to a place. */
  show(to, ok) {
    if (this.trial) { this.scene.remove(this.trial); this.trial.geometry.dispose(); this.trial = null; } if (!this.from || !to) return;
    if (to.dx === undefined && this.from.type !== 'nozzle' && this.from.type !== 'tower' && this.from.type !== 'truck' && this.from.type !== 'out' && this.from.type !== 'well' && this.from.type !== 'trough') this.from.s = sideOf(this.from, to); const p = this.plug(this.from, to), q = to.dx === undefined ? { ...to, dx: 0, dz: 0 } : to; this.trial = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(this.way(p, q), false, 'centripetal'), STEPS, THICK * 0.8, 5), ok ? GOOD : BAD); this.scene.add(this.trial);
  }
  /** The hose that the middle of the view is on, close to the player: { hose, x, y, z }, or null. off(point): how far the look passes from a point. */
  aimed(pos, off) {
    let best = null, least = 0.1; for (const hose of this.list) for (const p of hose.points) { if (apart(p, pos) > ARM || p.y > pos.y + 2) continue; const d = off(p); if (d < least) { least = d; best = { hose, x: p.x, y: p.y, z: p.z }; } } return best;
  }

  // ---------- what runs through it ----------
  room(e, what) { if (e.type === 'tower') return this.tower.wetRoom(e.o, what) > 0; if (e.type === 'trough') return what === 'water' && e.o.water <= LITRES_IN - LITRES; if (e.type === 'vat') return what === this.vatKind(e) && e.o.crude < VAT.most; if (e.type === 'cargo') { const { kind, n, used } = e.o.liquid; return (n < e.o.model.vessel.most || used > 0) && (e.o.model.vessel.takes?.includes(what) ?? true) && (!n || kind === what); } if (e.type === 'barrel') { const { kind, n } = inBarrel(e.o.kind); return n < BARREL && (!n || kind === what); } return what === 'fuel' && this.gap(e) > 0.05; }
  /** How many litres still fit in a fuel tank or a fuel generator. */
  gap(e) { return e.type === 'depot' ? e.o.plan.most - e.o.fuel : e.type === 'gen' ? e.o.plan.most - e.o.fuel : e.o.roomIn(e.s); }
  /** Whether something runs through one now. */
  flows(h) { const what = this.gives(h.a); return !!what && this.stock(h.a) > 0 && this.room(h.b, what) && !(h.a.type === 'nozzle' && h.b.type === 'barrel' && h.a.o.fuel < LITRES); }
  turn(e, kind, n) { const now = barrelOf(kind, n); if (e.c) e.kit.turnInto(e.c, e.o, now); else { e.o.kind = now; this.items.stale = true; } }
  fill(o, kind, n) { if (!Number.isFinite(n)) return; o.liquid = n > 0 ? { kind, n } : { kind: null, n: 0 }; }
  /** Ten litres go from one end to the other, or a hundred when both are big. Into a fuel tank the last ones go one by one, so that it gets full: what a barrel gives is counted in tens, owed is what is gone of the next ten. */
  pour(h) {
    const { a, b } = h;
    if (b.type === 'tower') { const what = this.gives(a), n = a.type === 'barrel' ? 1 : Math.min(10, this.tower.wetRoom(b.o, what), a.type === 'cargo' ? a.o.liquid.n : this.stock(a)); if (a.type === 'cargo') this.fill(a.o, what, a.o.liquid.n - n); else if (a.type === 'barrel') this.turn(a, what, inBarrel(a.o.kind).n - 1); else if (a.type === 'pump') a.o.oil -= n; else if (a.type === 'out') this.halls.stash(a.o, nth(a), -n); return this.tower.add(b.o, what, n); }
    const what = this.gives(a), big = e => e.type === 'pump' || e.type === 'well' || e.type === 'cargo' || e.type === 'vat' || e.type === 'out' || e.type === 'depot', less = n => { if (a.type === 'well') return; if (a.type === 'nozzle') { a.o.fuel = Math.max(0, a.o.fuel - n * LITRES); return; } if (a.type === 'pump') a.o.oil -= n; else if (a.type === 'out') this.halls.stash(a.o, nth(a), -n); else if (a.type === 'cargo') { const { used } = a.o.liquid; this.fill(a.o, what, a.o.liquid.n - n); if (used && a.o.liquid.n) a.o.liquid.used = used; } else this.turn(a, what, inBarrel(a.o.kind).n - n); };
    if (b.type === 'truck' || b.type === 'gen' || b.type === 'depot' && this.gap(b) < 10 * LITRES) {
      const n = Math.min(LITRES, this.gap(b), a.type === 'cargo' ? a.o.litres : a.type === 'nozzle' ? a.o.fuel : LITRES), whole = Math.ceil(n - 1e-6); if (b.type === 'truck') b.o.pourTank(b.s, n); else this.power.pourIn(b.o, n);
      if (a.type === 'cargo') { const left = a.o.litres - whole, tens = Math.ceil(left / LITRES); this.fill(a.o, what, tens); if (tens * LITRES > left) a.o.liquid.used = tens * LITRES - left; return; }
      if (a.type === 'nozzle') { a.o.fuel = Math.max(0, a.o.fuel - whole); return; }
      h.owed = (h.owed ?? 0) + whole; if (h.owed >= LITRES) { h.owed -= LITRES; less(1); } return;
    }
    if (a.type === 'cargo' || b.type === 'cargo' || b.type === 'vat' || b.type === 'depot') {
      const n = big(a) && big(b) ? Math.min(10, a.type === 'cargo' ? a.o.liquid.n : this.stock(a), b.type === 'vat' ? VAT.most - b.o.crude : b.type === 'depot' ? Math.floor(this.gap(b) / LITRES) : b.o.model.vessel.most - b.o.liquid.n) : 1; less(n);
      if (b.type === 'depot') return this.power.pourIn(b.o, n * LITRES); if (b.type === 'vat') return this.halls.pump(b.o, n); if (b.type === 'cargo') return this.fill(b.o, what, b.o.liquid.n + n);
    } else less(1);
    if (b.type === 'trough') return this.troughs.pour(b.o, LITRES);
    this.turn(b, what, inBarrel(b.o.kind).n + 1);
  }
  /** What it says when someone looks at one. */
  about(h) { const what = this.gives(h.a), into = this.text(h.b); return !what || !this.stock(h.a) ? `Hose: nothing comes out of the ${this.nameOf(h.a)}. ${into}` : this.flows(h) ? `Hose: ${LIQUIDS[what].name} is running. ${into}` : h.b.o?.kind === 'greenhouse' ? `Hose: nothing to water. ${into}` : `Hose: the ${this.nameOf(h.b)} is full`; }
  update(dt, pos, far) {
    if (this.from && !this.there(this.from)) this.from = null; if (!this.list.length) return;
    if ((this.wait -= dt) <= 0) {
      this.wait = LOOK; for (const h of [...this.list]) { const ends = [h.a, h.b].filter(e => this.there(e)); if (ends.length === 2) this.stretch(h); if (ends.length === 2 && h.long < HOSE + 1) continue; const p = h.points[ends.length === 2 ? STEPS : ends[0] === h.b ? STEPS * 2 - 5 : 5]; this.part(h); if (h.a.type !== 'nozzle') this.drop({ x: p.x, z: p.z }); }
    }
    for (const h of this.list) {
      h.mesh.visible = apart(h.points[STEPS], pos) < far; h.runs = this.flows(h); const flow = h.a.type === 'nozzle' ? QUICK : FLOW; if (h.runs) { h.due += dt; while (h.due >= flow && this.flows(h)) { h.due -= flow; this.pour(h); } } else h.due = 0;
      h.lump.visible = h.runs && !this.calm; if (h.lump.visible) { h.u = (h.u + dt * 1.6 / Math.max(1, h.long)) % 1; const k = h.u * STEPS * 2, i = Math.floor(k); h.lump.position.lerpVectors(h.points[i], h.points[Math.min(i + 1, STEPS * 2)], k - i); }
    }
  }
}
