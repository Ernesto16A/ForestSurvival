// Conveyors, laid one square of the grid at a time. Each moves what is on it the way it was placed, onto whatever stands there:
// another conveyor, from behind or from the side, or the one that climbs into a silo. One at the way into a mine brings out what is mined.
import * as THREE from 'three';
import { groundAt, join, obstaclesNear, setPlaced, setStrips } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { handItem, isLong, isSnap } from './items.js';
import { KINDS } from './mines.js';
import { massOf } from './bulk.js';
import { bar, BELT, box, DECK, FIRST, founded, FULL, INLET, layBases, LANE, PEAK, point, REACH, same, STEEL, tilesUnder, UP } from './silos.js';

/** What one square of conveyor is made of. */
export const TILE = { beam: 1 };
/** How many planks and frame beams the part that climbs into a silo needs. */
export const needsOfBelt = long => ({ plank: Math.ceil(long / 2), beam: Math.ceil(long / 8) });
/** What one of a kind has. Conveyors were made of iron bars once, and those count as beams. */
const has = (b, kind) => b[kind] + (kind === 'beam' ? b.iron : 0);
const GAP = 0.45, SPEED = 1.3, QUEUE = 3;      // GAP: from one piece on it to the next. SPEED: metres a second. QUEUE: how many can wait in the way out of a mine
const DOOR = -0.75, ROCK = DOOR - 1.2;         // where a piece is while it is still in the mine: at the way in, and at the rock, in metres before the edge of the first square
/** The four ways a conveyor can move things, as steps on the grid. q: which one, turned by q quarters. */
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]], turned = q => (q % 4 + 4) % 4, quarter = Math.PI / 2;
const cell = v => Math.floor(v) + 0.5, keyOf = (x, z) => `${Math.floor(x)},${Math.floor(z)}`, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const wayOf = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 0 : 2;

