// Factories: a workshop with a saw-tooth roof and a chimney, and a workbench along its front. Iron and steel bars and planks are laid on the
// bench by hand, see tops.js. Its menu makes parts of a truck out of them, see PARTS, one after the other. Each takes a while and
// then drops beside the bench.
import * as THREE from 'three';
import { groundAt, obstaclesNear, setPlaced } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { Tops } from './tops.js';

export const FACTORY = { log: 4, plank: 12, stone: 8, iron: 2 };
/** What can be made there. */
export const PARTS = [{ makes: 'beam', from: { steel: 1 } }, { makes: 'engine', from: { iron: 4 } }, { makes: 'wheel', from: { iron: 1, plank: 1 } }, { makes: 'panel', from: { iron: 1 } }, { makes: 'tank', from: { iron: 2 } }, { makes: 'hitch', from: { iron: 1 } }];
/** What parts are made out of. */
export const RAW = [...new Set(PARTS.flatMap(r => Object.keys(r.from)))];
/** How long a part takes, in seconds. */
export const TIME = 8;
const WALL = 2.2, HALF = 1.75, BACK = -1.75, FRONT = 0.75, TOOTH = 0.7, HIGH = 0.9, AT = 1.12, PUFFS = 6;      // the building goes from BACK to FRONT, along +z before turning, and the bench is AT that far ahead
const BENCH = { name: 'workbench', wide: 0.36, long: 1.3, mid: 0, high: HIGH, base: HIGH, room: 24, logs: 2, planks: 1, miss: 0.35, turn: Math.PI / 2 };
const SPOTS = [-1.2, -0.6, 0, 0.6, 1.2];
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), LOG = paint('#7a573a'), WOOD = paint('#c99a5f'), DARKER = paint('#b98a58'), ROOF = paint('#b8432c'), STEEL = paint('#565f66'), PANE = new THREE.MeshLambertMaterial({ color: '#cfeaf2', emissive: '#5f7f88', emissiveIntensity: 0.35 }), STONES = ['#a39e93', '#b3aea2', '#948f85', '#aaa498'].map(paint);
const SHEER = new THREE.MeshLambertMaterial({ color: '#c9a98a', transparent: true, opacity: 0.16, depthWrite: false }), DARK = new THREE.MeshBasicMaterial({ color: '#17120d' }), EMBER = new THREE.MeshBasicMaterial({ color: '#c8481a', toneMapped: false });
const box = new THREE.BoxGeometry(1, 1, 1), post = new THREE.CylinderGeometry(0.1, 0.12, 1, 7), ring = new THREE.CylinderGeometry(0.27, 0.29, 0.49, 8);
const puff = new THREE.IcosahedronGeometry(0.2, 0), smoke = new THREE.MeshLambertMaterial({ color: '#8d8a86', transparent: true, opacity: 0.4, depthWrite: false, flatShading: true });
/** The wall under one tooth of the roof, which is steep on the left and slopes down to the right. */
const tooth = (() => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [HALF, 0], [0, TOOTH]].map(p => new THREE.Vector2(...p))), { depth: FRONT - BACK - 0.1, bevelEnabled: false }); g.translate(0, 0, BACK + 0.05); return g; })();
const CHIMNEY = [1.15, -1.2], SLOPE = Math.atan2(TOOTH, HALF);

