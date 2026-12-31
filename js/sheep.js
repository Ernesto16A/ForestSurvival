// Sheep, bought at the market. One comes along with the player when told to, and otherwise grazes around the place where it was left.
// With shears its wool comes off. Then it is hungry, and once it has eaten wheat the wool grows back in a day. A sword makes meat of it. Its place is the middle of its body, and it faces +Z before turning.
import * as THREE from 'three';
import { TALL, groundAt, join, obstaclesAt, setPlaced } from './world.js';
import { fuse } from './fuse.js';
import { beside, GROWN, SOONER, tend } from './babies.js';
import { care, LITRES, SMELLS, thirsty } from './care.js';

export const SHEEP_PRICE = 80, SHEEP_WORTH = 30, LAMB_WORTH = 15;      // what one costs at the market, and what the market pays for one
/** How much wool one shearing gives, and how many game minutes it takes to grow back. */
export const FLEECE = 3, GROW = 1440;
/** How much meat one gives, and how much it stands: a stone sword takes one off with each hit, an iron one two and a steel one three. */
export const MEAT = 2, TOUGH = 3;
const PACE = { graze: 0.7, walk: 2.2, run: 7, turn: 3.4 }, WIDE = 0.38, NEAR = 1.9, LOST = 60, ROAM = 4.5, SEEN = 75, SMELL = 10;      // NEAR: how close it comes to the player. LOST: how far behind it gives up. ROAM: how far it strays from its place. SEEN: further away than this it stands still. SMELL: how far it goes for wheat
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), limit = (v, most) => Math.max(-most, Math.min(most, v));
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), WOOL = ['#f1ead9', '#e6dcc6', '#f4efe3', '#8b7966'].map(paint), SKIN = paint('#e3c3ab'), FACE = paint('#3b322e'), EYE = paint('#f7f2e6'), HOOF = paint('#26201d');
const lump = new THREE.IcosahedronGeometry(1, 1), leg = new THREE.CylinderGeometry(0.045, 0.036, 0.42, 6), hoof = new THREE.CylinderGeometry(0.04, 0.05, 0.06, 6), trunk = new THREE.CapsuleGeometry(0.19, 0.46, 3, 8), snout = new THREE.CylinderGeometry(0.062, 0.1, 0.27, 7), ear = new THREE.ConeGeometry(0.036, 0.14, 5);
trunk.rotateX(Math.PI / 2); leg.translate(0, -0.21, 0);
/** The lumps of its coat: place and size. */
const COAT = [[0, 0.72, 0.02, 0.32, 0.29, 0.42], [0, 0.73, 0.33, 0.27, 0.27, 0.24], [0, 0.74, -0.32, 0.29, 0.28, 0.26], [0.16, 0.79, 0.14, 0.2, 0.2, 0.24], [-0.16, 0.8, 0.06, 0.2, 0.2, 0.25], [0.13, 0.8, -0.2, 0.2, 0.21, 0.22], [-0.14, 0.78, -0.24, 0.2, 0.2, 0.22], [0, 0.88, 0.04, 0.2, 0.16, 0.34]];

