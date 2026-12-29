// Furnaces: a square oven of stones, two metres wide. Ore from a mine lies on top of it, raw meat too. While coal or wood burns inside,
// a timer runs, and when that is over everything on top is done at once: ore has become metal, meat is cooked. It takes coal that lies
// beside it by itself, also out of crates. It goes by the clock of the game, so it also works while the player sleeps. See tops.js for what lies on it.
import * as THREE from 'three';
import { TALL, groundAt, lumpy, obstaclesNear, setPlaced } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { fuse } from './fuse.js';
import { inCrate, isMass, nameOf, namesOf, unpacked } from './items.js';
import { founded, layBases, noBase } from './silos.js';
import { Tops } from './tops.js';

export const FURNACE = { stone: 12 };
/** For how many game minutes one bar's worth of fuel is counted, how many pieces each kind of fuel is enough for, how many pieces lie on top, and for how many there is room in the fire. */
export const MELT = 30, FUEL = { stick: 1, plank: 2, log: 4, coal: 8 }, MOST = 24, ROOM = 24;
/** How many game minutes it takes: for the first piece, and for each one more. */
const FIRST = 30, MORE = 10;
/** What becomes of each kind of ore, and of meat. */
export const MELTS = { ore: 'iron', copperore: 'copper', meat: 'cooked', zincore: 'zinc', sand: 'glass', egg: 'friedegg', potato: 'baked' };
const HALF = 0.9, HIGH = 0.84, PUFFS = 6, NEAR = 1.9;      // HALF: half its width, HIGH: of its top, NEAR: how far from its middle coal may lie
const TOP = { name: 'furnace', wide: 0.84, long: 0.84, mid: 0, high: HIGH + 0.02, base: HIGH + 0.02, room: MOST, miss: 0.1 };
/** The places on top, the closest to the front first. The chimney is at the back. */
const PLACES = [0, 1, 2, 3].flatMap(j => [2, 3, 1, 4, 0, 5].map(i => ({ x: (i - 2.5) * 0.28, z: 0.67 - j * 0.31 })));
const own = (f, p) => { const dx = p.x - f.x, dz = p.z - f.z, c = Math.cos(f.turn), s = Math.sin(f.turn); return { x: dx * c - dz * s, z: dx * s + dz * c }; }, point = (f, x, z) => ({ x: f.x + Math.cos(f.turn) * x + Math.sin(f.turn) * z, z: f.z - Math.sin(f.turn) * x + Math.cos(f.turn) * z });
/** How far a place is from the edge of one. */
const apart = (f, p) => { const { x, z } = own(f, p); return Math.hypot(Math.max(0, Math.abs(x) - HALF), Math.max(0, Math.abs(z) - HALF)); };
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), STONES = ['#a39e93', '#b3aea2', '#948f85', '#aaa498'].map(paint), SLABS = ['#8b867c', '#96918a'].map(paint), DARK = new THREE.MeshBasicMaterial({ color: '#17120d' }), EMBER = new THREE.MeshBasicMaterial({ color: '#c8481a', toneMapped: false }), PLATE = paint('#4a4642'), HOT = paint('#74402c');
/** A block of a round wall, from one angle to another. 0 is the front, which is along +z before turning. */
export function block(from, to, r, thick, low, high) {
  const s = new THREE.Shape(), n = 3, at = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
  for (let i = 0; i <= n; i++) { const p = at(from + (to - from) * i / n, r); i ? s.lineTo(...p) : s.moveTo(...p); }
  for (let i = n; i >= 0; i--) s.lineTo(...at(from + (to - from) * i / n, r - thick));
  const g = new THREE.ExtrudeGeometry(s, { depth: high - 0.02, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, low, 0); return g;
}
/** Four stones and four more on them, with the mouth in front between them, three slabs over those, and the chimney. [middle, size, material] */
const blocks = [0, 1].flatMap(up => [[-0.625, 0.45, 0.55, 0.9], [0.625, 0.45, 0.55, 0.9], [-0.45, -0.45, 0.9, 0.9], [0.45, -0.45, 0.9, 0.9]].map(([x, z, w, l], i) => [x, 0.01 + up * 0.37 + 0.18, z, w - 0.02, 0.36, l - 0.02, STONES[(i * 3 + up * 2 + (i >> 1)) % 4]]))
  .concat([-1, 0, 1].map(k => [k * 0.6, HIGH - 0.045, 0, 0.585, 0.09, 1.8, SLABS[k & 1]]), [[0, HIGH + 0.33, -0.7, 0.42, 0.7, 0.34, STONES[1]]])
  .map(([x, y, z, w, h, l, mat], i) => { const g = lumpy(new THREE.BoxGeometry(w, h, l, 3, 2, 3), i > 7 && i < 11 ? 0.008 : 0.025, 3 + i); g.translate(x, y, z); return [g, mat]; });
const floor = new THREE.BoxGeometry(0.7, 0.04, 0.86).translate(0, 0.03, 0.44), inner = new THREE.BoxGeometry(0.72, 0.72, 0.02).translate(0, 0.38, 0.03), plate = new THREE.BoxGeometry(1.7, 0.012, 1.3).translate(0, HIGH + 0.006, 0.2);
const flame = new THREE.ConeGeometry(0.13, 1, 6); flame.translate(0, 0.5, 0);
const flameMats = ['#ff6a1a', '#ff9a26', '#ffd76a'].map(color => new THREE.MeshBasicMaterial({ color, toneMapped: false })), puff = new THREE.IcosahedronGeometry(0.17, 0), smoke = new THREE.MeshLambertMaterial({ color: '#8d8a86', transparent: true, opacity: 0.4, depthWrite: false, flatShading: true });
const FLAMES = [[-0.2, 0.05, 0.42, 0], [0.18, 0.02, 0.46, 0], [0, 0.16, 0.4, 1], [-0.06, -0.08, 0.55, 1], [0.05, 0.12, 0.28, 2]];

/** The blocks that are there are solid, the ones still needed are ghosts. */
function arrange(group, stone, ghost) {
  group.clear();
  blocks.forEach(([geo, mat], i) => { const m = new THREE.Mesh(geo, stone > i ? mat : ghost); m.castShadow = m.receiveShadow = stone > i; group.add(m); }); fuse(group);
}
export function ghostFurnace() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, 0, yes ? GHOST : BLOCKED); } } };
}
const isRaw = it => it.kind in MELTS, some = (n, kind) => `${n} ${n === 1 || isMass(kind) ? nameOf(kind) : namesOf(kind)}`;
/** What lies in a list, in words. */
const listed = load => { const n = new Map(); for (const { kind } of load) n.set(kind, (n.get(kind) ?? 0) + 1); return [...n].map(([k, n]) => some(n, k)).join(', ').replace(/, ([^,]*)$/, ' and $1'); };
const span = minutes => { const m = Math.max(1, Math.ceil(minutes - 1e-6)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };

export class Furnaces extends Tops {
  constructor(scene, saved, calm, houses) { super(TOP); this.houses = houses; this.scene = scene; this.calm = calm; this.list = []; this.reset(saved); }
  reset(saved) { for (const f of this.list) this.scene.remove(f.group); this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  /** load: what lies on top. done: for how many minutes that has been in the fire, paid: how many pieces' worth of fuel went into it. fuel: what is in the fire, MELT for each piece. coal: how much of that is coal, which burns after the wood.
   *  ore, copper, zinc, meat, and done for a single bar: from older games, where the ore was inside.
   *  base: it stands on a foundation, which has to be finished first; those of older games may have none. set: a number that it shares with the foundation it was placed with. */
  make({ x, z, turn = 0, stone = 0, load, ore = 0, copper = 0, zinc = 0, meat = 0, fuel = 0, coal = 0, done = 0, paid = done / MELT, base, set }) {
    const f = { x, z, turn, stone, load: (load ?? []).map(it => ({ ...it })), fuel, coal, done, paid, base, set, old: !load, at: null, size: 0, wait: 0, lit: false, group: new THREE.Group(), body: new THREE.Group(), walls: new THREE.Group(), inside: new THREE.Group() };
    if (!load) for (const [kind, n] of [['ore', ore - copper - zinc - meat], ['copperore', copper], ['zincore', zinc], ['meat', meat]]) for (let i = 0; i < n && f.load.length < MOST; i++) f.load.push(this.stow(f, kind));
    const flames = f.flames = new THREE.Group(), puffs = f.puffs = new THREE.Group(); f.bed = new THREE.Mesh(floor, DARK); f.plate = new THREE.Mesh(plate, PLATE); f.plate.receiveShadow = true; f.inside.add(f.bed, new THREE.Mesh(inner, DARK), f.plate, flames);
    for (const [fx, fz, , c] of FLAMES) { const m = new THREE.Mesh(flame, flameMats[c]); m.position.set(fx, 0.05, fz + 0.42); flames.add(m); }
    for (let i = 0; i < PUFFS; i++) puffs.add(new THREE.Mesh(puff, smoke)); flames.visible = puffs.visible = false; puffs.position.set(0, HIGH + 0.72, -0.7);
    f.group.add(f.walls, f.inside, f.body, puffs); f.group.position.set(x, groundAt(x, z), z); f.group.rotation.y = turn; this.dress(f); this.heap(f); this.scene.add(f.group);
    return f;
  }
  save() { return this.list.map(({ x, z, turn, stone, load, fuel, coal, done, paid, base, set }) => ({ x, z, turn, stone, load, fuel, coal, done, paid, base, set })); }
  dress(f) { arrange(f.walls, f.stone, GHOST); f.inside.visible = this.done(f); }
  settle() { setPlaced('furnaces', this.list.filter(f => f.stone).flatMap(f => [-0.6, 0, 0.6].flatMap(a => [-0.6, 0, 0.6].map(b => ({ ...point(f, a, b), r: 0.31, top: !a && b < 0 ? TALL : HIGH + 0.02 }))))); }
  done(f) { return f.stone >= FURNACE.stone; }
  founded(f) { return !f.base || founded(this.houses, [[f.x, f.z]]); }
  /** What on it still has to be melted or cooked, and what is ready. */
  raw(f) { return f.load.filter(isRaw); }
  ready(f) { return f.load.filter(it => !isRaw(it)); }
  /** How many game minutes that many pieces take. */
  time(n) { return n ? FIRST + (n - 1) * MORE : 0; }
  burns(f) { return this.done(f) && f.lit; }
  /** The fuel that is in it, in pieces that it is enough for. */
  bars(f) { return Math.ceil(f.fuel / MELT - 1e-6); }
  takes(f, kind) {
    if (!this.done(f)) return kind === 'stone' && this.founded(f);
    return kind in MELTS ? f.load.length < MOST : kind in FUEL && this.bars(f) + FUEL[kind] <= ROOM;
  }
  add(f, kind) { if (kind === 'stone') { f.stone++; this.dress(f); this.settle(); } else if (kind in MELTS) this.put(f, this.stow(f, kind)); else this.burn(f, kind); }
  burn(f, kind) { f.fuel += FUEL[kind] * MELT; if (kind === 'coal') f.coal += FUEL.coal * MELT; f.wait = 0; }
  // ---------- what lies on it ----------
  fits(f, kind) { return this.takes(f, kind); }
  refusal(f, kind) { return kind in MELTS ? 'The furnace is full' : kind in FUEL ? 'There is enough in the fire' : 'Only ore, sand, raw meat, eggs and potatoes go on the furnace'; }
  settleAt(kind, x, z, turn, others) {
    const free = PLACES.filter(p => !others.some(o => Math.abs(o.x - p.x) < 0.1 && Math.abs(o.z - p.z) < 0.1)), far = p => Math.hypot(p.x - x, p.z - z), at = kind in MELTS && free.length ? free.reduce((a, b) => far(b) < far(a) - 1e-6 ? b : a) : { x: 0, z: 0.2 };
    return { kind, ...at, y: 0, turn: kind === 'meat' ? Math.PI / 2 : 0 };
  }
  stow(f, kind) { const at = PLACES.find(p => !f.load.some(o => Math.abs(o.x - p.x) < 0.1 && Math.abs(o.z - p.z) < 0.1)) ?? PLACES[0]; return { kind, ...at, y: 0, turn: kind === 'meat' ? Math.PI / 2 : 0 }; }
  /** Fuel that is put down on it goes into the fire. */
  put(f, it) { if (it.kind in FUEL) this.burn(f, it.kind); else { f.wait = 0; super.put(f, it); } }
  /** The first thing on it that is ready, or that kind of thing. */
  finished(f, kind) { return f.load.find(it => !isRaw(it) && (!kind || it.kind === kind)) ?? null; }
  // ---------- the fire ----------
  /** Coal beside it, loose or in a crate, or null. items, halls: set from outside. */
  coalBy(f) { return this.items?.loose.find(it => { if (Math.abs(it.x - f.x) > 2.7 || Math.abs(it.z - f.z) > 2.7 || it.y > 3) return false; const c = inCrate(it.kind); if (it.kind !== 'coal' && !(c?.kind === 'coal' && c.n)) return false; const p = own(f, it); return Math.abs(p.x) < NEAR && Math.abs(p.z) < NEAR && !this.halls?.feeds(it); }) ?? null; }
  /** Takes one piece of coal from beside it into the fire. */
  stoke(f) {
    const it = this.coalBy(f); if (!it) return false;
    if (it.kind === 'coal') this.items.forget(it); else { it.kind = unpacked(it.kind); this.items.stale = true; } this.burn(f, 'coal'); return true;
  }
  left(f) {
    if (!this.founded(f)) return 'Furnace: finish the foundation under it first';
    if (!this.done(f)) return `Furnace: ${f.stone} of ${FURNACE.stone} stones`;
    const raw = this.raw(f), ready = this.ready(f), also = ready.length ? `. ${listed(ready)} ready` : ''; if (!raw.length) return ready.length ? `${listed(ready)} ready` : 'Furnace: put ore, sand or raw meat on top, and coal beside it';
    if (!f.lit) return `${listed(raw)}. Needs coal beside it, or wood in the fire${also}`;
    return `${listed(raw)}, ready in ${span(this.time(raw.length) - f.done)}${raw.length - f.paid > f.fuel / MELT + 0.01 && !this.coalBy(f) ? '. There is not enough coal for all of it' : ''}${also}`;
  }
  remove(f) {
    this.scene.remove(f.group); this.list.splice(this.list.indexOf(f), 1); this.settle(); const n = {}; for (const { kind } of f.load) n[kind] = (n[kind] ?? 0) + 1;
    return { stone: f.stone, ...n, stick: Math.floor((f.fuel - f.coal) / MELT + 0.01), coal: Math.floor(f.coal / MELT / FUEL.coal + 0.001) };
  }
  /** under: { set, mat } to put it on a foundation, which is laid when there is none. mat: 'stone', or null for wood. */
  lay(x, z, turn, under) { const n = under ? layBases(this.houses, [[x, z]], under.set, under.mat) : 0; this.list.push(this.make({ x, z, turn, load: [], base: !!under || undefined, set: n ? under.set : undefined })); this.settle(); }
  /** Whether there is no foundation yet where one would stand. */
  bare(x, z) { return !this.houses.has('base', x, z, 0); }
  check(x, z, turn, things) {
    const at = { x, z, turn }; return noBase(this.houses, [[x, z]], things, null) ?? (obstaclesNear(x, z).some(o => !(o.house && o.top < 0.5) && apart(at, o) < o.r - (o.house ? 0.1 : 0.02)) || things.some(o => apart(at, o) < 0.1) ? 'Something is in the way' : null);
  }
  /** In older games it was round and smaller. What lies where its corners are now goes to its side. */
  widen(items) {
    for (const f of this.list) if (f.old) { f.old = false; for (const it of items.loose) if ((it.y ?? 0) < 1.2 && Math.max(...Object.values(own(f, it)).map(Math.abs)) < HALF + 0.08) { const p = own(f, it), side = Math.abs(p.x) > Math.abs(p.z); Object.assign(it, side ? point(f, 1.25 * (Math.sign(p.x) || 1), p.z) : point(f, p.x, 1.25 * (Math.sign(p.z) || 1))); items.stale = true; } }
  }
  points(f) { return [-0.6, 0, 0.6].flatMap(a => [-0.6, 0, 0.6].flatMap(b => [0.35, 0.84].map(y => ({ ...point(f, a, b), y: f.group.position.y + y })))); }
  reach(pos) { return this.list.filter(f => apart(f, pos) < 1.35); }
  clearings() { return this.list.map(f => ({ x: f.x, z: f.z, wide: 2.2 })); }
  /** Lets them work until now, in game minutes. */
  update(now, dt, time, pos, far) {
    const pace = this.calm ? 0.35 : 1;
    for (const f of this.list) {
      let passed = f.at === null || now < f.at ? 0 : now - f.at; f.at = now; const raw = this.done(f) ? this.raw(f) : [], n = raw.length, whole = this.time(n); f.wait -= dt;
      if (!n) { f.done = f.paid = 0; f.lit = false; } else {
        while (f.done < whole - 1e-6) {
          if (f.fuel <= 1e-6) { f.fuel = f.coal = 0; if (!(passed > 5 || f.wait <= 0) || !this.stoke(f)) { if (f.wait <= 0) f.wait = 0.5; break; } }      // it looks for coal twice a second
          if (passed <= 1e-6) break; const rate = Math.max(0, n - f.paid) * MELT / (whole - f.done), t = Math.min(passed, whole - f.done, rate > 0 ? f.fuel / rate : Infinity);
          passed -= t; f.done += t; f.fuel = Math.max(0, f.fuel - t * rate); f.paid += t * rate / MELT; f.coal = Math.min(f.coal, f.fuel);
        }
        f.lit = f.fuel > 1e-6;
        if (f.done >= whole - 1e-6) { for (const it of raw) it.kind = MELTS[it.kind]; f.done = f.paid = 0; f.lit = false; this.heap(f); }
      }
      f.size += ((f.lit ? 1 : 0) - f.size) * (1 - Math.exp(-2.5 * dt)); const warm = f.size > 0.3; f.bed.material = warm ? EMBER : DARK; f.plate.material = warm ? HOT : PLATE;
      f.group.visible = Math.hypot(f.x - pos.x, f.z - pos.z) < far; f.flames.visible = f.puffs.visible = f.size > 0.03; if (!f.group.visible || !f.flames.visible) continue;
      f.flames.children.forEach((m, i) => { const t = time * pace, wave = Math.sin(t * (7 + i) + i * 2) * 0.16 + Math.sin(t * 13.7 + i * 5) * 0.09; m.scale.set(f.size, FLAMES[i][2] * f.size * (1 + wave), f.size); m.rotation.y = t * 0.7 + i; });
      f.puffs.children.forEach((m, i) => { const u = (time * pace * 0.16 + i / PUFFS) % 1; m.position.set(Math.sin(i * 5 + u * 2) * 0.1 + u * 0.35, u * 1.9, Math.cos(i * 3 + u * 2) * 0.1); m.scale.setScalar(f.size * (0.35 + u * 1.1) * Math.min(1, (1 - u) * 4)); m.rotation.y = u * 2 + i; });
    }
  }
}
