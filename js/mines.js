// Mines for stone, iron, coal, copper and zinc, and sand pits: a timbered way into a rocky hump, with a big rock in front of it. The pickaxe breaks stones, ore or coal
// off that rock. A day after the last piece it is whole again, not bit by bit.
import * as THREE from 'three';
import { groundAt, join, lumpy, obstaclesNear, setPlaced } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { fuse } from './fuse.js';

export const MINE = { log: 6, plank: 4, stone: 8 };
/** The kinds of mines. gives: the kind of item that comes off the rock. tool: what it takes, if not a pickaxe. lies: what the rock is called, if it isn't one. */
export const KINDS = { stone: { name: 'Stone mine', gives: 'stone', what: 'Stone' }, iron: { name: 'Iron mine', gives: 'ore', what: 'Iron ore' }, coal: { name: 'Coal mine', gives: 'coal', what: 'Coal' }, copper: { name: 'Copper mine', gives: 'copperore', what: 'Copper ore' }, zinc: { name: 'Zinc mine', gives: 'zincore', what: 'Zinc ore' }, sand: { name: 'Sand pit', gives: 'sand', what: 'Sand', tool: 'shovel', lies: 'heap' } };
/** The tool that a kind of mine takes, and what its rock is called. */
export const mineTool = kind => KINDS[kind].tool ?? 'pickaxe', rockOf = kind => KINDS[kind].lies ?? 'rock';
/** How many stones the rock holds, how many blows one takes, and how many game minutes after the last one it is full again. */
export const MOST = 24, BELTED = 36, BLOWS = 3, REST = 1440;      // BELTED: how many with a conveyor belt
const DOOR = -0.5, ROCK = { x: 1.05, z: 1.05, r: 0.62 };      // DOOR: how far the way in is to the side, in the middle of a square of the grid, so that belts line up with it. Both seen from the front, which is along +z before turning
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), LOG = paint('#7a573a'), WOOD = paint('#c99a5f'), WALLS = [paint('#a39e93'), paint('#b3aea2')], DARK = new THREE.MeshBasicMaterial({ color: '#17120d' });
/** The colors of the hump, of the rock and of the lumps in it. */
const LOOKS = { stone: ['#8d897f', '#b3aea2'], iron: ['#80695c', '#7d7168', '#b8602f'], coal: ['#6f6d6b', '#6a6763', '#1f1e21'], copper: ['#7f7d6e', '#8a8578', '#3f9a83'], zinc: ['#7c7a84', '#77747d', '#9dbbe0'], sand: ['#c4a872', '#e4cf98'] }; for (const k in LOOKS) LOOKS[k] = LOOKS[k].map(paint);
const beam = new THREE.CylinderGeometry(0.095, 0.11, 1, 7), box = new THREE.BoxGeometry(1, 1, 1), mouth = new THREE.PlaneGeometry(1.05, 1.6);
const hump = join([[-1.05, 0.55, -0.85, 0.95, 1.3, 0.9, 2], [0.15, 0.75, -1.05, 1.1, 1.45, 0.85, 5], [1.2, 0.4, -0.8, 0.8, 1, 0.85, 9], [-0.75, 1.55, -0.45, 0.85, 0.55, 0.75, 12], [0.55, 0.2, -0.15, 0.7, 0.62, 0.6, 15]].map(([x, y, z, a, b, c, seed]) => {
  const g = lumpy(new THREE.IcosahedronGeometry(1, 1), 0.35, seed); g.scale(a, b, c); g.translate(x, y, z); return g;
}));
const rock = (() => { const g = lumpy(new THREE.IcosahedronGeometry(1, 1), 0.4, 21); g.scale(0.68, 0.72, 0.62); g.translate(0, 0.42, 0); return g; })();
/** The heap of a sand pit: wide, low and soft. */
const dune = (() => { const g = lumpy(new THREE.IcosahedronGeometry(1, 2), 0.12, 27); g.scale(0.78, 0.74, 0.74); g.translate(0, 0.06, 0); return g; })();