// ---------- how it looks ----------
/** The rubber, with marks that run the way it moves. */
const RUBBER = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#2f2d30'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#6d6870'; g.lineWidth = 7; g.beginPath(); g.moveTo(14, 20); g.lineTo(32, 38); g.lineTo(50, 20); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshLambertMaterial({ map: t });
})();
/** Along z, one metre long, so that they can be stretched. */
const STRIP = box(0.66, 0.06, 1, 0, 0.02, 0), RAIL = box(0.07, 0.17, 1, 0, 0.02, 0), LEGS = join([-0.36, 0.36].map(x => box(0.07, DECK - 0.065, 0.07, x, -(DECK + 0.065) / 2, 0)));
const ARROW = new THREE.MeshBasicMaterial({ color: '#f07a13', side: THREE.DoubleSide }), HEAD = (() => { const s = new THREE.Shape(); [[0, 0.42], [0.36, 0.02], [0.13, 0.02], [0.13, -0.4], [-0.13, -0.4], [-0.13, 0.02], [-0.36, 0.02]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const g = new THREE.ShapeGeometry(s).toNonIndexed(); g.rotateX(Math.PI / 2); return g; })();
const PARTS = { strip: [STRIP, RUBBER], stub: [STRIP, BELT], rail: [RAIL, STEEL], legs: [LEGS, STEEL] };
/** The parts of a square: [part, x, z, how long, whether it lies across]. fed: from which ways things come onto it. foot: the climbing part starts in its middle. */
function partsOf(q, fed, foot = false) {
  const out = [foot ? ['stub', 0, -0.25, 0.5] : ['strip', 0, 0, 1], ['legs', 0, foot ? -0.3 : 0, 1]];
  for (const [side, d] of [[-1, turned(q + 1)], [1, turned(q + 3)]]) {      // what moves to its right comes from its left
    if (!fed.includes(d)) out.push(foot ? ['rail', side * 0.36, -0.215, 0.57] : ['rail', side * 0.36, 0, 1]);
    else { out.push(['stub', side * 0.415, 0, 0.17, true], ['rail', side * 0.36, -0.43, 0.14]); if (!foot) out.push(['rail', side * 0.36, 0.43, 0.14]); }
  }
  if (!fed.includes(q)) out.push(['rail', 0, -0.465, 0.65, true]); return out;
}
/** Where a part is in the world. rise: how much higher the square ends than it begins. */
const M = new THREE.Matrix4(), N = new THREE.Matrix4();
function placed([, x, z, long, across], at, y, q, rise = 0) {
  const m = new THREE.Matrix4().makeRotationY(q * quarter).setPosition(at[0], y, at[1]); if (rise) m.multiply(N.set(1, 0, 0, 0, 0, 1, rise, 0, 0, 0, 1, 0, 0, 0, 0, 1));
  m.multiply(N.makeTranslation(x, 0, z)); if (across) m.multiply(N.makeRotationY(quarter)); return m.multiply(N.makeScale(1, 1, long));
}
/** The same shape a bit smaller, in the middle of it. */
const inside = shape => { const g = shape.clone(); g.computeBoundingBox(); const { x, y, z } = g.boundingBox.getCenter(new THREE.Vector3()); return g.translate(-x, -y, -z).scale(0.9, 0.9, 0.9).translate(x, y, z); };
/** The climbing part: up to where it has legs, as a part of its way, and into how many pieces they divide that. ROOM: how high it must be above the floor for someone to walk under it. RAILS: how high the bars are that close it where it is lower. */
const LEGGED = 0.86, ROOM = 1.9, RAILS = [0.5, 1, 1.5], pieces = long => Math.max(1, Math.round(long / 2));
/** Pieces of the climbing part, about two metres long: [geometry of the belt, of its frame], measured from its foot. sides: whether others lead onto its foot from its left and right, where its rails start later. */
function climbing([fx, fz], up, y, high, sides) {
  const out = [], seg = (a, b, ya, yb, legs, start) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], yb - ya), n = pieces(long);
    for (let i = 0; i < n; i++) {
      const f = k => [a[0] + (b[0] - a[0]) * k - fx, ya + (yb - ya) * k, a[1] + (b[1] - a[1]) * k - fz], p = f(i / n), r = f((i + 1) / n), dir = new THREE.Vector3(r[0] - p[0], r[1] - p[1], r[2] - p[2]), l = dir.length();
      const place = g => { g.applyMatrix4(new THREE.Matrix4().lookAt(new THREE.Vector3(), dir.clone().negate(), new THREE.Vector3(0, 1, 0))); g.translate((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, (p[2] + r[2]) / 2); return g; };
      const A = [0, 1].map(k => start && !i ? sides[k] ? -0.36 : 0.07 : 0.035), ea = start && !i ? 0.03 : 0.15, side = [-dir.z, dir.x].map(v => v / Math.hypot(dir.x, dir.z) * 0.36);
      const frame = [-0.36, 0.36].map((s, k) => place(box(0.07, 0.17, l + A[k] + 0.035, s, 0.02, (0.035 - A[k]) / 2)));
      if (legs && r[1] - y > 0.1) for (const s of [-1, 1]) frame.push(bar([r[0] + side[0] * s, y - DECK, r[2] + side[1] * s], [r[0] + side[0] * s, r[1], r[2] + side[1] * s], 0.09));
      if (legs) for (const h of RAILS) {      // bars along both sides where nobody fits under it, and between the two legs of every pair
        const s0 = Math.max(i / n, h / (yb - ya)), s1 = (i + 1) / n, e = f(s0), t = y + h; if (p[1] - y < ROOM && s1 - s0 > 0.02) for (const s of [-1, 1]) frame.push(bar([e[0] + side[0] * s, t, e[2] + side[1] * s], [r[0] + side[0] * s, t, r[2] + side[1] * s], 0.05));
        if (h < r[1] - y - 0.15) frame.push(bar([r[0] - side[0], t, r[2] - side[1]], [r[0] + side[0], t, r[2] + side[1]], 0.06));
      }
      out.push([place(box(0.66, 0.06, l + ea + 0.15, 0, 0.02, (0.15 - ea) / 2)), join(frame)]);
    }
  };
  const cut = LEGGED, at = k => [fx + (up[0] - fx) * k, fz + (up[1] - fz) * k]; seg([fx, fz], at(cut), y, y + (high - y) * cut, true, true); seg(at(cut), up, y + (high - y) * cut, high, false, false); const last = out.at(-1)[0]; out.splice(-1, 1, [last, inside(last)]); return out;
}
/** Arrows above a climbing part that isn't finished. */
function arrows([fx, fz], up, y, high) {
  const dir = new THREE.Vector3(up[0] - fx, high - y, up[1] - fz), n = Math.round(dir.length() / 1.7), turn = new THREE.Matrix4().lookAt(new THREE.Vector3(), dir.clone().negate(), new THREE.Vector3(0, 1, 0));
  return Array.from({ length: n }, (_, k) => { const g = HEAD.clone(); g.applyMatrix4(turn); return g.translate(dir.x * (k + 0.5) / n, y + dir.y * (k + 0.5) / n + 0.3, dir.z * (k + 0.5) / n); });
}