function buildSheep(wool) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const part = (parent, geo, mat, x, y, z, w = 1, h = 1, l = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(w, h, l); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  part(body, trunk, SKIN, 0, 0.68, 0);
  const coat = COAT.map(([x, y, z, w, h, l]) => part(body, lump, wool, x, y, z, w, h, l));
  const neck = joint(body, 0, 0.8, 0.36); part(neck, lump, SKIN, 0, 0.04, 0.06, 0.12, 0.16, 0.13); const head = joint(neck, 0, 0.17, 0.17);
  part(head, lump, FACE, 0, 0, 0, 0.115, 0.12, 0.13); part(head, snout, FACE, 0, -0.045, 0.13).rotation.x = Math.PI / 2 + 0.35;
  for (const s of [-1, 1]) { const e = part(head, ear, FACE, s * 0.15, 0.02, -0.03); e.rotation.z = -s * 1.85; part(head, lump, EYE, s * 0.088, 0.03, 0.075, 0.02, 0.024, 0.022); }
  coat.push(part(head, lump, wool, 0, 0.1, -0.03, 0.12, 0.075, 0.12), part(neck, lump, wool, 0, 0.03, 0.02, 0.17, 0.19, 0.15));
  const tail = joint(body, 0, 0.76, -0.5); part(tail, lump, wool, 0, -0.06, -0.02, 0.06, 0.12, 0.06);
  const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([s, f]) => { const g = joint(body, s * 0.13, 0.47, f * 0.25); part(g, leg, FACE, 0, 0, 0); part(g, hoof, HOOF, 0, -0.44, 0.005); return g; });
  // Its skin is one shape for each part that moves, and so is its coat.
  for (const g of [body, neck, head, tail, ...legs]) fuse(g, coat);
  const coats = [body, neck, head, tail].map((g, i) => { const own = g.children.filter(m => coat.includes(m) || m.material === wool); for (const m of own) { m.updateMatrix(); m.full = m.scale.clone(); } g.remove(...own); const one = new THREE.Mesh(undefined, wool); one.castShadow = one.receiveShadow = true; g.add(one); return { one, own, i, grows: i < 3 }; });
  return { root, body, neck, head, tail, legs, coats };
}
/** The shape of its coat on one part of the body. step: how much wool there is, from 0 to 20. */
const fleeces = new Map(); function fleece({ own, i, grows }, step) {
  const key = i + ',' + (grows ? step : 20); if (!fleeces.has(key)) fleeces.set(key, join(own.map(m => { m.scale.copy(m.full); if (grows) m.scale.multiplyScalar(0.62 + 0.38 * step / 20); m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); }))); return fleeces.get(key);
}