/** Lumps in the rock, where the ore or the coal is. */
const lumps = join([[0.42, 0.62, 0.38, 0.15], [-0.35, 0.5, 0.42, 0.13], [0.05, 0.95, 0.25, 0.14], [0.6, 0.3, 0, 0.13], [-0.1, 0.25, 0.58, 0.12], [-0.6, 0.45, -0.1, 0.14], [0.1, 0.6, -0.55, 0.15]].map(([x, y, z, r], i) => { const g = lumpy(new THREE.IcosahedronGeometry(1, 0), 0.3, 40 + i); g.scale(r, r * 0.8, r); g.translate(x, y, z); return g; }));

/** The pieces that are there are solid, the ones still needed are ghosts. The rock itself comes with the last piece. Gives the rock. */
function arrange(group, { log, plank, stone: walls = 0, kind }, ghost) {
  group.clear(); const done = log >= MINE.log && plank >= MINE.plank && walls >= MINE.stone;
  const put = (geo, mat, real) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.castShadow = m.receiveShadow = real; group.add(m); return m; };
  for (let i = 0; i < MINE.log; i++) {      // two frames, one behind the other
    const z = i < 3 ? 0.75 : 0.05, k = i % 3, m = put(beam, LOG, log > i);
    if (k < 2) { m.scale.y = 1.7; m.position.set(DOOR + (k ? 0.58 : -0.58), 0.85, z); } else { m.scale.y = 1.55; m.rotation.z = Math.PI / 2; m.position.set(DOOR, 1.75, z); }
  }
  for (let i = 0; i < MINE.plank; i++) { const m = put(box, WOOD, plank > i); m.scale.set(0.34, 0.05, 1.1); m.position.set(DOOR + (i - 1.5) * 0.36, 1.875, 0.42); }
  for (let i = 0; i < MINE.stone; i++) {      // a low wall at both sides of the way in, two stones long and two high
    const s = i & 1 ? 1 : -1, back = i >> 1 & 1, up = i >> 2, m = put(box, WALLS[(back + up) % 2], walls > i); m.scale.set(0.28 - up * 0.04, 0.24, 0.36); m.position.set(DOOR + s * 0.83, 0.12 + up * 0.24, 0.8 - back * 0.38 - up * 0.03); m.rotation.y = (i * 5 % 3 - 1) * 0.05;
  }
  const [cliff, stone, vein] = LOOKS[kind] ?? LOOKS.stone; put(hump, cliff, done); const big = new THREE.Group(); big.add(put(kind === 'sand' ? dune : rock, stone, done)); big.position.set(ROCK.x, 0, ROCK.z); if (done && vein) big.add(put(lumps, vein, true)); fuse(big); group.add(big);
  if (done) { const m = put(mouth, DARK, true); m.position.set(DOOR, 0.8, 0.2); }
  fuse(group); return big;
}
export function ghostMine() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, { log: 0, plank: 0 }, yes ? GHOST : BLOCKED); } } };
}
const point = (m, x, z) => ({ x: m.x + Math.cos(m.turn) * x + Math.sin(m.turn) * z, z: m.z - Math.sin(m.turn) * x + Math.cos(m.turn) * z });
/** Round things that stand for the hump: x, z and radius. */
const HULL = [[-1.15, -0.85, 0.75], [0.1, -1, 0.85], [1.2, -0.85, 0.7], [0.5, -0.2, 0.5], [DOOR, -0.1, 0.55]], POSTS = [-0.58, 0.58].map(s => [DOOR + s, 0.75, 0.12]), BODY = [[DOOR - 0.55, 0.75, 0.9], [DOOR, 0.6, 1], [DOOR + 0.55, 0.75, 0.9], [0.5, 0.2, 0.6]];

