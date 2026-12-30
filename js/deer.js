// Deer. Small herds live where a forest meets open grass: they graze there in the morning and the evening, and lie down between the trees at night and around noon.
// They run from whoever comes too close or too loud, over fences and low walls, but not over a real wall. Nothing about them is made in advance: a herd belongs to its piece of forest,
// so it is there when the player comes near and gone when the player is far away, wherever it was then. Only how many are missing is saved, and those come back one by one.
import * as THREE from 'three';
import { groundAt, obstaclesAt, SQUARE, START, woods } from './world.js';
import { bar, box, drum, merge, SOLID } from './shapes.js';

/** AREA: at most one herd lives in a place this large, in metres. LIVES: how often. NEW: a herd appears no closer to the player than this. KEEP: further away than this it is let go. DRAWN: how far away one is seen. AWAKE: how far away it still moves. */
export const AREA = 4 * SQUARE, LIVES = 0.8, NEW = 130, KEEP = 330, DRAWN = 160, AWAKE = 200;
/** BACK: after how many days one that was shot is replaced. EMPTY: how much longer that takes for the first one when nobody is left. */
const BACK = 2, EMPTY = 4;
/** How close somebody can come, in metres. */
export const NOISE = { still: 13, sneaks: 6, crouched: 4, walks: 22, runs: 45, parked: 16, drives: 60 };
/** What one gives, and how much it stands. */
export const VENISON = 4; const TOUGH = 3;
const PACE = { graze: 0.8, walk: 1.7, trot: 3.6, run: 10.5, turn: 4 }, WIDE = 0.34, CALM = 70, SHOT = 190, CLOSE = 14, HOP = 1.45;      // CALM: they stop running when nobody is closer than this. HOP: the highest thing they jump over
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), limit = (v, most) => Math.max(-most, Math.min(most, v)), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const chance = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

// ---------- how it looks ----------
const COAT = '#a5703f', BACKS = '#8a5a31', LIGHT = '#e6d3b0', NOSE = '#241a15', HORN = '#d8c39a', HOOF = '#2a211c';
const lump = (x, y, z, w, h, l) => { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(w, h, l); g.translate(x, y, z); return g; };
const cone = (r, h, tilt, x, y, z) => { const g = new THREE.ConeGeometry(r, h, 4); g.rotateZ(tilt); g.translate(x, y, z); return g; };
const BODY = merge([[lump(0, 1, 0, 0.2, 0.215, 0.5), COAT], [lump(0, 1.01, 0.31, 0.2, 0.25, 0.25), COAT], [lump(0, 1.03, -0.36, 0.205, 0.235, 0.25), COAT], [lump(0, 1.1, -0.03, 0.13, 0.15, 0.52), BACKS], [lump(0, 0.88, 0.02, 0.15, 0.14, 0.4), LIGHT], [lump(0, 1.04, -0.56, 0.115, 0.14, 0.08), LIGHT], [lump(0, 1.07, -0.635, 0.045, 0.14, 0.05), BACKS]]);
const NECK = merge([[bar([0, -0.06, -0.04], [0, 0.5, 0.2], 0.15, 0.19), COAT], [lump(0, 0, 0, 0.14, 0.17, 0.16), COAT], [bar([0, 0.02, 0.07], [0, 0.4, 0.235], 0.09, 0.13), LIGHT]]);
const HEAD = merge([[lump(0, 0.03, 0.02, 0.093, 0.1, 0.13), COAT], [(() => { const g = new THREE.CylinderGeometry(0.045, 0.078, 0.2, 7); g.rotateX(Math.PI / 2 + 0.22); g.translate(0, -0.012, 0.19); return g; })(), COAT], [lump(0, -0.035, 0.29, 0.04, 0.036, 0.03), NOSE], [lump(0, -0.055, 0.17, 0.045, 0.03, 0.09), LIGHT],
  ...[-1, 1].flatMap(s => [[cone(0.05, 0.2, -s * 1.15, s * 0.165, 0.1, -0.05), BACKS], [lump(s * 0.083, 0.045, 0.075, 0.017, 0.023, 0.024), NOSE]])]);