export class Sheep {
  /** lost: called with how many sheep could not keep up. food: near(s, far, free) gives the closest wheat that free(it) allows as { x, z, r, it }, and eat(it) takes one from there, if it still can. */
  // What chickens have different, see chickens.js. layer: the name for what is in the way.
  get layer() { return 'sheep'; }
  get pace() { return PACE; }
  get wide() { return WIDE; }
  get tough() { return TOUGH; }
  build(coat) { return buildSheep(WOOL[coat % WOOL.length]); }
  // cub: what a baby is called. tall: how high the heart floats above one that is ready for a baby. broad: how far beside its mother a baby is born.
  get cub() { return 'lamb'; }
  get tall() { return 1.4; }
  get broad() { return 1; }
  /** Whether it is a baby that grows by itself, how far it is with that, from 0 to 1, and how big it is beside a grown one. */
  young(s) { return s.born !== null; }
  age(s) { return Math.max(0, Math.min(1, (this.minutes - s.born) / GROWN)); }
  size(s) { return this.young(s) ? 0.42 + 0.45 * this.age(s) : 1; }
  /** In how many game hours it is grown up. */
  growsIn(s) { return Math.max(1, Math.ceil((1 - this.age(s)) * GROWN / 60)); }
  /** Whether it eats once a day: here only a baby. A sheep eats after it was shorn. */
  daily(s) { return this.young(s); }
  get mothers() { return this.list; }
  dressed(coat, young) { const look = this.build(coat, young); if (young) look.head.scale.setScalar(1.28); return look; }
  /** Has a baby. */
  bear(m) { const p = beside(this, m, p => obstaclesAt(p.x, p.z).some(o => o.sheep !== m && Math.hypot(o.x - p.x, o.z - p.z) < o.r + this.wide * 0.5)), s = this.make({ ...p, turn: m.turn, coat: m.coat, ma: m, comes: m.comes, ...this.newborn() }); this.list.push(s); this.settle(); return s; }
  newborn() { return { born: this.minutes }; }
  /** It is grown up. */
  mature(s) { s.born = s.ma = null; s.hungry = false; this.scene.remove(s.group); s.look = this.dressed(s.coat, false); s.group = s.look.root; s.drawn = undefined; this.scene.add(s.group); this.show(s, 0); }
  constructor(scene, saved, lost, food) { this.scene = scene; this.pens = null; this.water = null; this.lost = lost; this.food = food; this.list = []; this.minutes = 0; this.reset(saved); }
  reset(saved) { this.loaded = true; for (const s of this.list) this.scene.remove(s.group); this.list = (saved ?? []).map(s => this.make(s)); (saved ?? []).forEach((o, i) => { this.list[i].ma = this.mothers[o.ma] ?? null; }); this.settle(); }
  /** home: the place it grazes around. shorn: when its wool came off, in game minutes, or null when it never did. hungry: whether it has to eat first, before the wool grows. comes: whether it goes with the player. drank and fed: when it last had water and food, see care.js. */
  make({ x, z, turn = 0, coat = 0, home = null, shorn = null, hungry = false, comes = false, hurt = 0, born = null, keen = false, due = null, ma = null, watered = null, fed = null }) {
    const look = this.dressed(coat, born !== null), s = { drank: watered, fed, born, keen, due, ma: ma?.group ? ma : null, x, z, turn, coat, home: home ?? { x, z }, shorn, hungry, comes, hurt, start: 0, look2: 0, v: 0, phase: 0, graze: 1, goal: null, wait: 1 + Math.abs(x * 7 + z) % 6, stuck: 0, free: 0, time: Math.abs(x * 3 + z) % 20, near: null, group: look.root, look };
    this.scene.add(s.group); this.show(s, 0); return s;
  }
  buy(x, z, turn) { const s = this.make({ x, z, turn, coat: this.list.length % 7 === 6 ? 3 : this.list.length % 3 }); this.list.push(s); this.settle(); return s; }
  remove(s) { this.scene.remove(s.group); this.list.splice(this.list.indexOf(s), 1); this.settle(); }
  /** Only those that stand still are in the way. */
  settle() { setPlaced(this.layer, this.list.filter(s => !s.comes && !s.goal).map(s => ({ x: s.x, z: s.z, r: this.wide - 0.02, top: TALL, cart: true, sheep: s }))); }
  reach(pos) { return this.list.filter(s => Math.hypot(s.x - pos.x, s.z - pos.z) < 2.4 && Math.abs(pos.y - s.group.position.y) < 1.5); }
  points(s) { const k = this.size(s); return [-0.25, 0.1, 0.45].map(d => ({ x: s.x + Math.sin(s.turn) * d * k, y: s.group.position.y + 0.72 * k, z: s.z + Math.cos(s.turn) * d * k })); }

  // ---------- wool ----------
  /** How much of its wool is there, from 0 to 1. */
  wool(s) { return s.hungry ? 0 : s.shorn === null ? 1 : Math.max(0, Math.min(1, (this.minutes - s.shorn) / GROW)); }
  ready(s) { return !this.young(s) && this.wool(s) >= 1; }
  /** Game hours until its wool is back. */
  hours(s) { return Math.max(1, Math.ceil((1 - this.wool(s)) * GROW / 60)); }
  shear(s) { s.shorn = this.minutes; s.hungry = true; s.look2 = 1; this.show(s, 0); return FLEECE; }
  /** It has eaten: now the wool grows. */
  feed(s) { s.hungry = false; s.fed = this.minutes; if (this.young(s)) s.born -= SOONER; else if (!this.daily(s)) s.shorn = this.minutes; s.graze = 1; s.time = 0; if (s.goal) { s.goal = null; this.settle(); } s.wait = 6; }
  drink(s) { s.drank = this.minutes; s.graze = 1; s.time = 0; s.goal = null; this.settle(); s.wait = 6; }
  /** A hit with a sword. Gives whether that was the last one: then the sheep is gone. */
  strike(s, power) { s.hurt += power; s.start = 1; s.graze = 0; s.time = 10; if (s.hurt < this.tough) return false; this.remove(s); return true; }
  /** Tells it to come along, or to stay where it is. */
  call(s) { s.comes = !s.comes; s.goal = s.way = null; s.stuck = s.free = 0; s.near = null; if (!s.comes) { s.home = { x: s.x, z: s.z }; s.wait = 3; s.v = 0; } this.settle(); for (const b of this.list) if (b.ma === s && b.comes !== s.comes) this.call(b); return s.comes; }      // its babies do the same