/** The pieces that are there are solid, the ones still needed are ghosts. Gives the walls and the roof, and the press that goes up and down. */
function arrange(group, { log, plank, stone, iron }, ghost) {
  group.clear(); const cover = [], press = new THREE.Group();
  const put = (geo, mat, real, w, h, l, x, y, z, parent = group) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.scale.set(w, h, l); m.position.set(x, y, z); m.castShadow = m.receiveShadow = real; parent.add(m); if (real && parent === group && y > HIGH) cover.push(m); return m; };
  /** A wall of upright boards. */
  const wall = (real, wide, high, x, y, z, side) => { const n = Math.round(wide / 0.44); for (let i = 0; i < n; i++) { const d = (i - (n - 1) / 2) * wide / n; put(box, i & 1 ? WOOD : DARKER, real, side ? 0.07 : wide / n - 0.015, high, side ? wide / n - 0.015 : 0.07, side ? x : x + d, y, side ? z + d : z); } };
  for (let i = 0; i < FACTORY.log; i++) put(post, LOG, log > i, 1, WALL, 1, i & 1 ? HALF : -HALF, WALL / 2, i < 2 ? FRONT : BACK);
  // Two planks are the top of the bench, five the walls, one is above the opening, and four the roof.
  for (let i = 0; i < 2; i++) { put(box, WOOD, plank > i, 2.8, 0.07, 0.385, 0, HIGH - 0.035, AT + (i ? -0.2 : 0.2)); for (const x of [-1.25, 1.25]) put(box, DARKER, plank > i, 0.1, HIGH - 0.07, 0.1, x, (HIGH - 0.07) / 2, AT + (i ? -0.28 : 0.28)); }
  wall(plank > 2, FRONT - BACK, WALL, -HALF, WALL / 2, (FRONT + BACK) / 2, true); wall(plank > 3, FRONT - BACK, WALL, HALF, WALL / 2, (FRONT + BACK) / 2, true);
  wall(plank > 4, HALF, WALL, -HALF / 2, WALL / 2, BACK); wall(plank > 5, HALF, WALL, HALF / 2, WALL / 2, BACK);
  wall(plank > 6, HALF * 2, HIGH, 0, HIGH / 2, FRONT); put(box, DARKER, plank > 7, HALF * 2, 0.34, 0.09, 0, WALL - 0.17, FRONT);
  for (const s of [-1, 1]) put(box, WOOD, plank > 7, 0.4, WALL - HIGH, 0.07, s * (HALF - 0.2), (WALL + HIGH) / 2, FRONT);
  for (let i = 0; i < 2; i++) {
    const x = (i - 1) * HALF, real = plank > 8 + i * 2; put(tooth, WOOD, real, 1, 1, 1, x, WALL, 0); put(box, PANE, real, 0.03, TOOTH - 0.2, FRONT - BACK - 0.5, x - 0.02, WALL + TOOTH / 2 - 0.03, (FRONT + BACK) / 2);
    const top = put(box, ROOF, plank > 9 + i * 2, Math.hypot(HALF, TOOTH) + 0.12, 0.06, FRONT - BACK + 0.4, x + HALF / 2, WALL + TOOTH / 2 + 0.05, (FRONT + BACK) / 2 + 0.08); top.rotation.z = -SLOPE;
  }
  for (let i = 0; i < FACTORY.stone; i++) put(ring, STONES[i % 4], stone > i, 1 - i * 0.02, 1, 1 - i * 0.02, CHIMNEY[0], 0.25 + i * 0.5, CHIMNEY[1]).rotation.y = i * 0.4;
  // The press: a head on a rod that comes down on an anvil, behind the opening.
  put(box, STEEL, iron > 0, 0.7, 0.2, 0.4, 0, HIGH + 0.06, 0.35); put(box, STEEL, iron > 1, 0.46, 0.24, 0.32, 0, 0, 0, press); put(box, STEEL, iron > 1, 0.12, 0.7, 0.12, 0, 0.4, 0, press);
  press.position.set(0, HIGH + 0.62, 0.35); group.add(press);
  return { cover, press };
}
export function ghostFactory() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, { log: 0, plank: 0, stone: 0, iron: 0 }, yes ? GHOST : BLOCKED); } } };
}
/** A point of one in the world. side: along the bench, ahead: towards its front. */
const point = (f, side, ahead = 0) => ({ x: f.x + Math.cos(f.turn) * side + Math.sin(f.turn) * ahead, z: f.z - Math.sin(f.turn) * side + Math.cos(f.turn) * ahead });
const own = (f, p) => { const dx = p.x - f.x, dz = p.z - f.z; return { side: dx * Math.cos(f.turn) - dz * Math.sin(f.turn), ahead: dx * Math.sin(f.turn) + dz * Math.cos(f.turn), y: p.y - f.group.position.y }; };