export class Belts {
  /** list: squares { x, z, q, beam, load } and climbing parts { x, z, q, up, to, plank, beam, load }, whose x and z are their foot. up: where it ends above the silo that is at to.
   *  hatch: the square at a long silo that leads into it, which comes with that silo. It has a `to` as well.
   *  load: { s, d, k }. k: what it is, d: the way it came onto this one, or -1 out of a mine, s: how far along it is. It reaches the middle at 0.5, and leaves a square at 1. */
  constructor(scene, saved, mines, silos) { Object.assign(this, { scene, mines, silos, list: [], squares: new Map(), wait: 0, group: new THREE.Group(), pools: {} }); scene.add(this.group); this.reset(saved); }
  reset(saved) { for (const b of this.list) if (b.group) this.scene.remove(b.group); this.list = []; for (const b of saved ?? []) if (b.path) this.older(b); else this.list.push(this.make(b)); this.settle(); }
  /** For a short time squares were made of a plank, and then of an iron bar. Those count as finished. */
  make({ x, z, q = 0, up, to, hatch, plank = 0, iron = 0, beam = 0, load = [], base = false, set }) {
    const b = { x, z, q, plank, iron, beam, load: load.map(([s, d, k]) => ({ s, d, k })) }; if (hatch) return Object.assign(b, { to, hatch, long: 1, end: 1, needs: {} }); if (!up) return Object.assign(b, { iron: iron || plank, plank: 0, long: 1, end: 1, needs: TILE });
    const climb = far([x, z], up); Object.assign(b, { up, to, base, set, one: true, q: wayOf(up[0] - x, up[1] - z), climb, needs: needsOfBelt(climb), tiles: base ? tilesUnder([x, z], up) : [], group: new THREE.Group() }); b.group.position.set(x, 0, z); this.scene.add(b.group); return b;
  }
  /** Belts of older games ran from a mine to a silo in one piece, over corners. They become squares, and what was finished stays finished. */
  older(b) {
    const silo = this.silos.list.find(s => same(s, b.to)), ends = b.path.at(-1), foot = b.one && silo ? this.rampOf(silo).foot : ends.map(cell), old = b.path.reduce((n, p, i) => i ? n + far(b.path[i - 1], p) : 0, 0), climb = far(ends, b.up), all = needsOfBelt(b.one && b.from ? old : b.from ? old + climb : climb), done = b.plank >= all.plank && b.iron >= all.beam;
    let ramp = this.list.find(r => r.up && keyOf(r.x, r.z) === keyOf(...foot)); const had = !!ramp;
    if (!ramp && !(b.one && b.from)) { const n = needsOfBelt(climb); this.list.push(ramp = this.make({ x: foot[0], z: foot[1], up: b.one && silo ? this.rampOf(silo).up : b.up, to: b.to, plank: Math.min(n.plank, b.plank), iron: Math.min(n.beam, b.iron), base: b.base, set: b.set })); }
    if (!b.from) return; const cells = []; let [x, z] = b.path[0].map(cell);
    for (const p of [...b.path.slice(1).map(p => p.map(cell)), foot]) while (x !== p[0] || z !== p[1]) { const q = x !== p[0] ? (p[0] > x ? 1 : 3) : p[1] > z ? 0 : 2; cells.push([x, z, q]); x += DIRS[q][0]; z += DIRS[q][1]; }
    let ready = done ? Infinity : Math.max(0, b.plank - (had || b.one ? 0 : needsOfBelt(climb).plank)); const free = new Set(this.list.map(o => keyOf(o.x, o.z))), made = cells.map(([x, z, q]) => free.has(keyOf(x, z)) ? null : this.make({ x, z, q, iron: ready-- > 0 ? 1 : 0 })); this.list.push(...made.filter(Boolean));
    if (done) for (const s of b.load ?? []) { const i = Math.max(0, Math.floor(s + 0.5)), t = made[i]; if (s > old && ramp) ramp.load.push({ s: 0.5 + s - old, d: ramp.q, k: b.kind }); else if (t) t.load.push({ s: Math.max(0, s + 0.5 - i), d: i && made[i - 1] ? made[i - 1].q : t.q, k: b.kind }); }
  }
  save() { return this.list.map(({ x, z, q, up, to, hatch, plank, iron, beam, base, set, load }) => ({ x, z, ...(up ? { up, to, plank, ...(base && { base }), ...(set && { set }) } : { q, ...(hatch && { hatch, to }) }), beam, ...(iron && { iron }), ...(load.length && { load: load.map(o => [+o.s.toFixed(2), o.d, o.k]) }) })); }