  // ---------- walking ----------
  /** One step towards a place, around what is in the way. Gives how far it still is. */
  go(s, gx, gz, top, dt, more) {
    if (!s.near || (s.age += dt) > 1 || Math.hypot(s.x - s.near.x, s.z - s.near.z) > 4) { s.age = 0; s.near = { x: s.x, z: s.z, list: obstaclesAt(s.x, s.z).filter(o => o.sheep !== s && !(s.goal?.led && o.sheep) && !((o.top ?? 9) < 0.35) && !((o.low ?? 0) > 1) && Math.hypot(o.x - s.x, o.z - s.z) < 11 + o.r && !(s.goal?.it && Math.hypot(o.x - s.goal.x, o.z - s.goal.z) < 0.5)) }; }
    const round = s.free > 0 ? s.near.list.filter(o => o.house && Math.hypot(o.x - gx, o.z - gz) > 1.5) : [...s.near.list, ...more], dist = Math.hypot(gx - s.x, gz - s.z), way = Math.atan2(gx - s.x, gz - s.z), reach = Math.min(top > 3 ? 4 : 2, dist + 0.2);
    const clear = a => { const sn = Math.sin(a), cs = Math.cos(a); let least = reach; for (const o of round) { const ox = o.x - s.x, oz = o.z - s.z, l = ox * sn + oz * cs, w = Math.abs(ox * cs - oz * sn); if (l > 0 && l < least + o.r && w < o.r + this.wide + 0.06) least = Math.min(least, Math.max(0, l - o.r - this.wide)); } return least; };
    let best = way, most = -Infinity, open = reach; for (let i = 0; i <= 9; i++) for (const k of i ? [-1, 1] : [1]) { const a = way + k * i * 0.28, c = clear(a), worth = c / reach * 3 - i * 0.2 - (s.side && i && k !== s.side ? 0.35 : 0); if (worth > most) { most = worth; best = a; open = c; s.pick = i ? k : 0; } }
    s.side = s.pick || (clear(way) >= reach ? 0 : s.side); const off = wrap(best - s.turn); s.turn += limit(off, this.pace.turn * (1 + top * 0.12) * dt);
    s.v += (top * Math.max(0.25, Math.min(1, open)) * Math.max(0.05, Math.cos(off)) - s.v) * (1 - Math.exp(-5 * dt)); const x = s.x, z = s.z; s.x += Math.sin(s.turn) * s.v * dt; s.z += Math.cos(s.turn) * s.v * dt;
    for (const o of round) { const dx = s.x - o.x, dz = s.z - o.z, d = Math.hypot(dx, dz) || 1e-3, deep = o.r + this.wide - d; if (deep > 0) { s.x += dx / d * deep; s.z += dz / d * deep; } }
    s.stuck = Math.hypot(s.x - x, s.z - z) < top * dt * 0.2 ? s.stuck + dt : Math.max(0, s.stuck - dt * 0.5); s.free = Math.max(0, s.free - dt); return dist;
  }
  rest(s, dt) { s.v *= Math.exp(-9 * dt); if (s.v < 0.02) s.v = 0; }
  /** Behind the player. How fast depends on how far. */
  follow(s, i, dt, pos, more) {
    const far = Math.hypot(pos.x - s.x, pos.z - s.z), near = NEAR + i * 0.35; if (far < near + (s.v ? 0 : 0.7)) { s.stuck = 0; return this.rest(s, dt); }
    if (!s.way || (s.old -= dt) <= 0) { s.old = 0.4; const p = this.pens ? this.pens.route(s, pos) : pos; s.way = p === pos ? 'straight' : p ?? 'shut'; }      // through an open gate, if there is a fence
    if (s.way === 'shut') { s.stuck = 0; return this.rest(s, dt); } const to = s.way.x === undefined ? pos : s.way;
    this.go(s, to.x, to.z, far > 9 ? this.pace.run : Math.min(this.pace.run, this.pace.walk + Math.max(0, far - near - 0.6) * 1.1), dt, more);
    if (s.stuck > 4 && (far > 7 || to !== pos)) { s.stuck = 0; s.free = 2.5; }      // really stuck: it is let through
  }
  /** Now and then a few steps to another place close by. */
  stray(s, dt, more) {
    const to = this.lead?.(s) ?? null; if (to) {      // a chicken that goes in or out through the hatch of its coop, see barns.js
      if (!s.goal?.led) { s.goal = { led: true }; s.near = null; s.stuck = 0; this.settle(); } this.go(s, to.x, to.z, this.pace.graze * 2, dt, []); if (s.stuck > 3) { s.stuck = 0; s.free = 2; } return;
    }
    if (s.goal?.led) { s.goal = null; s.stuck = s.wait = 0; s.near = null; this.settle(); }      // on with it, others want to come through
    const dry = !!this.water && thirsty(this, s); if ((s.hungry || dry) && !s.goal?.it && (s.look2 -= dt) <= 0) { s.look2 = 1.5; const free = it => !this.pens?.crosses(s, it), w = s.hungry && this.food?.near(s, SMELL, free) || dry && this.water.spring(s, SMELLS, free); if (w) { s.goal = w; s.near = null; s.stuck = 0; this.settle(); } }
    if (s.goal?.it) {
      const w = s.goal, far = Math.hypot(w.x - s.x, w.z - s.z); if (far < w.r + this.wide + 0.35) { if (w.wet ? this.water.sip(w.it, LITRES) : this.food.eat(w.it)) w.wet ? this.drink(s) : this.feed(s); else { s.goal = null; this.settle(); } return; }
      this.go(s, w.x, w.z, this.pace.graze * 2, dt, more.filter(o => Math.hypot(o.x - w.x, o.z - w.z) > 0.1)); if (s.stuck > 2.5) { s.goal = null; s.stuck = 0; s.look2 = 8; this.settle(); } return;
    }
    if (Math.hypot(more[0].x - s.x, more[0].z - s.z) < 2.4) { if (s.goal) { s.goal = null; this.settle(); } s.wait = Math.max(s.wait, 1.5); return this.rest(s, dt); }      // it waits for the player who comes up to it
    if (!s.goal) {
      this.rest(s, dt); if (s.v || (s.wait -= dt) > 0) return; s.wait = 5 + Math.random() * 14; const mum = s.ma && this.mothers.includes(s.ma); if (mum) s.home = { x: s.ma.x, z: s.ma.z };
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (mum ? 2 : ROAM), goal = { x: s.home.x + Math.sin(a) * r, z: s.home.z + Math.cos(a) * r }; if (obstaclesAt(goal.x, goal.z).some(o => o.sheep !== s && Math.hypot(o.x - goal.x, o.z - goal.z) < o.r + this.wide + 0.15) || this.pens?.crosses(s, goal)) return;
      s.goal = goal; s.near = null; s.stuck = 0; this.settle(); return;
    }
    if (this.go(s, s.goal.x, s.goal.z, this.pace.graze, dt, more) < 0.3 || s.stuck > 1.5) { s.goal = null; s.stuck = 0; this.settle(); }
  }
  /** pos: where the player is, also in a vehicle. */
  update(dt, minutes, pos, far) {
    care(this, minutes); let left = 0, row = 0; const flock = this.list.filter(s => s.comes || s.goal);
    for (const s of this.list) {
      const near = Math.hypot(s.x - pos.x, s.z - pos.z);
      if (s.comes && near > LOST) { this.call(s); left++; }
      if (dt && (s.comes || near < SEEN || s.hungry || this.water?.list.length && thirsty(this, s))) { const more = [{ x: pos.x, z: pos.z, r: s.comes ? 0.7 : 0.35 }, ...flock.filter(o => o !== s && Math.abs(o.x - s.x) < 4 && Math.abs(o.z - s.z) < 4).map(o => ({ x: o.x, z: o.z, r: 0.3 }))]; if (s.comes) this.follow(s, row++, dt, pos, more); else this.stray(s, dt, more); }
      s.group.visible = near < far; if (s.group.visible) this.show(s, dt);
    }
    if (left) this.lost?.(left); tend(this, minutes, dt);
  }
  /** Moves its body: legs, neck, tail and coat. */
  show(s, dt) {
    const L = s.look, y = groundAt(s.x, s.z), k = dt ? 1 - Math.exp(-5 * dt) : 1, speed = Math.abs(s.v), go = Math.min(1, speed / 0.6), up = this.young(s) ? 1 : this.wool(s), size = this.size(s); s.time += dt; s.group.scale.setScalar(size);
    s.group.position.set(s.x, dt ? s.group.position.y + (y - s.group.position.y) * (1 - Math.exp(-12 * dt)) : y, s.z); s.group.rotation.y = s.turn;
    const long = (0.75 + speed * 0.2) * size; s.phase += s.v / long * dt; const swing = Math.min(0.75, 0.28 + speed * 0.09) * go, runs = speed > 3.2;
    L.legs.forEach((g, i) => { g.rotation.x = -Math.sin((s.phase + (runs ? [0, 0.12, 0.5, 0.62] : [0, 0.5, 0.5, 0])[i]) * Math.PI * 2) * swing; });
    L.body.position.y = go * Math.abs(Math.sin(s.phase * Math.PI * 2)) * (runs ? 0.07 : 0.015) + Math.sin(s.start * Math.PI) * 0.16; s.start = Math.max(0, s.start - dt * 3.5); L.body.rotation.x = runs ? Math.sin(s.phase * Math.PI * 2) * 0.07 : 0;
    s.graze += ((!speed && !s.comes && s.time % 15 < 10 ? 1 : 0) - s.graze) * k; L.neck.rotation.x = s.graze * 1.45 + (s.graze > 0.6 ? Math.sin(s.time * 4) * 0.03 : 0); L.head.rotation.x = -s.graze * 0.75; L.neck.rotation.y = speed ? 0 : Math.sin(s.time * 0.37) * 0.25; L.tail.rotation.z = Math.sin(s.time * 2.3) * 0.2 * (1 + Math.sin(s.time * 0.51));
    const step = Math.round(up * 20); if (s.drawn !== step) { s.drawn = step; for (const c of L.coats) { c.one.visible = step > 0 || !c.grows; c.one.geometry = fleece(c, step); } }
  }
  clearings() { return this.list.map(s => ({ x: s.x, z: s.z, wide: 0.8 })); }
  save() { return this.list.map(({ x, z, turn, coat, home, shorn, hungry, comes, hurt }) => ({ x, z, turn, coat, home, ...(shorn !== null && { shorn }), ...(hungry && { hungry }), ...(comes && { comes }), ...(hurt && { hurt }) })).map((o, i) => { const { born, keen, due, ma, drank, fed } = this.list[i], m = this.mothers.indexOf(ma); return { ...o, ...(born !== null && { born }), ...(drank !== null && { watered: drank }), ...(fed !== null && { fed }), ...(keen && { keen }), ...(due !== null && { due }), ...(m >= 0 && { ma: m }) }; }); }
}
/** For readying the shaders at the start. */
export const sheepModel = () => { const { root, coats } = buildSheep(WOOL[0]); for (const c of coats) c.one.geometry = fleece(c, 20); return root; };
