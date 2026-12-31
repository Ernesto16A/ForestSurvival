// The trucks the player builds: a blueprint is placed like that of a cart, and the parts from a factory and some planks are added
// to it by hand. A finished one is driven, see truck.js, and things are placed on its bed by hand, see tops.js.
import * as THREE from 'three';
import { groundAt, obstaclesNear, setPlaced } from './world.js';
import { isEngine, isTank, nameOf, namesOf, TANKS } from './items.js';
import { BLOCKED, GHOST } from './fires.js';
import { Tops } from './tops.js';
import { MODELS, Truck } from './truck.js';
import { HEADERS } from './harvester.js';
import { partsOf } from './vehicle.js';
import { carried, fleet } from './ramps.js';

const none = kind => Object.fromEntries(Object.keys(MODELS[kind].parts).map(k => [k, 0]));
const REACH = 1.4;      // how far from its outline the player can be
export function ghostTruck(kind = 'truck') {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; object.clear(); object.add(MODELS[kind].build(none(kind), yes ? GHOST : BLOCKED).root); } } };
}

export class Trucks extends Tops {
  get snaps() { return true; }
  constructor(scene, saved) { super(MODELS.truck.top); this.scene = scene; this.list = []; this.reset(saved); }
  /** The one that is being driven. */
  get pulled() { return this.list.find(t => t.driver) ?? null; }
  reset(saved) { for (const t of this.list) { t.solid(false); this.scene.remove(t.group); t.blank(); } this.list = (saved ?? []).map(t => this.make(t)); this.settle(); }
  /** What its bed is like. A semi-truck has none. */
  topOf(t) { return t.deck ?? t.model.top; }
  make({ kind = 'truck', x, z, turn = 0, has: had, heap, load = heap ? Array.from({ length: heap[1] }, () => ({ kind: heap[0], x: 0, z: 0, y: 0, turn: 0 })) : [], open = false, gap = false, up, fuel, liquid, tool, grain, grist, gauge, works = false, pipes, hood = false, motorless = false, turbo = false, tanksOff, fitted, tanks, motor, bears, cans = [], perch }) {
    const has = kind === 'harvester' && had && !('hitch' in had) ? { ...had, hitch: 0 } : had;      // the first ones had no hitch
    const t = new Truck(kind, x, z, turn, partsOf(MODELS[kind].parts, has), GHOST); if (liquid) t.liquid = { kind: liquid[0], n: liquid[1] }; t.working = works; if (pipes) [t.spouts.grain.open, t.spouts.grist.open] = pipes.map(Boolean); if (gauge && t.model.vessel) t.setGauge(true); const { top, bed } = t.model; if (isEngine(motor)) { t.motorKind = motor; t.dress(); } if (turbo && !motorless) { t.turbo = true; t.dress(); } const bare = tanksOff ?? Array.from({ length: t.model.parts.tank }, (_, i) => i).filter(i => i >= t.has.tank); if (bare.length || fitted) { t.tanksOff = [...bare]; t.fitted = [...fitted ?? []].map(k => isTank(k) ? k : 'tank'); t.dress(); } if (fuel >= 0) t.fuel = fuel; if (tanks) t.litresIn = [...tanks]; for (const [i, n] of cans) t.setCan(i, n);      // one from before there was fuel is full
    if (perch) { t.perch = perch; t.stay(perch); } for (const it of load) t.load.push({ ...it });
    if (bed) t.bed = { along: top.mid, ...bed, high: top.high, back: false, wall: (end, sign) => t.wall(end, sign), top: (side, along) => this.hill(t, side, along + t.bed.along - top.mid) };
    if (t.model.reaps) { if (grain) t.grain = { kind: grain[0], n: grain[1] }; if (grist) t.grist = { kind: grist[0], n: grist[1] }; if (HEADERS[tool?.header]) { t.tool = { has: { ...tool.has }, header: tool.header }; t.wear(); } }
    if (tool && t.model.tools) { t.tool = { has: { ...tool.has }, ...(tool.claw && { claw: true }), kind: tool.heap?.[0] ?? null, n: tool.heap?.[1] ?? 0 }; t.wear(); }
    if (t.model.gate && open) { t.open = true; t.ajar = 1; } if (motorless || !t.has.engine) { t.setMotor(false); t.dress(); } if (hood) t.hatch.open = !!(t.hatch.ajar = 1); t.raiseHood(0); if (gap) { t.gap = true; t.dress(); } t.up = up; t.swing(0); this.scene.add(t.group); if (t.model.fork && HEADERS[bears?.[0]]) { t.bears = { kind: bears[0], has: { ...bears[1] }, way: bears[2] }; t.wear(); } if (t.model.fork && (t.load.length || t.bears)) { t.lift = t.goal = 0.13; t.fork.position.y = t.lift; t.bulk(); } this.heap(t); return t;
  }
  settle() { for (const t of this.list) { t.solid(t.begun); if (!t.driver) for (const v of [t, ...t.train]) v.lights(false); } setPlaced('trucks', this.list.filter(t => t.begun && !t.driver && !carried(t)).flatMap(t => t.circles())); }
  /** How much fuel is in its tank, in words. */
  tankText(t) { const [a, b] = t.tankOrder.map(i => `${Math.ceil(t.litresIn[i] ?? 0)} of ${TANKS[t.tankKind(i)].litres} L`); if (b) return `Left tank: ${a}, right tank: ${b}`; return `Fuel: ${Math.ceil(t.fuel)} of ${t.tankful} L`; }
  nameOf(t) { return t.model.name; }
  done(t) { return t.done; }
  left(t) { const { name, parts } = t.model; return t.done && t.misses ? `The ${name} has no ${t.without}` : t.done && t.tanksOff.length ? `The ${name} can take a fuel tank here` : t.done ? `The ${name} can take a hitch here` : `The ${name} needs ` + Object.keys(parts).map(k => [k, k === 'hitch' || k === 'engine' || k === 'tank' ? 0 : parts[k] - t.has[k]]).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${n > 1 ? namesOf(k) : nameOf(k)}`).join(', ') + (t.without ? `. ${t.without.replace(' and no ', t.lacks ? ', ' : ' and ').replace(/^./, c => c.toUpperCase())}${t.lacks ? ' and hitch' : ''} go on after that` : t.lacks ? '. A hitch is optional' : ''); }
  /** An engine and fuel tanks only when it is finished. */
  takes(t, kind) { if (kind === 'turbo') return t.done && !t.motorless && !t.turbo; const part = isTank(kind) ? 'tank' : isEngine(kind) ? 'engine' : kind; return (part === kind && part !== 'tank' && part !== 'engine' || t.done) && t.has[part] < t.model.parts[part]; }
  /** i: which hitch or tank. litres: the fuel in the tank. */
  add(t, kind, i, litres) { if (kind === 'hitch') t.mount(i); else if (isTank(kind)) t.fitTank(i ?? t.tanksOff[0], litres, kind); else if (isEngine(kind)) t.setMotor(true, kind); else if (kind === 'turbo') t.turbo = true; else t.has[kind]++; t.dress(); this.heap(t); this.settle(); }
  /** Takes hitch number i off. */
  unmount(t, i) { t.unmount(i); t.dress(); this.heap(t); this.settle(); }
  /** Takes fuel tank number i off: gives how much fuel is in it. */
  pullTank(t, i) { const litres = t.dropTank(i); t.dress(); this.heap(t); this.settle(); return litres; }
  /** Takes its engine out. */
  pullMotor(t) { const kind = t.motorKind; t.setMotor(false); t.dress(); this.heap(t); this.settle(); return kind; }
  /** Takes the turbo off its engine. */
  pullTurbo(t) { t.turbo = false; t.dress(); this.heap(t); this.settle(); }
  points(t) { return t.points(t.done); }
  /** Points of the cab, where the player gets in. */
  cab(t) { const { cab, door } = t.model; return cab.flatMap(z => [-door, 0, door].flatMap(x => [0.9, 1.6].map(y => ({ ...t.point(x, z), y: t.heightAt(z) + y })))); }
  reach(pos) { return this.list.filter(t => t.distance(pos) < REACH); }
  check(x, z, turn, things, kind = 'truck') {
    const spots = (kind === 'forklift' ? [-0.9, 0, 0.8, 1.6] : kind === 'tractor' ? [-1.5, -0.5, 0.5, 1.6] : kind === 'pickup' ? [-2.3, -1.3, -0.3, 0.8, 2] : kind === 'truck' || kind === 'logtruck' ? [-3.4, -2.4, -1.4, -0.4, 0.6, 1.6, 2.5] : [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]).flatMap(a => [-0.7, 0, 0.7].map(s => ({ x: x + Math.cos(turn) * s + Math.sin(turn) * a, z: z - Math.sin(turn) * s + Math.cos(turn) * a })));
    if (spots.some(p => Math.abs(groundAt(p.x, p.z) - groundAt(x, z)) > 0.1)) return 'The ground is not level here';
    return spots.some(p => obstaclesNear(x, z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.5) || things.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.55)) ? 'Something is in the way' : null;
  }
  lay(x, z, turn, kind) { this.list.push(this.make({ kind, x, z, turn })); this.settle(); }
  remove(t) { t.solid(false); this.scene.remove(t.group); t.blank(); this.list.splice(this.list.indexOf(t), 1); this.settle(); return t.made; }
  /** The closest one, with how far it is. any: also when it isn't finished. */
  nearest(pos, any = false) { let best = null; for (const t of this.list) if (any || t.done) { const far = Math.hypot(t.x - pos.x, t.z - pos.z); if (!best || far < best.far) best = { cart: t, far }; } return best; }
  /** The ones nobody drives roll to a stop. */
  update(dt, pos, far) {
    for (const t of this.list) {
      t.swing(dt); t.raiseHood(dt); t.raise(dt); t.readOut(dt); t.drain(dt); t.group.visible = !!t.driver || Math.hypot(t.x - pos.x, t.z - pos.z) < far;
      if (!t.driver && t.done && (t.speed || Math.abs(t.steer) > 0.01 || Math.abs(t.pitch) > 1e-3 || Math.abs(t.roll) > 1e-3)) t.update(dt, 0, 0, true);
    }
  }
  clearings() { return this.list.flatMap(t => t.begun ? [] : [-1.6, 0, 1.6].map(a => ({ ...t.point(0, a), wide: 1.6 }))); }
  save() { return this.list.map(({ kind, x, z, turn, has, packed, open, gap, onto, fuel, tool, grain, grist, works, spouts, hatch, motorless, turbo, tanksOff, fitted, litresIn, motorKind, bears, cans, pos, slope }) => ({ ...(!onto && pos.y > 0.5 && { perch: [Math.round(pos.y * 1000) / 1000, Math.round(slope * 1e4) / 1e4] }), ...(cans.some(n => n !== null && n !== undefined) && { cans: [...cans.entries()].filter(([, n]) => n !== null && n !== undefined) }), ...(bears && { bears: [bears.kind, bears.has, bears.way] }), kind, x, z, turn, has, fuel: Math.round(fuel * 10) / 10, ...(litresIn.length > 1 && { tanks: Array.from(litresIn, n => Math.round((n ?? 0) * 10) / 10) }), ...packed, open, ...(hatch.open && { hood: true }), ...(motorless && { motorless }), ...(turbo && { turbo }), ...(motorKind !== 'engine' && { motor: motorKind }), ...(tanksOff.length && { tanksOff: [...tanksOff] }), ...(fitted.some(k => k && k !== 'tank') && { fitted: Array.from(fitted, k => k ?? 'tank') }), ...(works && { works }), ...((spouts.grain.open || spouts.grist.open) && { pipes: [+spouts.grain.open, +spouts.grist.open] }), ...(tool && { tool: { has: { ...tool.has }, ...(tool.claw && { claw: true }), ...(tool.header && { header: tool.header }), ...(tool.n && { heap: [tool.kind, tool.n] }) } }), ...(grain.n && { grain: [grain.kind, grain.n] }), ...(grist.n && { grist: [grist.kind, grist.n] }), ...(gap && { gap }), ...(onto && { up: fleet.trailers().indexOf(onto) }) })); }
}
/** A finished one, to be put in the world as it is. */
export const WHOLE = { ...MODELS.truck.parts };