export class Mines {
  constructor(scene, saved) { this.scene = scene; this.list = []; this.reset(saved); }
  reset(saved) { for (const m of this.list) this.scene.remove(m.group); this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  /** stone: how many its walls have. In older games mines were made without, and those stay finished. stock: how many stones the rock has now. at: when the last one came off, in game minutes. kind: see KINDS. */
  make({ x, z, turn = 0, log = 0, plank = 0, stone = log >= MINE.log && plank >= MINE.plank ? MINE.stone : 0, stock = MOST, at = null, kind = 'stone' }) {
    const m = { x, z, turn, log, plank, stone, stock, at, kind, blows: 0, group: new THREE.Group() };
    m.group.position.set(x, groundAt(x, z), z); m.group.rotation.y = turn; this.dress(m); this.scene.add(m.group);
    return m;
  }
  save() { return this.list.map(({ x, z, turn, log, plank, stone, stock, at, kind }) => ({ x, z, turn, log, plank, stone, stock, at, kind })); }
  dress(m) { m.rock = arrange(m.group, m, GHOST); this.shape(m); }
  /** How big the rock is, from what is left of it. */
  size(m) { return 0.35 + 0.65 * Math.min(1, m.stock / this.most(m)); }
  /** How many pieces its rock can hold. belt: the finished conveyor belt that starts here, see silos.js. */
  most(m) { return m.belt ? BELTED : MOST; }
  /** A belt was finished or taken away: a whole rock stays whole. */
  widen(m) { if (m.belt ? m.stock === MOST : m.stock > MOST) m.stock = this.most(m); this.shape(m); this.settle(); }
  shape(m) { const s = this.done(m) ? this.size(m) : 1; m.rock.scale.setScalar(s); }
  settle() {
    setPlaced('mines', this.list.flatMap(m => [
      ...POSTS.slice(0, m.log).map(([x, z, r]) => ({ ...point(m, x, z), r, top: Infinity, mine: m })),
      ...(this.done(m) ? HULL.map(([x, z, r]) => ({ ...point(m, x, z), r, top: Infinity, mine: m })) : []),
      ...(this.done(m) ? [{ ...point(m, ROCK.x, ROCK.z), r: ROCK.r * this.size(m), top: 1.1 * this.size(m), mine: m }] : []),
    ]));
  }
  done(m) { return Object.keys(MINE).every(k => m[k] >= MINE[k]); }
  takes(m, kind) { return kind in MINE && m[kind] < MINE[kind]; }
  add(m, kind) { m[kind]++; this.dress(m); this.settle(); }
  left(m) { return `${KINDS[m.kind].name}: ${m.log} of ${MINE.log} logs, ${m.plank} of ${MINE.plank} planks, ${m.stone} of ${MINE.stone} stones`; }
  remove(m) { this.scene.remove(m.group); this.list.splice(this.list.indexOf(m), 1); this.settle(); return { log: m.log, plank: m.plank, stone: m.stone }; }
  lay(x, z, turn, kind) { this.list.push(this.make({ x, z, turn, kind })); }
  /** Why a piece of ground has to stay free: also a mine that isn't finished has its 4 by 4 squares. */
  keep({ x, z, hw, hl }) { return this.list.some(m => Math.abs(m.x - x) < 1.95 + hw && Math.abs(m.z - z) < 1.95 + hl) ? 'A mine is in the way' : null; }
  check(x, z, turn, things) {
    const no = this.keep({ x, z, hw: 2, hl: 2 }); if (no) return no;      // other mines only keep their squares, so that they can stand side by side
    const m = { x, z, turn }, steps = [-1.75, -0.9, 0, 0.9, 1.75], spots = steps.flatMap(a => steps.map(b => point(m, a, b)));
    if (groundAt(x, z) > 0.05) return 'You can only mine in the ground';
    return spots.some(p => obstaclesNear(p.x, p.z).some(o => !o.mine && !(o.pole && Math.max(Math.abs(o.x - x), Math.abs(o.z - z)) > 1.95) && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.45) || things.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.55)) ? 'Something is in the way' : null;
  }