/** The antlers of a stag, on the head. */
const ANTLERS = merge([-1, 1].flatMap(s => { const at = [[0.045, 0.1, -0.03], [0.13, 0.27, -0.13], [0.24, 0.46, -0.1], [0.21, 0.64, 0]].map(([x, y, z]) => [s * x, y, z]), tine = (a, b) => [bar(a, b, 0.02), HORN]; return [[bar(at[0], at[1], 0.034), HORN], [bar(at[1], at[2], 0.03), HORN], [bar(at[2], at[3], 0.024), HORN], tine(at[0].map((v, i) => v + [s * 0.02, 0.05, -0.02][i]), [s * 0.09, 0.2, 0.13]), tine(at[1], [s * 0.17, 0.38, 0.04]), tine(at[2], [s * 0.35, 0.58, -0.13])]; }));
const THIGH = [merge([[bar([0, 0.06, 0], [0, -0.37, 0], 0.075, 0.1), COAT], [lump(0, 0.02, 0, 0.085, 0.17, 0.11), COAT]]), merge([[bar([0, 0.06, 0.02], [0, -0.37, -0.02], 0.08, 0.11), COAT], [lump(0, 0.03, 0.01, 0.095, 0.21, 0.15), COAT]])];
const SHIN = merge([[bar([0, 0.02, 0], [0, -0.36, 0], 0.05, 0.058), BACKS], [drum(0.042, 0.06, 0, -0.38, 0.008, 6, 'y', 0.032), HOOF]]);

function buildDeer(stag) {
  const root = new THREE.Group(), body = new THREE.Group(), all = []; root.add(body);
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }, put = (parent, g) => { const m = new THREE.Mesh(g, SOLID); m.castShadow = m.receiveShadow = true; parent.add(m); all.push(m); };
  put(body, BODY); const neck = joint(body, 0, 1.1, 0.42), head = joint(neck, 0, 0.52, 0.22); put(neck, NECK); put(head, HEAD); if (stag) put(head, ANTLERS);
  const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([s, f]) => { const up = joint(body, s * 0.12, 0.79, f * 0.34), low = joint(up, 0, -0.37, f < 0 ? -0.02 : 0); put(up, THIGH[f > 0 ? 0 : 1]); put(low, SHIN); return { up, low, f }; });
  return { root, body, neck, head, legs, all };
}

