// Bunkers: a yard on the ground with stone walls on three sides. A tipper backs up to the open side and tips its load into it,
// and the workers take it from there. Anywhere else the load becomes a pile on the ground, which is one of these without walls.
import * as THREE from 'three';
import { groundAt, join, obstaclesNear, setPlaced, setStrips } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { Heap, HEAPS, isBulk, massOf } from './bulk.js';
import { handItem } from './items.js';

/** What a bunker is made of, how much fits in it, and how many pieces a second slide in. */
export const BUNKER = { stone: 24 }, HOLDS = 1500; const SOLID = HOLDS / 5, RATE = 75, HIGH = 1.25;
export const GATHER = 20; const AROUND = 1.3;      // GATHER: from how many loose pieces of one kind on the ground become a heap, when they all lie within AROUND of its middle
const PILE = { r: 2.4, high: 1.6, behind: 2 }, LANDS = 0.9;      // a full pile: how far it reaches, how high it is, and how far behind the tub its middle lies
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), LIGHT = paint('#b9b2a0'), SHADE = paint('#a39c8a'), FLOOR = paint('#8f897b');
const box = (w, h, l, x, y, z) => { const g = new THREE.BoxGeometry(w, h, l); g.translate(x, y, z); return g; };
/** Twenty-four blocks in two rows: along the back and along both sides. */
const BLOCKS = [0, 1].flatMap(row => { const y = 0.35 + row * 0.6; return [...[-1.5, -0.5, 0.5, 1.5].map(x => box(0.97, 0.58, 0.3, x, y, -1.85)), ...[-1, 1].flatMap(s => [-1.23, -0.33, 0.57, 1.47].map(z => box(0.3, 0.58, 0.88, s * 1.85, y, z)))]; });
const SLAB = join([box(3.5, 0.06, 3.7, 0, 0.03, 0.1)]);

function arrange(group, stone, ghost) {
  group.clear(); BLOCKS.forEach((g, i) => { const real = stone > i, m = new THREE.Mesh(g, real ? (i + (i >= 12)) % 2 ? LIGHT : SHADE : ghost); m.castShadow = m.receiveShadow = real; group.add(m); });
  if (stone >= BUNKER.stone) { const m = new THREE.Mesh(SLAB, FLOOR); m.receiveShadow = true; group.add(m); }
}
export function ghostBunker() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, 0, yes ? GHOST : BLOCKED); } } };
}
const point = (o, x, z) => ({ x: o.x + Math.cos(o.turn) * x + Math.sin(o.turn) * z, z: o.z - Math.sin(o.turn) * x + Math.cos(o.turn) * z });
const own = (o, p) => { const dx = p.x - o.x, dz = p.z - o.z, c = Math.cos(o.turn), s = Math.sin(o.turn); return { x: dx * c - dz * s, z: dx * s + dz * c }; };
const WALL = [...[-1.6, -0.8, 0, 0.8, 1.6].map(x => [x, -1.85]), ...[-1, 1].flatMap(s => [-1.2, -0.4, 0.4, 1.2, 1.75].map(z => [s * 1.85, z]))];