  // ---------- which one leads to which ----------
  at(x, z) { return this.squares.get(keyOf(x, z)) ?? null; }
  /** The one that something goes onto next, or null: it ends here, or the next one moves against it. */
  next(b) { if (b.to) return null; const [dx, dz] = DIRS[b.q], n = this.at(b.x + dx, b.z + dz); return n && turned(n.q + 2) !== b.q ? n : null; }
  /** The ones that lead onto it. */
  feeders(b) { return [b.q, turned(b.q + 1), turned(b.q + 3)].map(d => this.at(b.x - DIRS[d][0], b.z - DIRS[d][1])).filter((n, i) => n && !n.to && n.q === [b.q, turned(b.q + 1), turned(b.q + 3)][i]); }
  /** All from here on, and all that comes together there. */
  chain(b) { const out = []; for (let n = b; n && !out.includes(n); n = this.next(n)) out.push(n); return out; }
  before(b) { const out = [b]; for (let i = 0; i < out.length; i++) for (const n of this.feeders(out[i])) if (!out.includes(n)) out.push(n); return out; }
  /** The square in front of the way into a mine, and the way a conveyor moves there. */
  mouth(m) { const [x, z] = this.mines.outside(m), [a, c] = this.mines.outside(m, 2.5); return { x: cell(x), z: cell(z), q: wayOf(a - x, c - z) }; }
  /** The mine that a square brings things out of. */
  mineOf(b) { return b.to ? null : this.mines.list.find(m => { const p = this.mouth(m); return p.x === b.x && p.z === b.z && turned(b.q + 2) !== p.q; }) ?? null; }
  /** The conveyor at a mine. */
  from(m) { const p = this.mouth(m), b = this.at(p.x, p.z); return b && !b.to && turned(b.q + 2) !== p.q ? b : null; }
  siloOf(b) { return b.to ? this.silos.list.find(s => same(s, b.to)) ?? null : null; }
  into(s) { return this.list.filter(b => b.to && same(b.to, s)); }
  idle(s) { return this.into(s); }
  /** What comes along here: what the mines behind it give, and what lies on it. */
  kinds(b) { return [...new Set(this.before(b).flatMap(n => { const m = this.mineOf(n); return [...(m ? [KINDS[m.kind].gives] : []), ...n.load.map(o => o.k)]; }))]; }
  /** What a silo holds: what is in it, or what the mines give whose conveyors lead there. */
  kindOf(s) { return s.n ? s.kind : this.into(s).flatMap(b => this.kinds(b))[0] ?? null; }
  /** Whether what is put on it gets to a silo. */
  runs(b) { const all = this.chain(b), s = this.siloOf(all.at(-1)); return !!s && this.silos.done(s) && all.every(n => this.done(n)); }