export class Deer {
  /** lost: for a piece of forest how many are missing, and since which day. */
  constructor(scene, saved) { Object.assign(this, { scene, list: [], herds: [], areas: new Map(), spots: new Map(), turn: 0, day: 0, hour: 12, fresh: 0 }); this.reset(saved); }
  reset(saved) { for (const h of [...this.herds]) this.leave(h); this.areas.clear(); this.spots.clear(); this.fresh = 40; this.lost = new Map(Object.entries(saved?.lost ?? {})); }      // fresh: at the start of a game nobody has seen yet where they are, so they may appear closer by
  save() { const lost = Object.fromEntries([...this.lost].filter(([k]) => this.missing(k))); return Object.keys(lost).length ? { lost } : undefined; }
  young() { return false; }
  get tough() { return TOUGH; }
  get girth() { return WIDE; }
  /** How quickly it turns, against a deer. */
  get nimble() { return 1; }
  /** How many live in an area when none is missing, and how many are. */
  full(key) { return 3 + Math.floor(chance('many ' + key) * 3); }
  missing(key) { const l = this.lost.get(key); if (!l) return 0; const [n, since] = l, late = n >= this.full(key) ? EMPTY : 0; return Math.max(0, n - Math.max(0, Math.floor((this.day - since - late) / BACK))); }
  /** Looks for the herd of an area. Gives undefined when its place is too close to the player to appear there now. */
  settle(key, i, j, pos) {
    if (chance('deer ' + key) > LIVES && Math.hypot((i + 0.5) * AREA - START.x, (j + 0.5) * AREA - START.z) > AREA * 1.2) return null; const n = this.full(key) - this.missing(key); if (n <= 0) return null;
    if (!this.spots.has(key)) this.spots.set(key, this.home(key, i, j)); const spot = this.spots.get(key); if (!spot) return null;
    const h = { key, ...spot, list: [], mode: 'calm', shy: 0, time: 0, still: 0, caught: 0 }, at = this.place(h), off = Math.hypot(at.x - pos.x, at.z - pos.z); if (off < (this.fresh > 0 ? 45 : NEW) || off > KEEP - 40) return undefined;
    for (let q = 0; q < n; q++) this.add(h, at, q); this.herds.push(h); return h;
  }
  /** Where the herd of an area belongs: on the grass at the edge of a forest, and between the trees close by. */
  home(key, i, j) {
    const free = (x, z) => !obstaclesAt(x, z).some(o => o.house && Math.hypot(o.x - x, o.z - z) < 45);
    for (let k = 0; k < 40; k++) {
      const x = (i + chance(`x ${key} ${k}`)) * AREA, z = (j + chance(`z ${key} ${k}`)) * AREA, f = woods(x, z); if (f < 0.15 || f > 0.65 || Math.hypot(x - START.x, z - START.z) < 60) continue;
      let rest = null; for (let r = 0; r < 14 && !rest; r++) { const a = chance(`a ${key} ${k} ${r}`) * 6.283, d = 40 + r * 3, q = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d }; if (woods(q.x, q.z) > 0.9) rest = q; } if (rest && free(x, z)) return { graze: { x, z }, rest };
    }
    return null;
  }
  add(h, at, q) {
    let p = at; for (let t = 0; t < 12; t++) { const a = Math.random() * 6.283, r = 2 + Math.random() * 7; p = { x: at.x + Math.sin(a) * r, z: at.z + Math.cos(a) * r }; if (!obstaclesAt(p.x, p.z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.6) && !h.list.some(s => Math.hypot(s.x - p.x, s.z - p.z) < 1.4)) break; }
    const stag = q === 0 && this.full(h.key) - this.missing(h.key) > 1, look = buildDeer(stag), s = { ...p, herd: h, stag, look, group: look.root, size: stag ? 1.12 : 0.94 + Math.random() * 0.08, y: groundAt(p.x, p.z), turn: Math.random() * 6.283, v: 0, phase: Math.random(), time: Math.random() * 20, wait: Math.random() * 6, goal: null, graze: 0, lie: 0, up: 0, look2: 0, hurt: 0, stuck: 0, leap: null, near: null, age: 0, start: 0 };
    s.group.scale.setScalar(s.size); s.group.visible = false; if (this.sleeps()) s.lie = 1; this.scene.add(s.group); h.list.push(s); this.list.push(s); return s;
  }
  drop(s) { this.scene.remove(s.group); this.list.splice(this.list.indexOf(s), 1); s.herd.list.splice(s.herd.list.indexOf(s), 1); }
  leave(h) { for (const s of [...h.list]) this.drop(s); this.herds.splice(this.herds.indexOf(h), 1); this.areas.delete(h.key); }
  /** Whether they are out on the grass now. */
  feeds() { const { hour } = this; return hour >= 5 && hour < 10.5 || hour >= 15.5 && hour < 21; }
  sleeps() { return this.hour >= 22 || this.hour < 4.5; }
  place(h) { return h.at && (h.shy > 0 || h.caught > 0) ? h.at : this.feeds() ? h.graze : h.rest; }
  points(s) { const k = s.size, y = s.group.position.y - s.lie * 0.5 * k, at = (d, h) => ({ x: s.x + Math.sin(s.turn) * d * k, y: y + h * k, z: s.z + Math.cos(s.turn) * d * k }); return [at(-0.35, 1), at(0, 1), at(0.35, 1), s.graze > 0.5 ? at(0.75, 0.75) : at(0.6, 1.5)]; }
  reach(pos) { return this.list.filter(s => Math.hypot(s.x - pos.x, s.z - pos.z) < 2.4 && Math.abs(pos.y - s.group.position.y) < 1.5); }
  /** A hit. Gives whether that was the last one: then the deer is gone. The others run either way. */
  strike(s, power, from = s) { const h = s.herd; s.hurt += power; s.start = 1; const dead = s.hurt >= this.tough; this.scare(h, from.x, from.z); if (!dead) return false; const n = this.missing(h.key); this.lost.set(h.key, [n + 1, this.day]); this.drop(s); if (!h.list.length) { this.herds.splice(this.herds.indexOf(h), 1); this.areas.set(h.key, null); } return true; }
  /** Something loud, like a shot. */
  startle(x, z, far = SHOT) { for (const h of this.herds) if (h.list.some(s => Math.hypot(s.x - x, s.z - z) < far)) this.scare(h, x, z); }
  whizz(x, z) { this.startle(x, z, CLOSE); }
  middle(h) { const n = h.list.length || 1; return { x: h.list.reduce((t, s) => t + s.x, 0) / n, z: h.list.reduce((t, s) => t + s.z, 0) / n }; }
  scare(h, x, z) { h.from = { x, z }; if (h.mode === 'flee') return; const m = this.middle(h); Object.assign(h, { mode: 'flee', time: 0, turnIn: 0, still: 0, was: m, caught: 0 }); for (const s of h.list) { s.goal = null; s.late = Math.random() * 0.35; s.stuck = 0; } }
  /** Which way they run: away, rather into the forest than out of it, and rather not towards houses. */
  way(h) {
    const m = this.middle(h), away = Math.atan2(m.x - h.from.x, m.z - h.from.z); let best = away, most = -Infinity;
    for (let k = -4; k <= 4; k++) { const a = away + k * 0.33, x = m.x + Math.sin(a) * 45, z = m.z + Math.cos(a) * 45, worth = Math.cos(k * 0.33) * 1.6 + woods(x, z) * 0.7 + (h.dir === undefined ? 0 : Math.cos(a - h.dir) * 0.5) + Math.random() * 0.15 - (h.bad !== undefined && Math.cos(a - h.bad) > 0.8 ? 1.2 : 0); if (worth > most) { most = worth; best = a; } }
    return best;
  }

  // ---------- walking ----------
  /** One step towards a place, around what is in the way and over what is low enough. Gives how far it still is. */
  go(s, gx, gz, top, dt, more, hops) {
    if (!s.near || (s.age += dt) > 1 || Math.hypot(s.x - s.near.x, s.z - s.near.z) > 3.5) { s.age = 0; const list = obstaclesAt(s.x, s.z).filter(o => !((o.top ?? 9) < 0.35) && !((o.low ?? 0) > 1.3) && Math.hypot(o.x - s.x, o.z - s.z) < 12 + o.r); s.near = { x: s.x, z: s.z, list, low: list.filter(o => o.house && (o.top ?? 9) <= HOP && !(s.slips && o.rails)) }; }
    const x = s.x, z = s.z, over = o => o.house && (o.top ?? 9) <= HOP;
    if (s.leap) { const l = s.leap; l.t += dt / l.time; s.x += Math.sin(s.turn) * s.v * dt; s.z += Math.cos(s.turn) * s.v * dt; if (l.t >= 1) { s.leap = null; s.up = 0; } else s.up = l.high * 4 * l.t * (1 - l.t); }
    const round = (hops || s.leap ? s.near.list.filter(o => !over(o)) : s.near.list).concat(more), dist = Math.hypot(gx - x, gz - z);
    if (!s.leap) {
      const way = Math.atan2(gx - s.x, gz - s.z), reach = Math.min(top > 5 ? 6 : 2.2, dist + 0.2);
      const clear = a => { const sn = Math.sin(a), cs = Math.cos(a); let least = reach; for (const o of round) { const ox = o.x - s.x, oz = o.z - s.z, l = ox * sn + oz * cs; if (l > 0 && l < least + o.r && Math.abs(ox * cs - oz * sn) < o.r + this.girth + 0.08) least = Math.min(least, Math.max(0, l - o.r - this.girth)); } return least; };
      let best = way, most = -Infinity, open = reach; for (let i = 0; i <= 9; i++) for (const k of i ? [-1, 1] : [1]) { const a = way + k * i * 0.26, c = clear(a), worth = c / reach * 3 - i * 0.2 - (s.side && i && k !== s.side ? 0.35 : 0); if (worth > most) { most = worth; best = a; open = c; s.pick = i ? k : 0; } }
      s.side = s.pick || (clear(way) >= reach ? 0 : s.side); const off = wrap(best - s.turn); s.turn += limit(off, PACE.turn * (1 + top * 0.12) * this.nimble * dt);
      s.v += (top * Math.max(0.3, Math.min(1, open)) * Math.max(0.08, Math.cos(off)) - s.v) * (1 - Math.exp(-(top > 5 ? 3.2 : 5) * dt)); s.x += Math.sin(s.turn) * s.v * dt; s.z += Math.cos(s.turn) * s.v * dt;
      if (hops && s.near.low.length) { const sn = Math.sin(s.turn), cs = Math.cos(s.turn), fast = Math.max(s.v, 5.5), o = s.near.low.filter(o => { const ox = o.x - s.x, oz = o.z - s.z, l = ox * sn + oz * cs - o.r; return l > -0.2 && l < fast * 0.33 && Math.abs(ox * cs - oz * sn) < o.r + this.girth; }).sort((a, b) => b.top - a.top)[0]; if (o) { s.v = fast; s.leap = { t: 0, time: 0.68, high: o.top + 0.35 }; } }
    }
    for (const o of round) { const dx = s.x - o.x, dz = s.z - o.z, d = Math.hypot(dx, dz) || 1e-3, deep = o.r + this.girth - d; if (deep > 0) { s.x += dx / d * deep; s.z += dz / d * deep; } }
    s.stuck = Math.hypot(s.x - x, s.z - z) < top * dt * 0.2 ? s.stuck + dt : Math.max(0, s.stuck - dt * 0.5); return dist;
  }
  halt(s, dt) { if (s.leap) return this.go(s, s.x, s.z, PACE.run, dt, [], true); s.v *= Math.exp(-6 * dt); if (s.v < 0.03) s.v = 0; }
  /** who: { x, z, noise }, the player or the vehicle, and how close that can come. */
  update(dt, minutes, who) {
    this.day = Math.floor(minutes / 1440); this.hour = minutes / 60 % 24;
    // One area a frame, all around the player.
    const n = this.turn++ % 9, i = Math.floor(who.x / AREA) + n % 3 - 1, j = Math.floor(who.z / AREA) + Math.floor(n / 3) - 1, key = i + ',' + j; if (this.fresh > 0) this.fresh--;
    if (!this.areas.has(key) || this.areas.get(key) === null && this.day !== this.looked) { const h = this.settle(key, i, j, who); if (h !== undefined) this.areas.set(key, h); } if (n === 8 && this.looked !== this.day) { this.looked = this.day; for (const [k] of this.spots) if (!this.areas.get(k)) this.spots.delete(k); }      // a new day: somebody may have built there
    if (dt) for (const h of [...this.herds]) this.live(h, dt, who);
    for (const s of this.list) { const near = Math.hypot(s.x - who.x, s.z - who.z); s.group.visible = near < DRAWN; if (!s.group.visible) continue; const close = near < 60; if (s.close !== close) { s.close = close; for (const m of s.look.all) m.castShadow = close; } this.show(s, dt, who); }
  }
  /** What one herd does. */
  live(h, dt, who) {
    let near = Infinity; for (const s of h.list) near = Math.min(near, Math.hypot(s.x - who.x, s.z - who.z));
    if (near > KEEP) return this.leave(h);
    if (near > AWAKE) {      // nobody sees it: it is simply where it belongs at this hour, unless it can't leave
      h.shy = Math.max(0, h.shy - dt); if (h.mode === 'flee') { h.mode = 'calm'; h.at = this.middle(h); h.shy = 60; } return;
    }
    h.caught = Math.max(0, h.caught - dt); h.shy = Math.max(0, h.shy - dt); const noise = h.caught ? Math.min(who.noise, 5) : who.noise * (h.shy ? 1.25 : 1);      // for a while after a scare they are more careful. caught: there is no way out, so they only move when somebody is right beside them
    if (near < noise && h.mode !== 'flee') this.scare(h, who.x, who.z);
    if (h.mode !== 'flee') h.mode = near < noise * 1.5 + 5 && !h.caught ? 'alert' : 'calm';
    if (h.mode === 'flee') {
      h.time += dt; if (near < CALM) h.from = { x: who.x, z: who.z };
      if ((h.turnIn -= dt) <= 0) { h.turnIn = 1.6; h.dir = this.way(h); }
      if ((h.still += dt) > 3) { h.still = 0; const m = this.middle(h), moved = Math.hypot(m.x - h.was.x, m.z - h.was.z); h.was = m; if (moved < 5) { if (h.bad !== undefined && h.time > 9) { h.mode = 'calm'; h.caught = 25; h.at = m; h.bad = h.dir = undefined; for (const s of h.list) s.goal = null; return; } h.bad = h.dir; h.dir = undefined; h.turnIn = 0; } }
      if (h.time > 4 && near > Math.max(CALM, noise * 1.3)) { h.mode = 'calm'; h.shy = 45 + Math.random() * 45; h.at = this.middle(h); h.bad = h.dir = undefined; for (const s of h.list) { s.goal = null; s.wait = Math.random() * 3; } }
    }
    const at = this.place(h), sleepy = this.sleeps() || !this.feeds() && h.shy === 0;
    for (const s of h.list) {
      const more = h.list.filter(o => o !== s && Math.abs(o.x - s.x) < 5 && Math.abs(o.z - s.z) < 5).map(o => ({ x: o.x, z: o.z, r: 0.36 })); if (Math.hypot(who.x - s.x, who.z - s.z) < 6) more.push({ x: who.x, z: who.z, r: 0.4 });
      s.rests = false;
      if (h.mode === 'flee') {
        if ((s.late -= dt) > 0) { this.halt(s, dt); continue; } const i = h.list.indexOf(s), a = (h.dir ?? s.turn) + (s.stuck > 0.8 ? (i % 2 ? 1 : -1) * 1.4 : 0), side = (i - (h.list.length - 1) / 2) * 1.8;
        const m = this.middle(h), ahead = (s.x - m.x) * Math.sin(a) + (s.z - m.z) * Math.cos(a), wide = (s.x - m.x) * Math.cos(a) - (s.z - m.z) * Math.sin(a), pull = limit(side - wide, 6); this.go(s, s.x + Math.sin(a) * 18 + Math.cos(a) * pull, s.z + Math.cos(a) * 18 - Math.sin(a) * pull, PACE.run * (0.94 + 0.02 * i) - limit(ahead, 4) * 0.35, dt, more, true); continue;
      }
      if (h.mode === 'alert') { this.halt(s, dt); s.wait = Math.max(s.wait, 1.5); continue; }
      const off = Math.hypot(at.x - s.x, at.z - s.z), room = sleepy ? 5 : 9;
      if (!s.goal) { this.halt(s, dt); s.rests = sleepy && off < room + 3; if ((s.wait -= dt) > 0 || s.rests && s.lie > 0.5) continue; if (s.rests) { s.wait = 5; continue; }
        const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * room, g = { x: at.x + Math.sin(a) * r, z: at.z + Math.cos(a) * r }; if (h.caught) { g.x = s.x + Math.sin(a) * 3; g.z = s.z + Math.cos(a) * 3; } if (off < 40 && obstaclesAt(g.x, g.z).some(o => Math.hypot(o.x - g.x, o.z - g.z) < o.r + 0.7)) continue; s.goal = g; s.tries = 0; }
      const far = Math.hypot(s.goal.x - s.x, s.goal.z - s.z), left = this.go(s, s.goal.x, s.goal.z, far > 45 ? PACE.trot : far > 9 ? PACE.walk : PACE.graze, dt, more, s.stuck > 1.5 || !!s.leap);      // it only jumps while walking when it can't get around
      if (left < 0.6 || s.stuck > 4) { s.goal = null; s.stuck = 0; s.wait = 4 + Math.random() * 14; }
    }
  }
  /** Moves its body: legs, neck and head. */
  show(s, dt, who) {
    const L = s.look, h = s.herd, k = dt ? dt : 1, v = Math.abs(s.v), runs = v > 4.6, floor = groundAt(s.x, s.z, s.y); s.time += dt; s.y = dt ? ease(s.y, floor, 12, dt) : floor;
    s.group.position.set(s.x, s.y + s.up, s.z); s.group.rotation.y = s.turn; const go = Math.min(1, v / 0.7), long = 1.05 + v * 0.27; s.phase += s.v / long * dt; const p = s.phase * Math.PI * 2;
    s.lie = ease(s.lie, s.rests && !v ? 1 : 0, 2.6, k); s.graze = ease(s.graze, h.mode === 'calm' && !v && !s.rests && s.time % 17 < 12 ? 1 : 0, 3.5, k); s.start = Math.max(0, s.start - dt * 3); const flat = s.lie, air = s.leap ? Math.sin(Math.min(1, s.leap.t) * Math.PI) : 0, wave = Math.min(0.8, 0.3 + v * 0.055) * go * (1 - air);
    L.legs.forEach(({ up, low, f }, i) => {
      const t = p + (runs ? [0, 0.7, 3.3, 4][i] : [0, Math.PI, Math.PI * 1.5, Math.PI / 2][i]), swing = -Math.sin(t) * wave, bend = Math.max(0, Math.cos(t)) * wave * 1.5;
      up.rotation.x = swing + (f > 0 ? -air * 1.1 : air * 1.05) - flat * (f > 0 ? 1.45 : 1.35); low.rotation.x = (f > 0 ? bend + air * 1.6 : bend * 0.9 + air * 0.25) + flat * 2.75;
    });
    L.body.position.y = go * Math.abs(Math.sin(p)) * (runs ? 0.13 : 0.015) - flat * 0.52 + Math.sin(s.start * Math.PI) * 0.12; L.body.rotation.x = (runs && !air ? Math.sin(p + 0.6) * 0.09 : 0) + (s.leap ? (s.leap.t - 0.5) * 0.7 * Math.min(1, s.up * 3) : 0) + s.graze * 0.07;
    const watch = h.mode === 'alert' ? limit(wrap(Math.atan2(who.x - s.x, who.z - s.z) - s.turn), 1.5) : v || s.graze > 0.3 ? 0 : Math.sin(s.time * 0.43) * 0.6; s.look2 = ease(s.look2, watch, 6, k);
    L.neck.rotation.x = s.graze * 1.7 + (runs ? 0.42 : 0) + Math.sin(p) * go * 0.04 + flat * 0.1 - (h.mode === 'alert' ? 0.12 : 0); L.neck.rotation.y = s.look2 * 0.45; L.head.rotation.x = -s.graze * 0.55 - (runs ? 0.3 : 0) + (s.graze > 0.7 ? Math.sin(s.time * 5) * 0.05 : 0); L.head.rotation.y = s.look2 * 0.55;
  }
}
/** For readying the shaders at the start, and for looking at it. */
export const deerModel = (stag = true) => buildDeer(stag).root;