export class Factories extends Tops {
  constructor(scene, saved, calm) { super(BENCH); this.scene = scene; this.calm = calm; this.list = []; this.reset(saved); }
  reset(saved) { for (const f of this.list) this.scene.remove(f.group); this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  /** jobs: what is being made, the first one now and the others after it. t: for how many seconds already. */
  make({ x, z, turn = 0, log = 0, plank = 0, stone = 0, iron = 0, load = [], jobs = [], t = 0 }) {
    const f = { x, z, turn, log, plank, stone, iron, load: load.map(it => ({ ...it })), jobs: jobs.filter(k => PARTS.some(r => r.makes === k)), t, size: 0, sheer: false, group: new THREE.Group(), walls: new THREE.Group(), body: new THREE.Group(), puffs: new THREE.Group() };
    for (let i = 0; i < PUFFS; i++) f.puffs.add(new THREE.Mesh(puff, smoke)); f.puffs.position.set(CHIMNEY[0], 4.1, CHIMNEY[1]); f.puffs.visible = false;
    f.glow = new THREE.Mesh(box, DARK); f.glow.scale.set(HALF * 2 - 0.1, WALL - 0.04, 0.04); f.glow.position.set(0, WALL / 2, 0.05);
    f.body.position.z = AT; f.body.rotation.y = BENCH.turn; f.group.add(f.walls, f.body, f.puffs, f.glow); f.group.position.set(x, groundAt(x, z), z); f.group.rotation.y = turn; this.dress(f); this.scene.add(f.group);
    return f;
  }
  dress(f) { Object.assign(f, arrange(f.walls, f, GHOST)); f.sheer = false; f.glow.visible = this.done(f); this.heap(f); }
  settle() {
    setPlaced('factories', this.list.filter(f => f.log + f.plank + f.stone + f.iron).flatMap(f => [
      ...[-1.35, -0.45, 0.45, 1.35].flatMap(a => [-1.35, -0.5, 0.35].map(b => ({ ...point(f, a, b), r: 0.52, top: Infinity }))),
      ...SPOTS.map(d => ({ ...point(f, d, AT), r: 0.36, top: HIGH })),
    ]));
  }
  /** The middle of the bench is ahead of the middle of the building. */
  place(f, side, along) { const b = point(f, 0, AT); return super.place({ ...f, x: b.x, z: b.z }, side, along); }
  spot(kind, camera, pos, turn) {
    for (const f of this.reach(pos)) {      // the same search as for other tops, around the bench
      if (!this.done(f)) continue; const b = point(f, 0, AT), at = { x: b.x, z: b.z, turn: f.turn, load: f.load, group: f.group }, one = Object.assign(Object.create(Tops.prototype), { top: BENCH, reach: () => [at], done: () => true });
      const s = one.spot(kind, camera, pos, turn); if (s) return { ...s, on: this, holder: f, problem: RAW.includes(kind) ? s.problem : 'Only iron bars, steel bars and planks go on the workbench' };
    }
    return null;
  }
  done(f) { return Object.keys(FACTORY).every(k => f[k] >= FACTORY[k]); }
  takes(f, kind) { return kind in FACTORY && f[kind] < FACTORY[kind]; }
  add(f, kind) { f[kind]++; this.dress(f); this.settle(); }
  points(f) { return this.done(f) ? SPOTS.map(d => ({ ...point(f, d, AT), y: f.group.position.y + 0.85 })) : [-1.4, -0.7, 0, 0.7, 1.4].flatMap(a => [BACK, 0, AT].flatMap(b => [0.6, 1.4].map(y => ({ ...point(f, a, b), y: f.group.position.y + y })))); }
  /** A finished one is used at its bench, an unfinished one from all around. */
  reach(pos) { return this.list.filter(f => this.done(f) ? SPOTS.some(d => { const p = point(f, d, AT); return Math.hypot(p.x - pos.x, p.z - pos.z) < 1.7; }) : (p => Math.hypot(Math.max(0, Math.abs(p.side) - HALF), Math.max(0, p.ahead - AT, BACK - p.ahead)) < 1.5)(own(f, { ...pos, y: 0 }))); }
  check(x, z, turn, things) {
    const f = { x, z, turn }, spots = [-1.6, -0.8, 0, 0.8, 1.6].flatMap(a => [-1.6, -0.8, 0, 0.8, 1.5].map(b => point(f, a, b)));
    return spots.some(p => obstaclesNear(p.x, p.z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.45) || things.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.5)) ? 'Something is in the way' : null;
  }
  lay(x, z, turn) { this.list.push(this.make({ x, z, turn })); }
  left(f) { return `Small iron factory: ${f.log} of ${FACTORY.log} logs, ${f.plank} of ${FACTORY.plank} planks, ${f.stone} of ${FACTORY.stone} stones, ${f.iron} of ${FACTORY.iron} iron bars`; }
  remove(f) { this.scene.remove(f.group); this.list.splice(this.list.indexOf(f), 1); this.settle(); return { log: f.log, plank: f.plank, stone: f.stone, iron: f.iron }; }
  // ---------- making parts ----------
  /** Starts on a part, or puts it in line. What it takes comes off the bench. */
  start(f, r) { for (const kind in r.from) for (let n = 0; n < r.from[kind]; n++) this.off(f, f.load.findLast(it => it.kind === kind)); f.jobs.push(r.makes); }
  /** Seconds until the part that is being made is ready. */
  wait(f) { return Math.ceil(TIME - f.t); }
  /** Where parts can drop: to both sides of the bench, then in front of where the player stands. */
  drops(f) { return [[2.5, 1.5], [-2.5, 1.5], [2.5, 2.6], [-2.5, 2.6], [1.3, 3.1], [-1.3, 3.1], [0, 3.6]].map(([a, b]) => ({ ...point(f, a, b), turn: f.turn })); }
  /** made(factory, kind): called when a part is ready. */
  update(dt, time, pos, far, made) {
    for (const f of this.list) {
      const on = f.jobs.length > 0; f.size += ((on ? 1 : 0) - f.size) * (1 - Math.exp(-2.5 * dt)); f.glow.material = f.size > 0.3 ? EMBER : DARK;
      if (on && (f.t += dt) >= TIME) { f.t = 0; made(f, f.jobs.shift()); }
      f.group.visible = Math.hypot(f.x - pos.x, f.z - pos.z) < far; f.puffs.visible = f.size > 0.03; if (!f.group.visible) continue;
      const beat = this.calm ? 0.5 + 0.5 * Math.sin(time * 1.5) : Math.min(1, Math.abs(Math.sin(time * 2.6)) * 1.5); f.press.position.y = HIGH + 0.62 - f.size * (1 - beat) * 0.33;
      if (f.puffs.visible) f.puffs.children.forEach((m, i) => { const u = (time * (this.calm ? 0.06 : 0.17) + i / PUFFS) % 1; m.position.set(Math.sin(i * 5 + u * 2) * 0.1 + u * 0.4, u * 2.2, Math.cos(i * 3 + u * 2) * 0.1); m.scale.setScalar(f.size * (0.35 + u * 1.2) * Math.min(1, (1 - u) * 4)); m.rotation.y = u * 2 + i; });
    }
  }
  /** Makes the walls and the roof see-through while they are between the camera and the player. */
  clear(eye, to) {
    for (const f of this.list) {
      const a = own(f, eye), b = own(f, to); let sheer = false;
      if (Math.hypot(a.side, a.ahead) < 16) for (let i = 0; i <= 24 && !sheer; i++) { const t = i / 24, p = k => a[k] + (b[k] - a[k]) * t; sheer = Math.abs(p('side')) < HALF + 0.15 && p('ahead') > BACK - 0.15 && p('ahead') < FRONT + 0.15 && p('y') < WALL + TOOTH; }
      if (sheer !== f.sheer) { f.sheer = sheer; f.glow.visible = !sheer && this.done(f); f.cover.concat(f.walls.children.filter(m => m.isMesh && m.material !== GHOST && !f.cover.includes(m) && m.position.z < FRONT + 0.1)).forEach(m => { m.userData.own ??= m.material; m.material = sheer ? SHEER : m.userData.own; }); }
    }
  }
  clearings() { return this.list.flatMap(f => [{ x: f.x, z: f.z, wide: 2.6 }, { ...point(f, 0, 2), wide: 2 }]); }
  save() { return this.list.map(({ x, z, turn, log, plank, stone, iron, load, jobs, t }) => ({ x, z, turn, log, plank, stone, iron, load, jobs, t })); }
}
