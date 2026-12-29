// Horses, bought at the market. The player rides one to a finished horse cart, and close to it the horse steps between the shafts by
// itself. Otherwise it waits where it was left and grazes. Its place is the middle of its body, and it faces +Z before turning.
import * as THREE from 'three';
import { TALL, groundAt, obstaclesAt, obstaclesNear, setPlaced } from './world.js';
import { harnessAt } from './wagon.js';
import { beside, tend } from './babies.js';
import { care, LITRES, SMELLS, thirsty } from './care.js';
import { Sheep } from './sheep.js';

export const HORSE_PRICE = 80, HORSE_WORTH = 60;      // what one costs at the market, and what the market pays for one
/** Riding, in metres a second, and how fast it turns: at a trot, and at a gallop. */
const RIDE = { trot: 5, gallop: 11, turn: 3.2, wide: 1.7 }, NEAR = 5;      // NEAR: how close to its place at a cart a horse has to be to be harnessed
const GO = { walk: 1.9, trot: 5.4, turn: 2.6 }, WIDE = 0.42, SEEN = 75, SMELL = 14, STOOP = 3.5;      // SEEN: further from the player than this it goes straight, whatever is in the way. SMELL: how far it goes for a carrot. STOOP: how far one in a cart or under a rider reaches
const COATS = ['#8a4f2c', '#5d3a24', '#a9753f', '#8d8378'], wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), limit = (v, most) => Math.max(-most, Math.min(most, v));
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), coats = COATS.map(paint), HAIR = paint('#2b1c14'), HOOF = paint('#33261d'), SOCK = paint('#d9c8ab'), LEATHER = paint('#5a3318'), EYE = paint('#17100c');
const box = new THREE.BoxGeometry(1, 1, 1), barrel = new THREE.CapsuleGeometry(0.29, 0.72, 3, 9), ball = new THREE.IcosahedronGeometry(1, 1), ear = new THREE.ConeGeometry(0.045, 0.15, 5), ring = new THREE.TorusGeometry(1, 0.09, 5, 14);
const tube = (top, low, long, sides = 7) => new THREE.CylinderGeometry(top, low, long, sides), G = { neck: tube(0.115, 0.2, 0.66), head: tube(0.072, 0.128, 0.46), thigh: tube(0.125, 0.07, 0.5), shin: tube(0.058, 0.045, 0.42), hoof: tube(0.055, 0.08, 0.09), tail: tube(0.03, 0.085, 0.62, 6) };
barrel.rotateX(Math.PI / 2);

function buildHorse(coat) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const part = (parent, geo, mat, x, y, z, w = 1, h = 1, l = 1, tilt = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(w, h, l); m.rotation.x = tilt; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  part(body, barrel, coat, 0, 1.13, 0, 0.95, 1, 1); part(body, ball, coat, 0, 1.18, -0.44, 0.3, 0.32, 0.36); part(body, ball, coat, 0, 1.13, 0.46, 0.27, 0.33, 0.3);
  const neck = joint(body, 0, 1.24, 0.56); part(neck, G.neck, coat, 0, 0.27, 0); part(neck, box, HAIR, 0, 0.32, -0.15, 0.06, 0.62, 0.12, 0.06);
  const head = joint(neck, 0, 0.58, 0.02); part(head, ball, coat, 0, 0.02, 0.02, 0.125, 0.14, 0.15); part(head, G.head, coat, 0, -0.06, 0.24, 1, 1, 1.15, Math.PI / 2 + 0.42).rotation.set(-Math.PI / 2 + 0.36, 0, 0); part(head, box, SOCK, 0, -0.135, 0.455, 0.125, 0.115, 0.07, 0.36);
  for (const s of [-1, 1]) { part(head, ear, coat, s * 0.07, 0.19, -0.02); part(head, ball, EYE, s * 0.112, 0.03, 0.12, 0.02, 0.028, 0.028); }
  part(head, box, HAIR, 0, 0.13, 0.08, 0.07, 0.1, 0.12, 0.5);
  const tail = joint(body, 0, 1.33, -0.76); part(tail, G.tail, HAIR, 0, -0.3, -0.03);
  const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([s, f]) => {
    const leg = joint(body, s * 0.165, 0.99, f > 0 ? 0.46 : -0.5); part(leg, G.thigh, coat, 0, -0.18, 0, 1, 1, f > 0 ? 1 : 1.3); const shin = joint(leg, 0, -0.44, 0);
    part(shin, G.shin, s * f > 0 ? SOCK : coat, 0, -0.22, 0); part(shin, G.hoof, HOOF, 0, -0.47, 0.012); return { leg, shin, s, f };
  });
  const gear = joint(body, 0, 0, 0); part(gear, ring, LEATHER, 0, 1.14, 0.56, 0.285, 0.36, 0.7, 0.38); const saddle = joint(body, 0, 0, 0); part(saddle, ring, LEATHER, 0, 1.13, 0.05, 0.29, 0.305, 0.5); part(saddle, box, LEATHER, 0, 1.43, 0.05, 0.3, 0.05, 0.22);
  const bridle = joint(head, 0, 0, 0); part(bridle, ring, LEATHER, 0, -0.085, 0.31, 0.112, 0.112, 0.16, 0.36);
  return { root, body, neck, head, tail, legs, gear: [gear], tack: [saddle, bridle] };
}
/** When each leg sets off, as a part of the whole step: walking, trotting and galloping. In the order of the legs: front left and right, back left and right. */
const GAITS = [[0.25, 0.75, 0, 0.5], [0, 0.5, 0.5, 0], [0.42, 0.55, 0, 0.13]];