  // ---------- building ----------
  done(b) { if (b.hatch) { const s = this.siloOf(b); return !!s && this.silos.done(s); } return Object.keys(b.needs).every(k => has(b, k) >= b.needs[k]); }
  /** Whether the foundations under the part that climbs are finished, and whether one of them is. */
  founded(b) { return !b.up || founded(this.silos.houses, b.tiles); }
  on(p) { return this.list.some(b => b.tiles?.some(([x, z]) => x === p.x && z === p.z)); }
  takes(b, kind) { return kind in b.needs && has(b, kind) < b.needs[kind] && this.founded(b); }
  add(b, kind) { b[kind]++; this.settle(); }
  left(b) { return b.hatch ? 'This belt comes with the silo' : !b.up ? 'Conveyor: needs 1 frame beam' : !this.founded(b) ? `Conveyor up to the silo: ${FIRST.toLowerCase()}` : `Conveyor up to the silo: ${b.plank} of ${b.needs.plank} planks, ${has(b, 'beam')} of ${b.needs.beam} frame beam${b.needs.beam === 1 ? '' : 's'}`; }
  /** What is said at a finished one. some(n, kind): so many of a kind. */
  about(b, some) {
    const all = this.chain(b), end = all.at(-1), s = this.siloOf(end), there = all.reduce((n, o) => n + o.load.length, 0), on = b.load.length ? `, ${some(b.load.length, b.load[0].k)} on it` : '';
    if (b.to && !this.feeders(b).length) return b.hatch ? 'This belt leads into the silo. Lay conveyors from a mine to it' : 'Lay conveyors from a mine to its foot'; if (!s) return `Conveyor${on}. It doesn't lead to a silo yet`; if (all.some(n => !this.done(n))) return `Conveyor${on}. Finish the ones on the way to the silo first`;
    return s.n >= FULL && there ? 'The silo is full. Empty it first' : `Conveyor to the silo${on}`;
  }
  remove(b) {
    if (b.group) this.scene.remove(b.group); this.list.splice(this.list.indexOf(b), 1); if (b.base) this.bare(b); this.settle(); const back = { ...(b.plank && { plank: b.plank }), ...(b.iron && { iron: b.iron }), ...(b.beam && { beam: b.beam }) }; for (const o of b.load) back[o.k] = (back[o.k] ?? 0) + 1; return back;
  }
  /** Takes away the foundations under one that is gone, as far as they are blueprints that nothing was brought to and nothing else needs. */
  bare(b) { const { houses } = this.silos, gone = b.tiles.map(([x, z]) => houses.has('base', x, z, 0)).filter(p => p && !p.stone && !p.log && !this.on(p) && !this.silos.on(p)); if (gone.length) houses.removeAll(gone); }
  /** Where the climbing part of a new silo is: its foot, and its end above the silo. */
  rampOf(s) { const e = point(s, -REACH, LANE), u = point(s, -UP, LANE); return { foot: [e.x, e.z].map(cell), up: [u.x, u.z] }; }
  /** The belt that leads into a long silo comes with it. */
  layHatch(s) { const p = point(s, ...INLET), i = point(s, INLET[0], 0); this.list.push(this.make({ x: cell(p.x), z: cell(p.z), q: wayOf(i.x - p.x, i.z - p.z), to: { x: s.x, z: s.z }, hatch: true })); this.settle(); }
  /** Whether a conveyor lies on any of these tiles of two by two metres. */
  across(tiles) { return tiles.some(([x, z]) => [-0.5, 0.5].some(a => [-0.5, 0.5].some(b => this.at(x + a, z + b)))); }
  /** Lays it for a silo with legs, with its foundations. */
  layRamp(s, set) { const { foot, up } = this.rampOf(s); layBases(this.silos.houses, tilesUnder(foot, up), set); this.list.push(this.make({ x: foot[0], z: foot[1], to: { x: s.x, z: s.z }, up, base: true, set })); this.settle(); }
  /** Why a square has no room, or null. mine: the one it would bring things out of. */
  taken(x, z, things, mine) {
    if (this.at(x, z)?.hatch) return 'This belt leads into the silo. Lead others onto it';
    for (const b of this.list) if (b.up) { const [dx, dz] = DIRS[b.q], a = (x - b.x) * dx + (z - b.z) * dz, c = Math.abs((x - b.x) * dz - (z - b.z) * dx); if (a > -0.5 && a < b.climb + 1 && c < 0.8) return a < 0.5 ? 'The conveyor up to the silo starts here. Lead others onto it' : 'The conveyor up to the silo is in the way'; }
    for (const m of this.mines.list) { const r = this.mines.rockAt(m); if (Math.hypot(r.x - x, r.z - z) < 1.42) return 'Leave room to mine at the rock'; if (m !== mine && Math.abs(m.x - x) < 2 && Math.abs(m.z - z) < 2) return 'The mine is in the way'; }
    if (obstaclesNear(x, z).some(o => o.heap && Math.hypot(o.x - x, o.z - z) < o.r + 0.42)) return 'A heap is in the way. Pick it up first';
    return obstaclesNear(x, z).some(o => !o.belt && Math.hypot(o.x - x, o.z - z) < o.r + 0.42) || things.some(o => Math.hypot(o.x - x, o.z - z) < 0.65) ? 'Something is in the way' : null;
  }
  /** Why things of different kinds would meet when a square is laid or turned like this, or null. */
  mixes(b) {
    const key = keyOf(b.x, b.z), was = this.squares.get(key); this.squares.set(key, b); const end = this.chain(b).at(-1), own = this.kinds(b), all = this.kinds(end), s = this.siloOf(end), holds = s?.n ? s.kind : null;
    if (was) this.squares.set(key, was); else this.squares.delete(key); if (holds && all.some(k => k !== holds) && own.some(k => k !== holds)) return `This silo is for ${massOf(holds)}`; const says = all.map(k => massOf(k)).join(' and '); return all.length > 1 ? `${says[0].toUpperCase()}${says.slice(1)} can't go on one conveyor` : null;
  }
  /** The plan for the build menu. free(cells): why a piece of ground has to stay free, or null. things(): what lies around. A click on a mine puts one at the way in, a click on one that is there turns it.
   *  It keeps the way it moves things while the player looks around, unless follow is set, for phones: those have no wheel. */
  plan(free, things, news, follow = false) {
    let way = null, key = null, no = null, at = null, old = null, mine = null, object = null, yes = null;
    const it = { name: 'Conveyor', needs: '1 frame beam each', near: 0.9, far: 6.5, anywhere: true, turns: true, word: () => mine ? 'Start at this mine' : old ? 'Turn it this way' : 'Place it here' };
    it.ghost = () => {
      way = key = no = old = mine = yes = null; object = new THREE.Group(); const y = DECK + 0.012, all = [['strip', 0, 0, 1], ['rail', -0.36, 0, 1], ['rail', 0.36, 0, 1], ['legs', 0, 0, 1]].map(p => PARTS[p[0]][0].clone().applyMatrix4(placed(p, [0, 0], y, 0))), body = new THREE.Mesh(join(all), GHOST), arrow = new THREE.Mesh(HEAD, ARROW); arrow.position.y = DECK + 0.3; object.add(body, arrow);
      return { object, allowed(ok) { if (ok !== yes) { yes = ok; body.material = ok ? GHOST : BLOCKED; } } };
    };
    it.find = (camera, pos, yaw, quarters, spot) => {
      if (way === null || follow) way = Math.round((yaw + Math.PI) / quarter); const look = camera.getWorldDirection(new THREE.Vector3()), ground = look.y < 0 ? camera.position.y / -look.y : Infinity; let m = null, least = Math.min(22, ground);
      for (const o of this.mines.list) { if (this.from(o)) continue; const t = through(camera.position, look, o, 2); if (t < least) { least = t; m = o; } }
      const own = m ? null : this.mines.list.find(o => { const p = this.mouth(o); return p.x === cell(spot.x) && p.z === cell(spot.z); }), one = m ?? own, p = one ? this.mouth(one) : { x: cell(spot.x), z: cell(spot.z), q: turned(way + quarters) }, there = this.at(p.x, p.z), now = [p.x, p.z, p.q, !!one, this.list.length, there?.q, one && this.mines.done(one)].join();
      at = p; if (now !== key) {
        key = now; mine = one && !there ? one : null; old = there && !there.to && !one ? there : null; const lie = things().filter(o => !o.kind || isLong(o.kind) || isSnap(o.kind));
        no = one && !this.mines.done(one) ? 'Finish the mine first' : one && there ? 'This mine already has a conveyor. Lay the next one behind it' : old && old.q === p.q ? 'There is a conveyor here already. Turn it with the wheel' : old ? null : this.taken(p.x, p.z, lie, one) ?? free({ x: p.x, z: p.z, hw: 0.35, hl: 0.35 });
        no ??= this.mixes({ x: p.x, z: p.z, q: p.q, load: old?.load ?? [] });
      }
      it.quarters = quarters; return { x: p.x, y: Math.max(0, groundAt(p.x, p.z)), z: p.z, turn: p.q * quarter, base: 0, level: 0, cells: { x: p.x, z: p.z, hw: 0.5, hl: 0.5 }, problem: no };
    };
    it.place = () => {
      const first = mine; key = null; if (old) { old.q = at.q; for (const o of old.load) if (o.s >= 0.5) o.d = at.q; this.settle(); return; }
      if (first) way = at.q - it.quarters; this.list.push(this.make(at)); this.settle(); if (first) news('Lay more conveyors from here to a silo, then bring 1 frame beam to each');
    };
    return it;
  }

