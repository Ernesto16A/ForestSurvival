// Things placed by hand on top of something: the platform of a handcart or a crafting table. They stay as they were put: a load
// is a list of { kind, x, z, y, turn }, measured from the middle of the top. x: across it, z: along it, y: how high above it.
import * as THREE from 'three';
import { Heap, isBulk, massOf } from './bulk.js';
import { towering, baseOf, bears, borne, FULL_PILE, fullPile, footOf, handItem, highOf, isHeavy, isLong, isMass, isPart, isPiled, isRowed, isSnap, isTool, layDown, layersOf, onPallets, packed, packPoint, PLACES, pitchOf, placesOn, STACKS, stacked, struck } from './items.js';

export const ROOM = 24, SIZE = { log: 2.6, wheel: 4, engine: 8, beam: 0.625, panel: 2, tank: 4, hitch: 2, pallet: 4, crate: 6, barrel: 3 };       // what fits on a handcart: nine logs fill it, or 24 small things. A pallet of 32 beams takes as much as one of 20 planks
const sizeOf = kind => SIZE[baseOf(kind)] ?? 1, THICK = 0.32;      // THICK: a log
const FLAT = { stick: 0.07, stone: 0.15, axe: 0.08, hammer: 0.13, shovel: 0.07, pickaxe: 0.09, ironaxe: 0.08, ironhammer: 0.13, ironshovel: 0.07, ironpickaxe: 0.09, ironhoe: 0.15, steelaxe: 0.08, steelhammer: 0.13, steelshovel: 0.07, steelpickaxe: 0.09, steelhoe: 0.15, sword: 0.06, brush: 0.08, ironsword: 0.06, steelsword: 0.06, circuit: 0.06, turbo: 0.22, screen: 0.06, laptop: 0.045, smartphone: 0.03, myphone: 0.03, can: 0.36, bucket: 0.36, waterbucket: 0.36, bottle: 0.26, waterbottle: 0.26, canister: 0.36, hose: 0.12, backpack: 0.2, sapling: 0.13, berry: 0.2, ore: 0.17, copperore: 0.17, sand: 0.12, zincore: 0.17, coal: 0.14, wool: 0.17, meat: 0.09, cooked: 0.09, shears: 0.06, hoe: 0.15, wheat: 0.11, seeds: 0.16, corn: 0.1, carrot: 0.09, berries: 0.09, potato: 0.1, baked: 0.11, cornseed: 0.16, egg: 0.11, friedegg: 0.05, feather: 0.04, bone: 0.06, mushroom: 0.14, medicine: 0.18, bow: 0.06, arrow: 0.04, iron: 0.09, copper: 0.09, wire: 0.09, cable: 0.1, steel: 0.09, rubber: 0.1, plastic: 0.1, glass: 0.1, gunpowder: 0.18, plank: 0.05, pistol: 0.06, rifle: 0.06, pistolmag: 0.05, riflemag: 0.06 };           // how thick small things are when they lie on each other

/** What may lie on the boards of a flatbed: everything that is big enough. Small things go there in crates, logs on pallets. */
const NO_LOGS = 'Logs only go on a flatbed on pallets', bulky = kind => isPart(kind) || isLong(kind) || kind === 'backpack';