export class Horses {
  constructor(scene, saved, carts) { this.scene = scene; this.carts = carts; this.list = []; this.ridden = null; this.time = 0; this.reset(saved); }
  /** Comes after the carts. */
  reset(saved) { this.loaded = true; for (const h of this.list) this.scene.remove(h.group); this.ridden = null; this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  make({ x, z, turn = 0, coat = 0, cart = -1, keen = false, due = null, watered = null, fed = null }) {
    const look = buildHorse(coats[coat % coats.length]), h = { drank: watered, fed, hungry: false, goal: null, look2: 1, keen, due, x, z, turn, coat, cart: null, to: null, v: 0, phase: 0, fast: 0, graze: 0, stuck: 0, free: 0, side: 0, group: look.root, look, seed: Math.abs(x * 3.7 + z) % 9 };
    this.scene.add(h.group); const c = this.carts.list[cart]; if (c?.big && !c.horse && this.carts.done(c)) this.harness(h, c);
    this.show(h, 0); return h;
  }
  /** A new one from the market. */
  buy(x, z, turn) { const h = this.make({ x, z, turn, coat: this.list.length }); this.list.push(h); this.settle(); return h; }
  // foals: the list of the babies, see foals.js. How one gets one is in babies.js.
  foals = null; minutes = 0;
  get cub() { return 'foal'; }
  get tall() { return 2.25; }
  get broad() { return 1.5; }
  bear(m) { const p = beside(this, m, p => obstaclesNear(p.x, p.z).some(o => o.horse !== m && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.25)); this.foals.add({ ...p, turn: m.turn, coat: m.coat, born: this.minutes, ma: m }); }
  /** A foal that is grown up. */
  grow({ x, z, turn, coat, drank }) { this.list.push(this.make({ x, z, turn, coat, watered: drank })); this.settle(); }
  /** One that is sold: out of its cart, and gone. */
  remove(h) { if (h.cart) this.unhitch(h.cart); if (h === this.ridden) this.ridden = null; this.scene.remove(h.group); this.list.splice(this.list.indexOf(h), 1); this.settle(); }
  harness(h, c) { h.cart = c; c.horse = h; h.to = null; h.v = 0; this.carts.stand(c, 0.016); this.carts.settle(); }
  settle() { setPlaced('horses', this.list.filter(h => !h.cart && !h.to && !h.goal && h !== this.ridden).flatMap(h => [-0.45, 0.4].map(d => ({ x: h.x + Math.sin(h.turn) * d, z: h.z + Math.cos(h.turn) * d, r: 0.36, top: TALL, cart: true, horse: h })))); }
  /** The closest finished horse cart that no horse has or is stepping up to, as { cart, far }. */
  goal(h) {
    let best = null, least = Infinity;
    for (const c of this.carts.list) { if (!c.big || c.horse || !this.carts.done(c) || this.list.some(o => o !== h && o.to === c)) continue; const far = Math.hypot(c.x - h.x, c.z - h.z); if (far < least) { least = far; best = c; } }
    return best && { cart: best, far: least };
  }
  /** Standing free, close enough to be looked at. */
  reach(pos) { return this.list.filter(h => !h.cart && Math.hypot(h.x - pos.x, h.z - pos.z) < 2.6); }
  points(h) { return [-0.6, 0, 0.6].map(d => ({ x: h.x + Math.sin(h.turn) * d, y: h.group.position.y + 1.1, z: h.z + Math.cos(h.turn) * d })); }

  // ---------- riding ----------
  mount(h) { this.ridden = h; h.goal = null; h.to = null; h.last = false; h.v = 0; this.settle(); }
  dismount() { const h = this.ridden; this.ridden = null; if (h) { h.v = 0; this.settle(); } return h; }
  /** The cart that the ridden horse is close enough to. */
  handy() { const h = this.ridden, g = h && this.goal(h); if (!g) return null; const p = harnessAt(g.cart); return Math.hypot(p.x - h.x, p.z - h.z) < NEAR ? g.cart : null; }
  /** Sends a horse between the shafts of a cart. */
  send(h, c) { h.to = c; h.goal = null; h.way = null; h.last = false; h.best = undefined; h.near = null; h.free = 0; this.settle(); }
  /** Takes the horse out of a cart: it steps forward, clear of the shafts. */
  unhitch(c) {
    const h = c.horse, p = harnessAt(c, 1.9); h.cart = c.horse = null; if (!obstaclesNear(p.x, p.z).some(o => o.top > 0.5 && !o.cart && Math.hypot(o.x - p.x, o.z - p.z) < o.r + WIDE)) { h.x = p.x; h.z = p.z; }
    h.v = 0; this.carts.stand(c, 0.016); this.carts.settle(); this.settle(); return h;
  }
  /** One step of riding. wish: the way the player wants to go, on the ground, length 0 to 1. The horse turns there and runs where it faces. Gives how far it turned. */
  ride(dt, wish, run) {
    const h = this.ridden, len = Math.min(1, Math.hypot(wish.x, wish.z)), off = len > 0.05 ? wrap(Math.atan2(wish.x, wish.z) - h.turn) : 0;
    const top = len > 0.05 ? (run ? RIDE.gallop : RIDE.trot) * len * Math.max(0, Math.cos(off)) : 0; h.v += limit(top - h.v, (top > h.v ? 6 : 12) * dt);
    const quick = RIDE.turn + (RIDE.wide - RIDE.turn) * Math.min(1, h.v / RIDE.gallop), was = h.turn; h.turn += limit(off * 8, quick) * dt;
    const x = h.x, z = h.z, sin = Math.sin(h.turn), cos = Math.cos(h.turn); h.x += sin * h.v * dt; h.z += cos * h.v * dt;
    for (let pass = 0; pass < 3; pass++) {
      let hit = false;
      for (const o of obstaclesNear(h.x, h.z)) if (!(o.top < 0.5 || o.low > 2.6)) for (const d of [-0.5, 0, 0.55]) {
        const dx = h.x + Math.sin(h.turn) * d - o.x, dz = h.z + Math.cos(h.turn) * d - o.z, far = Math.hypot(dx, dz) || 1e-3, deep = o.r + WIDE - far;
        if (deep > 0) { h.x += dx / far * deep; h.z += dz / far * deep; hit = true; }
      }
      if (!hit) break;
    }
    const moved = (h.x - x) * sin + (h.z - z) * cos; if (dt > 0 && moved < h.v * dt * 0.6) h.v = Math.max(0, moved / dt);      // held back by something
    return h.turn - was;
  }
  // ---------- stepping up to a cart ----------
  walk(h, dt, player) {
    const c = h.to; let { x: gx, z: gz, turn } = harnessAt(c), top = GO.walk, back = false;
    const dx = h.x - c.x, dz = h.z - c.z, along = dx * Math.sin(turn) + dz * Math.cos(turn), side = dx * Math.cos(turn) - dz * Math.sin(turn), far = Math.hypot(gx - h.x, gz - h.z);
    // Up to the front of the cart, around its side when it comes from behind. There it turns round and steps back between the shafts.
    const lined = Math.abs(side) < 0.12 && Math.abs(wrap(turn - h.turn)) < 0.08; if (!h.last && along > 5.2 && Math.abs(side) < 0.35 && !this.pens?.crosses(h, { x: gx, z: gz })) h.last = true;
    if (h.last) {
      if (far < 0.06 || along < 3.3) { h.last = false; this.harness(h, c); return; }
      h.turn += limit(wrap(turn - h.turn), GO.turn * 0.7 * dt); const s = Math.min(Math.abs(side), 0.5 * dt) * Math.sign(side); h.x -= Math.cos(turn) * s; h.z += Math.sin(turn) * s;
      h.v += ((lined ? -0.8 : 0) - h.v) * (1 - Math.exp(-6 * dt)); if (lined) { h.x += Math.sin(turn) * h.v * dt; h.z += Math.cos(turn) * h.v * dt; } else h.v = 0.25; return;
    }
    const at = (a, s) => { gx = c.x + Math.sin(turn) * a + Math.cos(turn) * s; gz = c.z + Math.cos(turn) * a - Math.sin(turn) * s; };
    if (along < 4.4 && Math.abs(side) < 2.4) at(along < -3 ? -2 : Math.min(5.8, along + 2.5), (Math.sign(side) || 1) * 2.8); else if (along < 4.4) at(5.8, Math.sign(side) * 2.4); else at(5.8, 0);
    if (this.pens) { if (!h.way || (h.old -= dt) <= 0) { const goal = { x: gx, z: gz }, p = this.pens.route(h, goal); h.old = 0.4; h.way = p === goal ? 'straight' : p ?? 'shut'; } if (h.way === 'shut') { h.v = h.stuck = 0; return; } if (h.way.x !== undefined) { gx = h.way.x; gz = h.way.z; } }      // through an open gate, if there is a fence
    if (far > 14) top = GO.trot; if (Math.hypot(gx - h.x, gz - h.z) < 1.2) top = 1.1;
    const seen = Math.hypot(h.x - player.x, h.z - player.z) < SEEN; let way = Math.atan2(gx - h.x, gz - h.z), slow = 1;
    if (!seen) h.near = null;
    else if (!h.near || (h.age += dt) > 1 || Math.hypot(h.x - h.near.x, h.z - h.near.z) > 5) { h.age = 0; h.near = { x: h.x, z: h.z, list: obstaclesAt(h.x, h.z).filter(o => o.horse !== h && !(o.top < 0.5) && !(o.low > 2) && Math.hypot(o.x - h.x, o.z - h.z) < 14) }; }
    const round = h.free > 0 || !seen ? [] : [...h.near.list, { x: player.x, z: player.z, r: 0.35 }];
    // The way that is closest to where it wants to go and has nothing in it for a few metres. It keeps to the side it chose.
    const reach = Math.min(top > 3 ? 6 : 3, Math.hypot(gx - h.x, gz - h.z) + 0.2), clear = a => { const s = Math.sin(a), k = Math.cos(a); let least = reach; for (const o of round) { const ox = o.x - h.x, oz = o.z - h.z, l = ox * s + oz * k, w = Math.abs(ox * k - oz * s); if (l > 0 && l < least + o.r && w < o.r + WIDE + 0.12) least = Math.min(least, Math.max(0, l - o.r - WIDE)); } return least; };
    let best = way, most = -Infinity; for (let i = 0; i <= 9; i++) for (const s of i ? [-1, 1] : [1]) { const a = way + s * i * 0.26, open = clear(a), worth = open / reach * 3 - i * 0.2 - (h.side && s !== h.side && i ? 0.35 : 0) - Math.abs(wrap(a - h.turn)) * 0.1; if (worth > most) { most = worth; best = a; h.pick = i ? s : 0; slow = Math.max(0.35, Math.min(1, open / 2.5)); } }
    h.side = h.pick || (clear(way) >= reach ? 0 : h.side);
    const off = wrap(best - h.turn); h.turn += limit(off, GO.turn * dt); h.v += (top * slow * Math.max(0.1, Math.cos(off)) - h.v) * (1 - Math.exp(-3 * dt));
    const ox = h.x, oz = h.z; h.x += Math.sin(h.turn) * h.v * dt; h.z += Math.cos(h.turn) * h.v * dt;
    for (const o of round) { const px = h.x - o.x, pz = h.z - o.z, d = Math.hypot(px, pz) || 1e-3, deep = o.r + WIDE - d; if (deep > 0) { h.x += px / d * deep; h.z += pz / d * deep; } }
    // Really stuck: it is let through.
    h.free = Math.max(0, h.free - dt); const now = Math.hypot(gx - h.x, gz - h.z); if (h.best === undefined || h.goalAt !== c || now < h.best - 0.5 || along > 4.4 !== h.past) { h.best = now; h.stuck = 0; h.goalAt = c; h.past = along > 4.4; } else if ((h.stuck += dt) > 9) { h.free = 4; h.stuck = 0; h.best = now; }
  }
  // ---------- going to eat and drink ----------
  /** water: the troughs, see troughs.js. food: where carrots are, as for sheep. mourn: see care.js. */
  water = null; food = null; mourn = null;
  /** It needs a carrot every day. */
  get starves() { return true; }
  daily() { return true; }
  feed(h) { h.fed = this.minutes; h.hungry = false; h.time = 0; h.graze = 0.4; }
  drink(h) { h.drank = this.minutes; h.time = 0; h.graze = 0.4; }
  /** The closest thing it needs now, or null. */
  wish(h, far = 0) { const free = p => !this.pens?.crosses(h, p); return h.hungry && this.food?.near(h, far || SMELL, free) || thirsty(this, h) && this.water?.spring(h, far || SMELLS, free) || null; }
  take(h, w) { const there = w.wet ? this.water.sip(w.it, LITRES) : this.food.eat(w.it); if (there) w.wet ? this.drink(h) : this.feed(h); return there; }
  get pace() { return { turn: 2.2 }; }
  get wide() { return WIDE; }
  /** One that stands free looks for water now and then, and walks there. */
  roam(h, dt, pos) {
    const stop = later => { h.goal = null; h.v = h.stuck = h.free = 0; h.near = null; h.look2 = later; this.settle(); };
    if (!h.goal) {
      if (h.v) { h.v = 0; this.settle(); } if (!h.hungry && !thirsty(this, h) || (h.look2 -= dt) > 0) return; h.look2 = 1.5;
      const w = this.wish(h); if (w) { h.goal = w; h.near = null; h.stuck = h.free = h.age = 0; this.settle(); } return;
    }
    if (Math.hypot(h.goal.x - h.x, h.goal.z - h.z) < h.goal.r + WIDE + 0.4) return stop(this.take(h, h.goal) ? 4 : 1.5);
    Sheep.prototype.go.call(this, h, h.goal.x, h.goal.z, GO.walk * 0.7, dt, [{ x: pos.x, z: pos.z, r: 0.35 }]); if (h.stuck > 2.5) stop(8);
  }
  // ---------- every frame ----------
  update(dt, pos, far, minutes = this.minutes) {
    care(this, minutes); this.time += dt; let moved = false;
    for (const h of this.list) {
      if ((h.cart || h === this.ridden) && Math.abs(h.v) < 0.3 && (h.hungry || thirsty(this, h)) && (h.look2 -= dt) <= 0) { h.look2 = 1.5; const w = this.wish(h, STOOP); if (w) this.take(h, w); }      // one that is held up beside a trough
      if (h.cart) { const c = h.cart; h.v = c === this.carts.pulled && dt ? c.walked / dt : 0; }
      else {
        if (h.to && (!this.carts.list.includes(h.to) || h.to.horse)) { h.to = null; h.last = false; moved = true; }
        if (h.to) this.walk(h, dt, pos); else if (dt && h !== this.ridden) this.roam(h, dt, pos); else if (h.v && h !== this.ridden) { h.v = 0; moved = true; }
      }
      const near = Math.hypot(h.x - pos.x, h.z - pos.z); h.group.visible = near < far; if (h.group.visible) this.show(h, dt);
    }
    if (moved) this.settle(); tend(this, minutes, dt);
  }
  /** Moves its body: legs, neck and tail. */
  show(h, dt) {
    const L = h.look, y = groundAt(h.x, h.z), v = h.v, speed = Math.abs(v), k = dt ? 1 - Math.exp(-5 * dt) : 1, ease = (a, b) => a + (b - a) * k; h.time = (h.time ?? h.seed * 7) + dt;
    h.group.position.set(h.x, dt ? h.group.position.y + (y - h.group.position.y) * (1 - Math.exp(-12 * dt)) : y, h.z); h.group.rotation.y = h.turn;
    const go = Math.min(1, speed / 0.8), gait = speed < 2.6 ? 0 : speed < 6.6 ? 1 : 2; h.set ??= [...GAITS[0]]; h.fast = ease(h.fast, Math.min(1, speed / 8));
    const long = 1.5 + speed * 0.3; h.phase += v / long * dt; const swing = Math.min(0.62, Math.asin(Math.min(1, long / 4.4))) * go;
    L.legs.forEach(({ leg, shin, f }, i) => {
      h.set[i] = ease(h.set[i], GAITS[gait][i]); const p = (h.phase + h.set[i]) * Math.PI * 2, lift = Math.max(0, Math.cos(p)) * go;      // forward through the air while the cosine is above 0
      leg.rotation.x = -Math.sin(p) * swing - lift * 0.18; shin.rotation.x = lift * (f > 0 ? 0.75 : 0.6) + h.fast * lift * 0.5;
    });
    L.body.position.y = go * Math.abs(Math.sin(h.phase * Math.PI * 2)) * (0.02 + h.fast * 0.07); L.body.rotation.x = gait === 2 ? Math.sin(h.phase * Math.PI * 2) * 0.05 : 0;
    const rest = !h.cart && !h.to && !h.goal && h !== this.ridden, eats = rest && (h.time % 17) < 11; h.graze = ease(h.graze, eats ? 1 : 0);
    const nod = Math.sin(h.phase * Math.PI * 4) * 0.05 * go + Math.sin(h.time * 0.9) * 0.02;
    L.neck.rotation.x = 0.72 + h.fast * 0.25 + nod + h.graze * 1.62 + (h.graze > 0.6 ? Math.sin(h.time * 3) * 0.03 : 0); L.head.rotation.x = -0.28 - h.fast * 0.15 - nod - h.graze * 0.62; L.neck.rotation.y = rest ? Math.sin(h.time * 0.31) * 0.22 : 0;
    L.tail.rotation.x = 0.16 + h.fast * 0.7; L.tail.rotation.z = Math.sin(h.time * 1.7) * 0.16 * (1 + Math.sin(h.time * 0.43)); for (const g of L.gear) g.visible = !!h.cart; for (const g of L.tack) g.visible = !!h.cart || h === this.ridden;
  }
  clearings() { return this.list.filter(h => !h.cart).map(h => ({ x: h.x, z: h.z, wide: 1.2 })); }
  save() { return this.list.map(h => ({ x: h.x, z: h.z, turn: h.turn, coat: h.coat, cart: this.carts.list.indexOf(h.cart), ...(h.drank !== null && { watered: h.drank }), ...(h.fed !== null && { fed: h.fed }), ...(h.keen && { keen: true }), ...(h.due !== null && { due: h.due }) })); }
}
/** For readying the shaders at the start. */
export const horseLook = coat => buildHorse(coats[coat % coats.length]);
export const horseModel = () => buildHorse(coats[0]).root;