  // ---------- how it stands there ----------
  /** How high it lies. Gives whether that changed. */
  level(b) {
    if (!b.up) { const y = Math.max(0, groundAt(b.x, b.z)) + DECK; if (y === b.y) return false; b.y = y; return true; }
    const deck = Math.max(0, groundAt(b.x, b.z)) + DECK,      // from the ground in one go, it is above the foundations where those begin
      high = Math.max(0, groundAt(b.to.x, b.to.z)) + PEAK, changed = deck !== b.y || high !== b.high; b.y = deck; b.high = high; b.long = Math.hypot(b.climb, high - deck); b.end = 0.5 + b.long; return changed;
  }
  /** Works out everything anew after one was laid, built, turned or taken away: what leads where, what is solid, and which mines have one. */
  settle() {
    this.squares = new Map(this.list.map(b => [keyOf(b.x, b.z), b])); for (const b of this.list) { this.level(b); b.mine = this.mineOf(b); } for (const b of this.list) { const n = this.next(b); b.rise = n ? n.y - b.y : 0; } this.dress();
    setPlaced('belts', this.list.filter(b => b.hatch ? this.done(b) : b.plank + has(b, 'beam')).flatMap(b => {
      const [dx, dz] = DIRS[b.q], y = b.y - DECK, spot = (d, more = {}) => ({ x: b.x + dx * d, z: b.z + dz * d, r: 0.38, low: 0, top: y + DECK + 0.12, belt: b, ...more }); if (!b.up) return [spot(-0.25), spot(0.25)];
      // Its legs, and what is between them: closed up to the first pair that is high enough, after that one can walk under it, but vehicles can't.
      const out = [spot(-0.25)], rise = b.high - b.y, n = pieces(b.long * LEGGED), legs = Array.from({ length: n }, (_, i) => LEGGED * (i + 1) / n), open = legs.find(k => rise * k >= ROOM) ?? LEGGED;
      for (const k of legs) for (const s of [-0.36, 0, 0.36]) out.push(spot(b.climb * k, { x: b.x + dx * b.climb * k - dz * s, z: b.z + dz * b.climb * k + dx * s, r: 0.07, top: b.y + rise * k }));
      const shut = b.climb * open - 0.4, m = Math.ceil(shut / 0.35); for (let i = 0; i <= m; i++) { const d = shut * i / m; out.push(spot(d, { top: b.y + 0.12 + rise * d / b.climb })); }
      for (let d = b.climb * open; d <= b.climb * LEGGED + 0.01; d += 0.35) { const over = b.y + rise * d / b.climb; out.push(spot(d, { up: true, low: over - 0.15, top: over + 0.12 })); } return out;
    }).concat(this.list.filter(b => b.mine && this.done(b)).flatMap(b => { const w = this.mines.wayIn(b.mine); return [0.45, 0.8].map(k => ({ x: b.x + (w.x - b.x) * k, z: b.z + (w.z - b.z) * k, r: 0.38, low: 0, top: b.y + 0.12, belt: b })); })));
    const rows = []; for (const b of this.list) { if (b.up) { const k = 1.4 / b.climb; rows.push({ x: b.x + (b.up[0] - b.x) * k / 2, z: b.z + (b.up[1] - b.z) * k / 2, hw: Math.abs(b.up[0] - b.x) * k / 2 + 0.55, hl: Math.abs(b.up[1] - b.z) * k / 2 + 0.55 }); continue; } if (this.at(b.x - DIRS[b.q][0], b.z - DIRS[b.q][1])?.q === b.q) continue; let n = b, l = 0; while (this.next(n)?.q === b.q && !this.next(n).up && this.next(n) !== b) { n = this.next(n); l++; } rows.push({ x: (b.x + n.x) / 2, z: (b.z + n.z) / 2, hw: Math.abs(n.x - b.x) / 2 + 0.55, hl: Math.abs(n.z - b.z) / 2 + 0.55 }); } setStrips('belts', rows);
    for (const m of this.mines.list) { const b = this.from(m), belt = b && this.runs(b) ? b : null, changed = !belt !== !m.belt; m.belt = belt; if (changed) this.mines.widen(m); else this.mines.shape(m); }
  }
  /** Draws all squares in a few goes, and every climbing part by itself. */
  dress() {
    for (const o of this.group.children) o.dispose?.(); this.group.clear(); const real = {}, ghost = {}, put = (list, part, m) => (list[part] ??= []).push(m), heads = [];
    for (const b of this.list) {
      const fed = this.feeders(b).map(n => n.q), done = this.done(b), to = done ? real : ghost; if (b.mine) { const p = this.mouth(b.mine); fed.push(p.q); for (const part of [['strip', 0, -0.875, 0.75], ['rail', -0.36, -0.875, 0.75], ['rail', 0.36, -0.875, 0.75]]) put(to, part[0], placed(part, [b.x, b.z], b.y, p.q)); }
      if (!b.up || done) for (const part of partsOf(b.q, fed, !!b.up)) put(to, part[0], placed(part, [b.x, b.z], b.y + b.rise / 2, b.q, b.rise)); if (!done && !b.to) heads.push(new THREE.Matrix4().makeRotationY(b.q * quarter).setPosition(b.x, b.y + 0.3, b.z)); if (!b.up) continue;
      b.group.clear(); const foot = [b.x, b.z], all = climbing(foot, b.up, b.y, b.high, [1, 3].map(k => fed.includes(turned(b.q + k)))), n = done ? all.length : Math.floor((b.plank + has(b, 'beam')) / (b.needs.plank + b.needs.beam) * all.length), add = (list, mat, solid) => { if (!list.length) return; const o = new THREE.Mesh(join(list), mat); o.castShadow = o.receiveShadow = solid; b.group.add(o); };
      add(all.slice(0, n).map(p => p[0]), BELT, true); add(all.slice(0, n).map(p => p[1]), STEEL, true); add(all.slice(n).flat(), GHOST, false); if (!done) add(arrows(foot, b.up, b.y, b.high), ARROW, false);
    }
    const draw = (geo, mat, list, solid) => { const o = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((m, i) => o.setMatrixAt(i, m)); o.castShadow = o.receiveShadow = solid; o.computeBoundingSphere(); this.group.add(o); };
    for (const part in real) draw(...PARTS[part], real[part], true); for (const part in ghost) draw(PARTS[part][0], GHOST, ghost[part], false); if (heads.length) draw(HEAD, ARROW, heads, false); this.carry();
  }
  /** Draws what is on them. */
  carry() {
    const all = {}; for (const b of this.list) if (b.near !== false) for (const o of b.load) (all[o.k] ??= []).push([b, o]);
    for (const k of new Set([...Object.keys(all), ...Object.keys(this.pools)])) {
      const list = all[k] ?? []; let pool = this.pools[k]; if (!pool || pool.room < list.length) { if (pool) { this.scene.remove(pool); pool.dispose(); } const o = handItem(k), room = Math.max(40, list.length * 2); pool = this.pools[k] = new THREE.InstancedMesh(o.geometry, o.material, room); pool.room = room; pool.frustumCulled = false; pool.castShadow = true; this.scene.add(pool); }
      list.forEach(([b, o], i) => { const p = this.along(b, o), t = o.t ??= Math.random() * 6.28; pool.setMatrixAt(i, M.makeRotationY(t).setPosition(p.x + Math.sin(t * 5) * 0.1, p.y + 0.13, p.z + Math.cos(t * 3) * 0.1)); }); pool.count = list.length; pool.visible = !!list.length; pool.instanceMatrix.needsUpdate = true;
    }
  }
  /** Where something on one is. */
  along(b, { s, d }) {
    if (s >= 0.5) { if (b.up) { const k = Math.min(1, (s - 0.5) / b.long); return { x: b.x + (b.up[0] - b.x) * k, y: b.y + (b.high - b.y) * k, z: b.z + (b.up[1] - b.z) * k }; } const [dx, dz] = DIRS[b.q]; return { x: b.x + dx * (s - 0.5), y: b.y + (b.rise ?? 0) * s, z: b.z + dz * (s - 0.5) }; }
    const y = b.y + (b.up ? 0 : (b.rise ?? 0) * Math.max(0, s)); if (d >= 0 || !b.mine) { const [dx, dz] = DIRS[d >= 0 ? d : b.q]; return { x: b.x + dx * (s - 0.5), y, z: b.z + dz * (s - 0.5) }; }
    const w = this.mines.wayIn(b.mine); if (s >= DOOR) { const k = (0.5 - s) / (0.5 - DOOR); return { x: b.x + (w.x - b.x) * k, y, z: b.z + (w.z - b.z) * k }; }
    const r = this.mines.rockAt(b.mine), k = Math.min(1, (DOOR - s) / (DOOR - ROCK)); return { x: w.x + (r.x - w.x) * k, y: y + 0.1 * k + Math.sin(k * Math.PI) * 0.6, z: w.z + (r.z - w.z) * k };
  }
  /** Places on it that can be reached from the ground, the ones within arm's length if there are any. */
  points(b, pos) { const near = this.close(b, pos); return near.length ? near : this.close(b, pos, Infinity); }
  close(b, pos, most = 2.1) { const out = [], [dx, dz] = DIRS[b.q], n = b.up ? 7 : 1; for (let i = -1; i <= n; i++) { const d = i * 0.33, y = b.y + (b.up ? Math.max(0, d) / b.climb * (b.high - b.y) : 0), p = { x: b.x + dx * d, y, z: b.z + dz * d }; if (Math.hypot(p.x - pos.x, p.z - pos.z) < most) out.push(p); } return out; }
  reach(pos) { return this.list.filter(b => (!b.hatch || this.done(b)) && Math.abs(b.x - pos.x) < 5 && Math.abs(b.z - pos.z) < 5 && this.close(b, pos).length); }
  clearings(pos) { return this.list.filter(b => Math.hypot(b.x - pos.x, b.z - pos.z) < 40).map(b => ({ x: b.x, z: b.z, wide: 1.2 })); }
  /** Where it runs on the map: from, to. */
  line(b) { const [dx, dz] = DIRS[b.q]; return b.up ? [[b.x, b.z], b.up] : [[b.x - dx * 0.5, b.z - dz * 0.5], [b.x + dx * 0.5, b.z + dz * 0.5]]; }