/** What carries things has x, z, turn, load, a group in the scene, and a body in it that the load is drawn in. */
export class Tops {
  /** top: { name, wide, long, mid, high, base, room, logs, planks, miss, turn }. wide, long: half its size. mid: how far ahead its middle is. high: above the ground,
   *  base: above the body. room: how much fits. logs, planks: how many lie side by side. miss: how far beside it a look still counts. turn: which way z runs. ends: where the middles of long things are along z, when more than one fits behind the other. only: the one kind it carries, layers: how many of that lie on each other, posts: how high the stakes beside them are. one: only one thing fits, closed: nothing is placed there by hand. bulk: how high its heap gets: it only carries one kind of ore, coal or stones, as one heap. flat: a flatbed: small things only go there in crates, and logs on pallets. */
  constructor(top) { this.top = top; }
  /** What the top of one is like. A kit whose things differ says so itself. */
  topOf(c) { return this.top; }
  along(c) { return c.turn + (this.topOf(c).turn ?? 0); }
  /** A point in the world. */
  place(c, side, along) { const a = this.along(c), sin = Math.sin(a), cos = Math.cos(a); return { x: c.x + cos * side + sin * along, z: c.z - sin * side + cos * along }; }
  /** Draws what lies on it. The one the crosshair is on is brighter. */
  /** How a thing on it lies in the world, as a matrix. */
  poseOf(c, it) {
    const top = this.topOf(c), e = new THREE.Euler(), low = layDown(it.kind, it.turn, e), m = new THREE.Matrix4().makeRotationFromEuler(e).setPosition(it.x, top.base + it.y + low, it.z + (c.cargo ? 0 : top.mid)), on = c.cargo ?? c.body;
    on.updateWorldMatrix(true, false); return m.premultiply(on.matrixWorld);
  }
  heap(c) {
    const { bulk, wide: side, long: half } = this.topOf(c) ?? {};
    if (bulk) { if (c.mound?.group.parent !== c.tub) { c.mound = new Heap(side * 2 + 0.16, half * 2 + 0.1, bulk); c.mound.group.position.set(0, 0.05, half + 0.08); c.tub.add(c.mound.group); } return c.mound.set(c.load[0]?.kind, c.load.length / this.topOf(c).room); }
    for (const k in c.pools) c.pools[k].visible = false; if (!c.load.length) return;
    c.pools ??= {}; const n = {}, m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(), e = new THREE.Euler(), color = new THREE.Color(), top = this.topOf(c);
    for (const it of c.load) {
      const { kind } = it, i = n[kind] = (n[kind] ?? 0) + 1, on = it === this.marked;
      if (!c.pools[kind]) { const o = handItem(kind), p = c.pools[kind] = new THREE.InstancedMesh(o.geometry, o.material, Math.ceil((top.most ?? top.room) / Math.min(1, sizeOf(kind)))); p.setColorAt(0, color); p.castShadow = p.receiveShadow = true; p.frustumCulled = false; (c.cargo ?? c.body).add(p); }
      const p = c.pools[kind], low = layDown(kind, it.turn, e);
      p.setMatrixAt(i - 1, m.compose(at.set(it.x, top.base + it.y + low, it.z + (c.cargo ? 0 : top.mid)), q.setFromEuler(e), size.setScalar(kind === 'backpack' && this.snaps ? 0.001 : on ? 1.08 : 1))); p.setColorAt(i - 1, color.setScalar(on ? 1.9 : 1));
      p.count = i; p.visible = p.instanceMatrix.needsUpdate = p.instanceColor.needsUpdate = true;
    }
  }
  /** An open backpack on it, as seen from the world. */
  packFrame(c, it) { const top = this.topOf(c); return { ...this.place(c, it.x, it.z + top.mid), y: c.group.position.y + top.high + it.y, turn: this.along(c) + it.turn }; }
  /** Marks the thing that the crosshair is on, or nothing. */
  mark(it) { if (it === this.marked) return; const was = this.marked; this.marked = it; for (const c of this.list) if (c.load.includes(was) || c.load.includes(it)) this.heap(c); }
  /** What a recipe still needs on top, as [kind, how many it takes]. */
  lacks(c, r) { return Object.entries(r.from).filter(([kind, n]) => c.load.filter(it => it.kind === kind).length < n); }
  /** How much room a thing takes. On what has wheels crates and barrels take so little that there is room for them side by side all over it, as high as they may stand. */
  size(kind, top) { return this.snaps && isPiled(kind) ? Math.min(sizeOf(kind), top.room / (this.berths(kind, top).length * STACKS[baseOf(kind)])) : sizeOf(kind); }
  /** How much of the room is taken. A pallet with planks, logs, beams, crates or barrels on it counts for those alone. */
  used(c, top = this.topOf(c)) { const on = c.load.filter(it => isRowed(it.kind) || isPiled(it.kind)), each = { crate: this.size('crate', top), barrel: this.size('barrel', top) }; return c.load.reduce((n, it) => n + (it.kind === 'pallet' && bears(it, on) ? 0 : each[baseOf(it.kind)] ?? sizeOf(it.kind)), 0); }
  fits(c, kind) { if (!this.topOf(c)) return false; const { bulk, flat, room, only, one } = this.topOf(c); if (only && baseOf(kind) !== only || one && c.load.length) return false; if (bulk) return isBulk(kind) && c.load.length < room && (!c.load.length || c.load[0].kind === kind); if (flat && !bulky(kind)) return false; const top = this.topOf(c); return this.used(c) + this.size(kind, top) <= top.room + 1e-6 && !(this.snaps && isSnap(kind) && this.slots(kind, c.load, top).every(s => s.full)) && !(this.rowed(kind) && this.rows(kind, c.load, top).every(s => s.problem)); }
  /** How high above the top a thing comes to lie, on top of others. */
  rest(kind, x, z, others) {
    let high = 0;
    for (const o of others) {
      if (isPart(o.kind) || isPart(kind) || o.kind === 'plank' || kind === 'plank') { const a = footOf(kind), b = footOf(o.kind); if (Math.abs(o.x - x) < a[0] + b[0] - 0.02 && Math.abs(o.z - z) < a[1] + b[1] - 0.02) high = Math.max(high, o.y + (isPart(o.kind) || isLong(o.kind) ? highOf(o.kind) : FLAT[o.kind] ?? 0.1)); continue; }
      const side = Math.abs(o.x - x), heavy = isHeavy(o.kind); if (Math.abs(o.z - z) > (heavy && isHeavy(kind) ? 1.9 : 1) && (heavy || isHeavy(kind))) continue;      // at the other end of a long platform
      if (heavy) { if (side < (isHeavy(kind) ? THICK - 0.005 : THICK / 2)) high = Math.max(high, isHeavy(kind) ? o.y + Math.sqrt(THICK * THICK - side * side) : o.y + 0.15 + Math.sqrt(THICK * THICK / 4 - side * side)); }
      else if (isHeavy(kind) ? side < THICK / 2 : Math.hypot(side, o.z - z) < 0.15) high = Math.max(high, o.y + (FLAT[o.kind] ?? FLAT[baseOf(o.kind)] ?? 0.1));
    }
    return high;
  }
  /** Whether pallets and crates snap into place on it, as they do on everything with wheels. */
  get snaps() { return false; }
  /** Whether a kind of thing lies in rows on it: logs and planks everywhere, beams on everything with wheels. */
  rowed(kind) { return isLong(kind) || this.snaps && isRowed(kind); }
  /** The places for pallets, crates or barrels on the empty floor: side by side in rows from the middle. */
  berths(kind, { wide, long }) {
    const crate = isPiled(kind), side = Math.floor(wide * 4 + 0.02), across = baseOf(kind) === 'barrel' ? Array.from({ length: side }, (_, i) => (i - (side - 1) / 2) * 0.5) : wide >= 0.98 ? [-0.5, 0.5] : [0], n = Math.max(1, Math.floor(long + 0.02)), deep = crate ? 0.5 : 2, rows = !crate ? n : long > 0.98 ? n * 4 : Math.max(1, Math.floor(long * 4 + 0.04)), out = [];      // four rows of crates are as long as one of pallets
    for (const x of across) for (let i = 0; i < rows; i++) out.push({ x, z: (i - (rows - 1) / 2) * deep });
    return out;
  }
  /** All places for a pallet or a crate: on the floor, and on the pallets and crates that are there. loose: it would tip over. full: no more crates go there. */
  slots(kind, others, top) {
    const crate = isPiled(kind), out = this.berths(kind, top);
    for (const o of others) if (baseOf(o.kind) === baseOf(kind)) out.push({ x: o.x, z: o.z }); else if (crate && baseOf(o.kind) === 'pallet') out.push(...placesOn(kind, o).map(({ x, z }) => ({ x, z })));
    const one = new Map(); for (const o of out) { const key = `${Math.round(o.x * 500)},${Math.round(o.z * 500)}`; if (!one.has(key)) one.set(key, o); }      // a pile is one place
    return [...one.values()].map(({ x, z }) => { const near = others.filter(o => Math.abs(o.x - x) < 1.2 && Math.abs(o.z - z) < 2.2), it = { kind, x, z, y: this.rest(kind, x, z, near), turn: 0 }; it.loose = it.y > 0.01 && borne(it, near) < 0.6; it.full = crate ? fullPile([it], near) : towering([it], near, () => 'wheels'); return it; });
  }
  /** The places for a log, plank or beam: in rows along the top, and on the pallets that are there. y: how high it would lie. problem: when no more fit there. near: the point that the ones on pallets are close to. */
  rows(kind, others, top, near = { x: 0, z: 0 }) {
    const beam = !isLong(kind), deep = Math.floor(top.long * 2 + 0.02), ends = beam ? Array.from({ length: deep }, (_, i) => i - (deep - 1) / 2) : top.ends ?? [0], bare = top.flat && isHeavy(kind), n = beam ? Math.floor(top.wide * 2 / pitchOf(kind) + 0.02) : (isHeavy(kind) ? top.logs : top.planks) ?? 1, pallets = this.snaps ? others.filter(o => o.kind === 'pallet') : [];
    const out = ends.flatMap(z => Array.from({ length: n }, (_, i) => ({ kind, x: (i - (n - 1) / 2) * pitchOf(kind), z, turn: 0 }))).filter(o => !pallets.length || !onPallets(o, others)).map(o => { const y = this.rest(kind, o.x, o.z, others); const own = others.filter(a => a.kind === kind && Math.abs(a.x - o.x) < pitchOf(kind) * 0.6 && Math.abs(a.z - o.z) < (beam ? 0.5 : 1)).length; return { ...o, y, ...(bare ? { problem: NO_LOGS } : (own >= (top.layers ?? layersOf(kind)) || !top.layers && y > 1.5) && { problem: `The ${top.name} is full here` }) }; });
    for (const p of pallets) { const { it, problem } = stacked(kind, p, others, near); out.push({ ...it, turn: 0, ...(problem && { problem }) }); } return out;
  }
  /** The place on top closest to a point of it. */
  settleAt(kind, x, z, turn, others, top = this.top) {
    const { wide, long, bulk } = top; if (bulk) return { kind, x: 0, z: 0, y: 0.05 + bulk * others.length / top.room, turn: 0 };      // onto the heap, where there are no rows
    if (this.snaps && isSnap(kind)) {
      const far = o => Math.hypot(o.x - x, o.z - z) + (o.loose ? 2 : 0) + (o.full ? 9 : 0), { loose, full, ...best } = this.slots(kind, others, top).reduce((a, b) => far(b) < far(a) - 1e-6 ? b : a); return full ? { ...best, problem: full } : best;
    }
    if (isPart(kind) && !this.rowed(kind)) {      // as close as it can lie flat to where the player looks
      const [w, l] = footOf(kind), a = Math.max(0, wide - w), b = Math.max(0, long - l); let best = null, least = Infinity;
      for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const px = Math.max(-a, Math.min(a, x + i * 0.08)), pz = Math.max(-b, Math.min(b, z + j * 0.08)), y = this.rest(kind, px, pz, others), full = isPiled(kind) && y > (STACKS[baseOf(kind)] - 0.5) * highOf(kind), cost = y + Math.hypot(px - x, pz - z) * 0.6 + (full ? 9 : 0); if (cost < least - 1e-6) { least = cost; best = { kind, x: px, z: pz, y, turn: 0, ...(full && { problem: FULL_PILE }) }; } }
      return best;
    }
    if (!this.rowed(kind)) { x = Math.max(-wide + 0.1, Math.min(wide - 0.1, x)); z = Math.max(-long + 0.1, Math.min(long - 0.1, z)); return { kind, x, z, y: this.rest(kind, x, z, others), turn }; }
    // In the row that is looked at, or in the closest one beside it when that one is full.
    const far = o => Math.hypot(o.x - x, Math.max(0, Math.abs(o.z - z) - (isLong(kind) ? 1 : 0.5)) * 4) + (o.problem ? 9 : 0); return this.rows(kind, others, top, { x, z }).reduce((a, b) => far(b) < far(a) - 1e-6 ? b : a);
  }
  /** Why a kind of thing doesn't go on. */
  refusal(c, kind) {
    const { bulk, flat, name, only } = this.topOf(c); if (only && baseOf(kind) !== only) return `The ${name} only carries ${only}s`; if (only === 'crate') return 'There is a crate already';
    if (flat && !bulky(kind)) return isTool(kind) ? 'Tools don\'t go on a flatbed. Hang them on a tool rack' : kind === 'canister' || kind === 'hose' ? `A ${kind} doesn't go on a flatbed. Hang it on a ${kind === 'hose' ? 'hose' : 'fuel'} rack` : isBulk(kind) ? `Loose ${massOf(kind)} can't go on a flatbed. Use crates, a tipper or a cart` : packed('crate', kind) ? 'Small things only go on a flatbed in crates' : 'This is too small to lie loose on a flatbed';
    if (flat && isHeavy(kind)) return c.load.some(o => o.kind === 'pallet') ? 'The pallets here are full' : NO_LOGS;
    return bulk && !isBulk(kind) ? `The ${name} is for loose things like ore, stones and crops` : bulk && c.load.length && c.load[0].kind !== kind ? `There ${isMass(c.load[0].kind) ? 'is' : 'are'} ${massOf(c.load[0].kind)} in the ${name}` : `No room on the ${name}`;
  }
  /** Finds a place by itself. */
  stow(c, kind) {
    const top = this.topOf(c); if (top.bulk) return { kind, x: 0, z: 0, y: 0.05 + top.bulk * c.load.length / top.room, turn: 0 };
    if (this.rowed(kind)) { const { problem, ...best } = this.rows(kind, c.load, top).reduce((a, b) => b.y + (b.problem ? 9 : 0) < a.y + (a.problem ? 9 : 0) - 0.01 ? b : a); return best; }
    if (this.snaps && isSnap(kind)) { const cost = o => o.y + (o.loose ? 5 : 0) + (o.full ? 9 : 0), { loose, full, ...best } = this.slots(kind, c.load, top).reduce((a, b) => cost(b) < cost(a) - 0.01 ? b : a); return best; }
    let best = null; for (const z of [0, -0.6, 0.6]) for (const x of [0, -0.6, 0.6]) { const it = this.settleAt(kind, x * top.wide, z * top.long, x + z, c.load, top); if (!best || it.y < best.y - 0.01) best = it; }
    return best;
  }
  /** Where the held thing would lie on top of one that the player looks at: { on: these, holder, it, at, problem }, or null when they look elsewhere. at: the same place in the world. turn: which way it points in the world. */
  spot(kind, camera, pos, turn) {
    const eye = camera.position, look = camera.getWorldDirection(new THREE.Vector3()), flat = Math.hypot(look.x, look.z); if (flat < 1e-3 && look.y > 0) return null;
    for (const c of this.reach(pos)) {
      if (!this.done(c) || !this.topOf(c) || this.topOf(c).closed) continue;
      const { wide, long, mid, high: top, miss: most } = this.topOf(c), a = this.along(c), sin = Math.sin(a), cos = Math.cos(a), own = (x, z) => ({ x: (x - c.x) * cos - (z - c.z) * sin, z: (x - c.x) * sin + (z - c.z) * cos - mid }), ground = c.group.position.y + top;
      const local = turn + (kind === 'stone' ? -a : a); let p = null;
      if (this.topOf(c).bulk) for (let far = 0.3; far < 11 && !p; far += 0.08) { if (Math.hypot(eye.x + look.x * far - pos.x, eye.z + look.z * far - pos.z) > 3.2) continue; const at = own(eye.x + look.x * far, eye.z + look.z * far), y = eye.y + look.y * far - ground; if (Math.abs(at.x) < wide + 0.14 && Math.abs(at.z) < long + 0.12 && y > -0.15 && y < 1.15) p = this.stow(c, kind); }      // over its side, onto the heap
      // A crate or a barrel goes onto the one that is looked at, also when that is as high as the eyes.
      if (this.snaps && isPiled(kind)) { const on = this.facing(c, camera); if (on && baseOf(on.kind) === baseOf(kind)) { const w = this.place(c, on.x, on.z + mid); if (Math.hypot(w.x - pos.x, w.z - pos.z) < 2.9) p = this.settleAt(kind, on.x, on.z, 0, c.load, this.topOf(c)); } }
      // Down along the look, until it meets what lies there. A look that only just misses the boards counts too.
      for (let high = this.topOf(c).layers ? 2.1 : 1.3; look.y < -0.02 && !p && high > -0.05; high -= 0.07) {
        const t = (ground + Math.max(0, high) - eye.y) / look.y; if (t <= 0) continue;
        const at = own(eye.x + look.x * t, eye.z + look.z * t), miss = Math.hypot(Math.max(0, Math.abs(at.x) - wide), Math.max(0, Math.abs(at.z) - long)); if (miss > (high <= 0 ? most : 0.03)) continue;
        const it = this.settleAt(kind, at.x, at.z, local, c.load, this.topOf(c)); if (high > 0 && this.snaps && isSnap(kind) && (Math.abs(at.x - it.x) > footOf(kind)[0] + 0.01 || Math.abs(at.z - it.z) > footOf(kind)[1] + 0.01)) continue;      // beside that pile
        if (high <= 0 || Math.max(it.y, this.rowed(kind) ? this.rest(kind, at.x, it.z, c.load) : 0) > high - 0.04) p = it;      // a full row counts as hit too, and the plank goes to the next one
      }
      // A look at its side, or at the wheels, counts as well: the thing goes on top, on that side.
      for (let y = ground - 0.05; look.y < -0.02 && !p && y > c.group.position.y; y -= 0.07) {
        const t = (y - eye.y) / look.y; if (t <= 0) continue;
        const at = own(eye.x + look.x * t, eye.z + look.z * t); if (Math.abs(at.x) < wide + 0.12 && Math.abs(at.z) < long + 0.12) p = this.settleAt(kind, at.x, at.z, local, c.load, this.topOf(c));
      }
      if (!p) continue;
      const w = this.place(c, p.x, p.z + mid), worldTurn = isLong(kind) ? -a : isPart(kind) ? a : turn;
      return { on: this, holder: c, it: p, at: { kind, x: w.x, z: w.z, y: ground + p.y, turn: worldTurn }, problem: isPart(kind) && footOf(kind)[1] > long + 0.25 ? `Too long for the ${this.topOf(c).name}` : p.problem ? p.problem : this.fits(c, kind) ? null : this.refusal(c, kind) };
    }
    return null;
  }
  /** Turns a thing on top into another kind of the same size: a crate that is filled or emptied. */
  turnInto(c, it, kind) { it.kind = kind; this.heap(c); }
  put(c, it) { delete it.problem; c.load.push(it); this.heap(c); }
  /** How high the load is at a place on top, for the feet of the player. Small things don't count. */
  hill(c, side, along) {
    let high = 0;
    for (const it of c.load) if (isLong(it.kind) || isPart(it.kind)) { const [w, l] = footOf(it.kind); if (Math.abs(side - it.x) < w + 0.1 && Math.abs(along - it.z) < l + 0.1) high = Math.max(high, it.y + highOf(it.kind)); }
    return high;
  }
  /** Takes a thing off. What lay on it comes down. */
  off(c, it) {
    c.load.splice(c.load.indexOf(it), 1); if (!this.topOf(c).bulk) this.sink(c.load);
    this.heap(c); return it.kind;
  }
  /** Everything in a load that has nothing under it comes down. */
  sink(load) { const done = []; for (const o of [...load].sort((a, b) => a.y - b.y)) { o.y = Math.min(o.y, this.rest(o.kind, o.x, o.z, done)); done.push(o); } return load; }
  /** The pallet or crate on top that the middle of the view is on, or null. planks: those count too. */
  facing(c, camera, planks = false) { const { mid, high } = this.topOf(c); return struck(camera, c.load.filter(it => isSnap(it.kind) || planks && isRowed(it.kind)).map(it => ({ kind: it.kind, ...this.place(c, it.x, it.z + mid), y: c.group.position.y + high + it.y, turn: isLong(it.kind) ? -this.along(c) : this.along(c), own: it })))?.it.own ?? null; }
  /** Points of a thing on top to aim at. */
  pointsOf(c, it) { if (it.kind === 'backpack' && this.snaps) return PLACES.map((_, p) => packPoint(this.packFrame(c, it), p)); if (this.topOf(c).bulk) return []; if (isPiled(it.kind) && highOf(it.kind) > 0.6) return [0.15, 0.4, 0.65].map(y => ({ ...this.place(c, it.x, it.z + this.topOf(c).mid), y: c.group.position.y + this.topOf(c).high + it.y + y })); return (isPart(it.kind) ? (footOf(it.kind)[1] > 0.6 ? [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9] : [-0.6, 0, 0.6]).map(d => d * footOf(it.kind)[1]) : isLong(it.kind) ? [-0.85, -0.42, 0, 0.42, 0.85] : isBulk(it.kind) || it.kind === 'wool' || it.kind === 'seeds' || it.kind === 'cornseed' || it.kind === 'potato' || it.kind === 'baked' || it.kind === 'egg' || it.kind === 'feather' || it.kind === 'bone' || it.kind === 'mushroom' || it.kind === 'medicine' || it.kind === 'friedegg' ? [0] : [-0.25, 0, 0.25]).map(d => ({ ...this.place(c, it.x - Math.sin(it.turn) * d, it.z + Math.cos(it.turn) * d + this.topOf(c).mid), y: c.group.position.y + this.topOf(c).high + it.y + (isPart(it.kind) ? highOf(it.kind) * 0.6 : isHeavy(it.kind) ? 0.24 : 0.05) })); }
}