export class Bunkers {
  constructor(scene, saved) { this.scene = scene; this.list = []; this.reset(saved); }
  reset(saved) { for (const b of this.list) this.scene.remove(b.group); this.list = (saved ?? []).map(b => this.make(b)); this.settle(); }
  /** kind: what is in it, or was put in last. n: how much. */
  make({ x, z, turn = 0, stone = 0, kind = null, n = 0, pile = false }) {
    const b = { x, z, turn, stone, kind, n, pile, from: null, due: 0, group: new THREE.Group() }; b.group.position.set(x, groundAt(x, z), z); b.group.rotation.y = turn; this.dress(b); this.scene.add(b.group); return b;
  }
  save() { return this.list.filter(b => !b.pile || b.n).map(({ x, z, turn, stone, kind, n, pile }) => ({ x, z, turn, stone, kind, n, ...(pile && { pile }) })); }
  dress(b) {
    if (b.pile) { b.group.clear(); b.fall = null; b.heap = new Heap(PILE.r * 2, PILE.r * 2, PILE.high, false, true); b.group.add(b.heap.group); return this.show(b); }
    arrange(b.group, b.stone, GHOST); b.heap = b.fall = null; if (this.done(b)) { b.heap = new Heap(3.4, 3.6, HIGH, true); b.heap.group.position.set(0, 0.06, 0.05); b.group.add(b.heap.group); this.show(b); } }
  show(b) { b.heap?.set(b.kind, b.n / HOLDS, b.pile ? b.n : 0); }
  settle() {
    setPlaced('bunkers', this.list.flatMap(b => b.pile ? b.n > 20 ? [{ x: b.x, z: b.z, r: this.wide(b) * 0.65, heap: true, top: b.group.position.y + Math.cbrt(b.n / HOLDS) * PILE.high * 0.7 }] : [] : [...WALL.filter((_, i) => b.stone > i).map(([x, z]) => ({ ...point(b, x, z), r: 0.2, top: b.stone > 12 ? 1.25 : 0.65 })), ...(b.n > SOLID ? [{ ...point(b, 0, -0.75), r: 1, heap: true, top: 0.25 + b.n / HOLDS * 0.8 }] : [])]));
    // No grass in them. While a pile grows, it goes by how big it will be.
    const strips = this.list.filter(b => b.stone || b.pile).map(b => { const w = b.pile ? this.wide({ n: Math.min(HOLDS, b.n + (b.from?.[1].load.length ?? 0)) }) * 0.75 : 2; return { x: b.x, z: b.z, hw: w, hl: w }; }), key = strips.map(s => `${s.x},${s.z},${s.hw.toFixed(1)}`).join(); if (key !== this.bare) { this.bare = key; setStrips('bunkers', strips); }
  }
  /** How far a pile reaches from its middle. */
  wide(b) { return PILE.r * Math.cbrt(b.n / HOLDS); }
  done(b) { return b.pile || b.stone >= BUNKER.stone; }
  takes(b, kind) { return !b.pile && kind === 'stone' && b.stone < BUNKER.stone; }
  add(b) { b.stone++; this.dress(b); this.settle(); }
  left(b) { return `Bunker: ${b.stone} of ${BUNKER.stone} stones`; }
  remove(b) { this.scene.remove(b.group); this.list.splice(this.list.indexOf(b), 1); this.settle(); return { stone: b.stone }; }
  lay(x, z, turn) { this.list.push(this.make({ x, z, turn })); this.settle(); }
  check(x, z, turn, things) {
    const b = { x, z, turn }, spots = [-1.8, -0.9, 0, 0.9, 1.8].flatMap(x => [-1.8, -0.9, 0, 0.9, 1.8].map(z => point(b, x, z)));
    return spots.some(p => obstaclesNear(p.x, p.z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.4) || things.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.5)) ? 'Something is in the way' : null;
  }
  points(b) {
    const y = b.group.position.y; if (b.pile) { const w = this.wide(b), h = Math.cbrt(b.n / HOLDS) * PILE.high; return [{ x: b.x, y: y + h * 0.7 + 0.1, z: b.z }, ...[0.45, 0.8].flatMap(f => Array.from({ length: 10 }, (_, i) => ({ x: b.x + Math.sin(i * 0.628) * w * f, y: y + h * (1 - f) + 0.1, z: b.z + Math.cos(i * 0.628) * w * f })))]; }
    return [...WALL.flatMap(([x, z]) => [0.3, 0.9].map(h => ({ ...point(b, x, z), y: y + h }))), ...[-1, 0, 1].flatMap(x => [-1, 0, 1].map(z => ({ ...point(b, x, z), y: y + 0.15 + b.n / HOLDS * HIGH * 0.7 * (1 - Math.max(0, z)) })))];
  }
  reach(pos) { return this.list.filter(b => { if (b.pile) return Math.hypot(b.x - pos.x, b.z - pos.z) < this.wide(b) + 1.5; const p = own(b, pos); return Math.hypot(Math.max(0, Math.abs(p.x) - 1.9), Math.max(0, Math.abs(p.z) - 1.9)) < 1.6; }); }
  /** Whether a kind of thing can go in. */
  fits(b, kind) { return b.pit ? b.kits.fits(b.s, kind) : this.done(b) && isBulk(kind) && b.n < HOLDS && (!b.n || b.kind === kind); }
  take(b) { if (!b.n) return null; b.n--; if (b.pile && !b.n && !b.from) this.remove(b); else this.changed(b); return b.kind; }
  put(b, it) { const kind = it.kind ?? it; if (b.pit) return b.kits.put(b.s, kind); b.kind = kind; b.n++; this.changed(b); }
  /** Where the held thing would go in when the player looks into one, as in tops.js, or null. */
  spot(kind, camera, pos, turn) {
    if (!isBulk(kind)) return null; const eye = camera.position, look = camera.getWorldDirection(new THREE.Vector3());
    for (const b of this.reach(pos)) if (this.done(b)) for (let far = 0.3; far < 12; far += 0.1) {
      const p = { x: eye.x + look.x * far, y: eye.y + look.y * far - b.group.position.y, z: eye.z + look.z * far }, at = own(b, p); if (b.pile) { const w = this.wide(b), d = Math.hypot(at.x, at.z); if (d > w || p.y > 0.15 + (1 - d / w) * Math.cbrt(b.n / HOLDS) * PILE.high || Math.hypot(p.x - pos.x, p.z - pos.z) > 4.4) continue; } else if (Math.abs(at.x) > 1.7 || Math.abs(at.z) > 1.8 || p.y > 0.2 + b.n / HOLDS * HIGH * 0.8 || Math.hypot(p.x - pos.x, p.z - pos.z) > 4.4) continue;
      return { on: this, holder: b, it: { kind }, at: { kind, x: p.x, z: p.z, y: b.group.position.y + Math.max(0.1, p.y), turn }, problem: this.fits(b, kind) ? null : this.refusal(b) };
    }
    return null;
  }
  /** Why nothing, or only another kind of thing, goes in. */
  refusal(b) { if (b.pit) return b.kits.refusal(b.s); const what = b.pile ? 'heap' : 'bunker'; return b.n >= HOLDS ? `The ${what} is full` : `This ${what} is ${b.pile ? '' : 'for '}${massOf(b.kind)}`; }
  changed(b) { this.show(b); if (b.n === SOLID || b.n === SOLID + 1 || b.n % 30 === 0) this.settle(); }
  /** The bunker that the back of a tipper stands right for, or null. */
  behind(v) {
    if (!v.model.tub || !v.done) return null; const p = v.point(0, v.model.tub.z);
    return this.list.find(b => { if (b.pile) return false; const at = own(b, p); return this.done(b) && Math.abs(at.x) < 1 && at.z > -0.6 && at.z < 3 && Math.cos(v.heading - b.turn) > 0.7; }) ?? null;
  }
  /** The grate of a silo that the tub of a tipper is above, or null. silos: set from outside. */
  above(v) { return v.model.tub && v.done ? this.silos?.pitAt(v.point(0, v.model.tub.z - LANDS), 0.1) ?? null : null; }
  /** Where the load of a tipper lands. */
  drop(v) { return v.point(0, v.model.tub.z - PILE.behind); }
  /** The pile that a tipper would tip onto, a new one, or why it can't. keep(cells): why a place has to stay free, set from outside. */
  onGround(v, kind) { return v.raisedUp ? 'Drive down to the ground to tip this' : this.heapAt(this.drop(v), v.heading, kind, 'behind it', 'Drive a bit further'); }
  /** Whether something that takes a load is still there. */
  stands(b) { return b.pit ? this.silos.pits().includes(b) : this.list.includes(b); }
  /** The same for any place. side: where that is, in words, away: what to do when it is full. */
  heapAt(at, turn, kind, side, away) {
    const far = b => Math.hypot(b.x - at.x, b.z - at.z), near = this.list.filter(b => b.pile && b.n && far(b) < this.wide(b) + 1.2).sort((a, b) => far(a) - far(b))[0];
    if (near) return near.kind !== kind ? `There is a heap of ${massOf(near.kind)} ${side}. Tip this somewhere else` : near.n >= HOLDS ? `The heap ${side} is full. ${away}` : far(near) > 1.5 ? 'Get a bit closer to the heap, or further away from it' : near;
    const no = this.keep?.({ x: at.x, z: at.z, hw: 1, hl: 1 }); if (no) return no;
    if (obstaclesNear(at.x, at.z).some(o => !o.log && !o.pile && !(o.house && o.top < 0.5) && !(o.low > 1.5) && Math.hypot(o.x - at.x, o.z - at.z) < o.r + 0.9)) return `Something is in the way ${side}`;
    const b = this.make({ ...at, turn, kind, pile: true }); this.list.push(b); return b;
  }
  /** A new heap of so many. */
  start({ x, z }, kind, n) { const b = this.make({ x, z, kind, n, pile: true }); this.list.push(b); this.settle(); return b; }
  /** Loose pieces that lie close together become a heap, and what lies at the foot of a heap goes into it. why(x, z): why a place has to stay free, or null. */
  gather(dt, items, why) {
    if ((this.wait = (this.wait ?? 0) - dt) > 0) return; this.wait = 1; const key = `${items.loose.length},${this.list.reduce((n, b) => n + (b.pile ? b.n + 1 : 0), 0)}`; if (key === this.sorted) return; this.sorted = key;
    const kinds = {}; for (const it of items.loose) if (isBulk(it.kind) && it.y < 0.5) { if (items.sinking.has(it) || it.y > groundAt(it.x, it.z) + 0.1) { this.sorted = null; continue; } (kinds[it.kind] ??= []).push(it); }
    const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), into = (b, list) => { items.lift(list); b.n += list.length; this.show(b); this.settle(); this.sorted = null; };
    for (const kind in kinds) {
      let list = kinds[kind]; for (const b of this.list) if (b.pile && b.kind === kind) { const near = list.filter(it => apart(it, b) < this.wide(b) + 0.25).slice(0, HOLDS - b.n); if (near.length) { list = list.filter(it => !near.includes(it)); into(b, near); } }
      if (list.length < GATHER) continue; let best = []; for (const a of list) { const near = list.filter(it => apart(it, a) < AROUND); if (near.length > best.length) best = near; } if (best.length < GATHER) continue;
      const at = { x: best.reduce((n, it) => n + it.x, 0) / best.length, z: best.reduce((n, it) => n + it.z, 0) / best.length }, all = list.filter(it => apart(it, at) < AROUND).slice(0, HOLDS); if (all.length < GATHER) continue;
      if (this.keep?.({ ...at, hw: 0.5, hl: 0.5 }) || why(at.x, at.z) || this.list.some(b => b.pile && apart(b, at) < this.wide(b) + 0.7) || obstaclesNear(at.x, at.z).some(o => !o.log && !o.pile && !(o.house && o.top < 0.5) && !(o.low > 1.5) && apart(o, at) < o.r + 0.5)) continue;
      const b = this.make({ ...at, kind, pile: true }); this.list.push(b); into(b, all);
    }
  }
  /** Starts tipping. It goes on until `tipping` of the vehicle is set to null. kit: the vehicles it is one of. Gives why it can't, or null. */
  tip(kit, v) {
    const kind = v.load[0]?.kind, name = kit.nameOf(v); if (!kind) return `The ${name} is empty`; if (v.trailer) return `Unhitch the ${v.trailer.model.name} first`;
    const grate = this.above(v); if (!grate && (this.silos?.pitAt(this.drop(v), 0.9) || this.silos?.pitAt(v.point(0, v.model.tub.z), 0.3))) return `Get the back of the ${name} right above the grate of the silo`;
    const b = grate ?? this.behind(v) ?? this.onGround(v, kind); if (typeof b === 'string') return b;
    if (!this.fits(b, kind)) return this.refusal(b); v.tipping = b; b.from = [kit, v]; b.due = 0; if (b.pile) this.settle(); return null;
  }
  update(dt, pos, far) {
    for (const b of [...this.list, ...(this.silos?.pits() ?? [])]) {
      b.group.visible = Math.hypot(b.x - pos.x, b.z - pos.z) < far; if (b.fall) b.fall.visible = false; if (!b.from) continue;
      const [kit, v] = b.from, gone = !kit.list.includes(v) || v.tipping !== b || (b.pit ? this.above(v) !== b : b.pile ? Math.hypot(this.drop(v).x - b.x, this.drop(v).z - b.z) > 2 : this.behind(v) !== b) || Math.abs(v.speed) > 0.4, kind = v.load[0]?.kind, stop = gone ? 'gone' : !kind ? 'empty' : !this.fits(b, kind) ? 'full' : null;
      if (stop) { v.tipping = null; b.from = null; if (b.pile && !b.n) this.remove(b); else this.settle(); this.onStop?.(b, stop, kit, v); continue; }
      if (v.tilt < 0.4) continue; b.due += dt * RATE; let any = false;
      while (b.due >= 1 && v.load.length && this.fits(b, kind)) { b.due--; v.load.pop(); if (b.pit) b.kits.put(b.s, kind); else { b.kind = kind; b.n++; } any = true; } if (!any) continue; kit.heap(v); this.show(b);
      if (b.fall?.kind !== kind) { if (b.fall) b.group.remove(b.fall); const o = handItem(kind); b.fall = new THREE.InstancedMesh(o.geometry, o.material, 24); b.fall.kind = kind; b.fall.frustumCulled = false; b.group.add(b.fall); }
      const edge = own(b, v.point(0, v.model.tub.z)), high = v.model.tub.y + 0.1, m = new THREE.Matrix4(), land = b.pit ? own(b, v.point(0, v.model.tub.z - LANDS)) : null; b.age = ((b.age ?? 0) + dt * 1.8) % 1; b.fall.visible = true;
      for (let i = 0; i < 24; i++) { const f = (i / 24 + b.age) % 1; if (land) { b.fall.setMatrixAt(i, m.makeRotationY(i * 2 + f * 4).setPosition(edge.x + (land.x - edge.x) * f + Math.sin(i * 4.1) * 0.7, high - f * f * high, edge.z + (land.z - edge.z) * f + Math.cos(i * 2.3) * 0.5 * f)); continue; } b.fall.setMatrixAt(i, m.makeRotationY(i * 2 + f * 4).setPosition((b.pile ? edge.x * (1 - f) : edge.x) + Math.sin(i * 4.1) * 0.7, high - f * f * high * 0.85, b.pile ? edge.z * (1 - f) : edge.z - 0.1 - f * 0.8)); } b.fall.instanceMatrix.needsUpdate = true;
    }
  }
}