  points(m) { return BODY.map(([x, z, y]) => ({ ...point(m, x, z), y })); }
  reach(pos) { return this.list.filter(m => this.points(m).some(p => Math.hypot(p.x - pos.x, p.z - pos.z) < 1.75)); }
  /** The way in: where it is dark, and the place in front of it where a conveyor belt comes out. off: how far to the side of the mine's middle, z: how far in front of it. */
  wayIn(m) { return { ...point(m, DOOR, 0.25), flat: true }; }
  outside(m, z = 1.5, off = DOOR) { const p = point(m, off, z); return [p.x, p.z]; }
  /** Whether a place is right in front of a finished mine's way in, where pieces may become a heap. */
  fronts({ x, z }, far = 0.8) { return this.list.some(m => { const [a, b] = this.outside(m, 2.6); return this.done(m) && Math.hypot(a - x, b - z) < far; }); }
  /** Where a piece that comes off the rock ends up: in front of the way in, outside of the mine's squares, or closer to it if something stands there. loose: what lies around, so that the pieces spread evenly from the middle. */
  landing(m, loose) {
    const { gives } = KINDS[m.kind], mid = point(m, DOOR, 2.6), n = loose.filter(o => o.kind === gives && Math.hypot(o.x - mid.x, o.z - mid.z) < 1.6).length, a = n * 2.4 + Math.random() * 0.4, far = Math.min(1.4, 0.13 * Math.sqrt(n + 0.3)), places = [[DOOR, 2.6], [DOOR, 1.9], [DOOR, 1.45]].map(([x, z]) => point(m, x + Math.sin(a) * far * (z > 2 ? 1 : Math.min(1, 0.4 / far)), z + Math.cos(a) * far * (z > 2 ? 1 : Math.min(1, 0.4 / far))));
    const free = p => !this.list.some(o => o !== m && Math.max(Math.abs(o.x - p.x), Math.abs(o.z - p.z)) < 2.05) && !obstaclesNear(p.x, p.z).some(o => !o.log && !o.pile && !o.heap && !o.belt && !(o.house && o.top < 0.5) && !(o.low > 1.5) && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.15);
    return { ...(places.find(free) ?? places[2]), turn: a };
  }
  /** The finished mine whose hump or rock hides a small thing on the ground, if any: nobody could pick it up there. */
  hides({ x, z }) {
    return this.list.find(m => { const a = x - m.x, b = z - m.z, c = Math.cos(m.turn), s = Math.sin(m.turn), u = a * c - b * s, v = a * s + b * c; return this.done(m) && Math.abs(u) < 1.95 && (v > -1.95 && v < 0.6 || Math.abs(u - DOOR) < 0.6 && v < 0.95 && v > 0 || Math.hypot(u - ROCK.x, v - ROCK.z) < ROCK.r); });
  }
  /** The rock in front of a finished mine. */
  rockAt(m) { return point(m, ROCK.x, ROCK.z); }
  rockPoints(m) { const p = this.rockAt(m); return [0.15, 0.4, 0.7].map(y => ({ ...p, y })); }
  nearRock(m, pos) { const p = this.rockAt(m); return this.done(m) && Math.hypot(p.x - pos.x, p.z - pos.z) < ROCK.r + 1.25; }
  rocks(pos) { return this.list.filter(m => this.nearRock(m, pos)); }
  /** One blow of the pickaxe. Gives what comes off, if anything. */
  strike(m, power = 1) {
    if (!m.stock || (m.blows += power) < BLOWS) return null;
    m.blows = 0; m.stock--; m.at = this.now ?? m.at; this.shape(m); this.settle(); return KINDS[m.kind].gives;
  }
  /** When the rock is full again, in game minutes, and whether that is only tomorrow. */
  next(m) { return (m.at ?? 0) + REST; }
  tomorrow(m) { return Math.floor(this.next(m) / 1440) > Math.floor((this.now ?? 0) / 1440); }
  clearings() { return this.list.flatMap(m => [{ x: m.x, z: m.z, wide: 2.6 }, { ...this.rockAt(m), wide: 1.8 }]); }
  /** Fills the rocks that have rested long enough by now, in game minutes. */
  update(now) {
    let grown = false; this.now = now;
    for (const m of this.list) {
      if (!this.done(m) || m.stock >= this.most(m) || m.at === null || m.at > now) { m.at = now; continue; }
      if (now >= this.next(m)) { m.stock = this.most(m); m.at = now; m.blows = 0; this.shape(m); grown = true; }
    }
    if (grown) this.settle();
  }
}