  // ---------- running ----------
  /** Whether nothing more goes onto the one at a mine: the way out is full. */
  full(b) { return b.load.filter(o => o.d < 0 && o.s < 0.5).length >= QUEUE; }
  /** Puts what came off the rock on it. */
  drop(b) { b.load.push({ s: Math.min(ROCK, ...b.load.filter(o => o.d < 0).map(o => o.s - GAP)), d: -1, k: KINDS[b.mine.kind].gives }); }
  /** Moves everything on by so many seconds, fewer than a third of one. Gives whether anything moved. */
  run(dt) {
    let any = false;
    for (const b of this.list) {
      if (!b.load.length || !this.done(b)) continue; const next = this.next(b), open = next && this.done(next), load = b.load.sort((p, r) => r.s - p.s), silo = b.to && this.siloOf(b);
      let end = open ? 1.9 : b.end; if (open) for (const o of next.load) if (o.s >= 0.5 || o.d === b.q) end = Math.min(end, 1 + o.s - GAP);
      for (let i = 0; i < load.length; i++) {
        const o = load[i]; let most = end; for (let j = 0; j < i; j++) if (load[j].d === o.d || load[j].s >= 0.5) most = Math.min(most, load[j].s - GAP);
        // where two ways meet they take turns
        let to = Math.min(most, o.s + SPEED * dt); if (o.s < 0.5 && to >= 0.5) { if (b.last === o.d && load.some(p => p.d !== o.d && p.s < 0.5 && p.s > 0.3)) to = 0.499; else b.last = o.d; }
        if (to > o.s + 1e-6) { o.s = to; any = true; }
      }
      if (open) while (load.length && load[0].s >= 1) { const o = load.shift(); next.load.push({ ...o, s: o.s - 1, d: b.q }); any = true; }
      while (silo && load.length && load[0].s >= b.end - 1e-3 && this.silos.done(silo) && silo.n < FULL && (!silo.n || silo.kind === load[0].k)) { this.silos.put(silo, load.shift().k); any = true; }
    }
    return any;
  }
  /** Every frame. dt can be a whole night. */
  update(dt, pos, sight) {
    if ((this.wait -= dt) < 0) { this.wait = 1; const high = this.list.map(b => this.level(b)); if (high.some(Boolean)) this.settle(); for (const b of this.list) { b.near = Math.hypot(b.x - pos.x, b.z - pos.z) < sight + b.long; if (b.group) b.group.visible = b.near; } }
    if (this.squares.size) RUBBER.map.offset.y = (RUBBER.map.offset.y + dt * SPEED) % 1; let moved = false; const n = Math.min(8000, Math.ceil(dt / 0.2)); for (let i = 0; i < n; i++) { if (!this.run(dt / n > 0.2 ? 0.2 : dt / n)) break; moved = true; } if (moved) this.carry();
  }
}
/** How far along a look the block of 4 by 4 metres around a thing is, or Infinity. */
function through(eye, look, o, high) {
  let near = 0, last = Infinity; const y = o.group.position.y;
  for (const [e, d, low, top] of [[eye.x, look.x, o.x - 2, o.x + 2], [eye.y, look.y, y, y + high], [eye.z, look.z, o.z - 2, o.z + 2]]) { const v = Math.abs(d) < 1e-6 ? 1e-6 : d, t = [(low - e) / v, (top - e) / v]; near = Math.max(near, Math.min(...t)); last = Math.min(last, Math.max(...t)); }
  return near <= last ? near : Infinity;
}
