// Foxes. One lives in most larger forests: by day it lies hidden between the trees, at night it walks around, and on some nights it goes to where chickens live.
// It takes one egg from the ground, for which it slips through a closed fence, or a chicken when a gate or a gap lets it out again with that. It is afraid of people, vehicles, shots and light poles
// and drops what it carries when it is scared. It never hurts anybody. How it moves, appears and is let go comes from deer.js. When nobody is around, or the night is slept through, only what it would have done happens.
import * as THREE from 'three';
import { AREA, chance, Deer, ease, limit, wrap } from './deer.js';
import { handItem } from './items.js';
import { groundAt, obstaclesAt, START, woods } from './world.js';
import { bar, merge, SOLID } from './shapes.js';

/** LIVES: how many forests have one. NEW: it appears no closer to the player than this, KEEP: and is let go further away than this. HUNTS: on how many nights one comes to a place with chickens. RANGE: how far it goes for that. LIGHT: how close it comes to a light pole that is on. AWAKE: how far from the player it still moves. */
const LIVES = 0.85, NEW = 110, KEEP = 330, HUNTS = 0.55, RANGE = 220, LIGHT = 16, AWAKE = 200, HOLE = 62;      // HOLE: from that far away it finds its way in
const PACE = { sneak: 1.7, trot: 3.8 }, tile = v => Math.floor(v / 2) * 2 + 1, apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- how it looks ----------
const COAT = '#c8622a', DARK = '#a84d20', WHITE = '#f1e7d6', SOCK = '#33241d', NOSE = '#1d1512';
const lump = (x, y, z, w, h, l) => { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(w, h, l); g.translate(x, y, z); return g; };
const spike = (r, h, x, y, z, tilt, side = 0, sides = 4) => { const g = new THREE.ConeGeometry(r, h, sides); g.rotateX(tilt); g.rotateZ(side); g.translate(x, y, z); return g; };
const BODY = merge([[lump(0, 0.41, 0, 0.115, 0.115, 0.29), COAT], [lump(0, 0.42, 0.18, 0.112, 0.128, 0.14), COAT], [lump(0, 0.42, -0.2, 0.118, 0.125, 0.14), COAT], [lump(0, 0.455, -0.02, 0.075, 0.088, 0.27), DARK], [lump(0, 0.37, 0.235, 0.078, 0.1, 0.085), WHITE]]);
const NECK = merge([[bar([0, -0.03, -0.03], [0, 0.13, 0.1], 0.12, 0.13), COAT], [lump(0, 0.025, 0.085, 0.05, 0.085, 0.05), WHITE]]);
const HEAD = merge([[lump(0, 0.02, 0, 0.1, 0.085, 0.095), COAT], [spike(0.066, 0.18, 0, -0.008, 0.14, Math.PI / 2, 0, 6), COAT], [lump(0, -0.03, 0.09, 0.06, 0.034, 0.085), WHITE], [lump(0, -0.005, 0.226, 0.021, 0.019, 0.018), NOSE],
  ...[-1, 1].flatMap(s => [[spike(0.048, 0.125, s * 0.062, 0.128, -0.015, -0.1, -s * 0.18), COAT], [spike(0.027, 0.05, s * 0.07, 0.175, -0.018, -0.1, -s * 0.18), SOCK], [lump(s * 0.072, -0.018, 0.045, 0.036, 0.04, 0.045), WHITE], [lump(s * 0.056, 0.036, 0.078, 0.014, 0.017, 0.016), NOSE]])]);
const TAIL = merge([[lump(0, 0, -0.13, 0.055, 0.055, 0.15), COAT], [lump(0, 0.012, -0.28, 0.073, 0.073, 0.15), COAT], [lump(0, 0.022, -0.415, 0.052, 0.052, 0.095), WHITE]]);
const THIGH = [merge([[bar([0, 0.05, 0], [0, -0.17, 0], 0.05, 0.062), COAT]]), merge([[bar([0, 0.05, 0.01], [0, -0.17, -0.01], 0.054, 0.075), COAT], [lump(0, 0, 0.005, 0.05, 0.105, 0.08), COAT]])], SHIN = merge([[bar([0, 0.015, 0], [0, -0.165, 0], 0.036, 0.04), SOCK], [lump(0, -0.168, 0.012, 0.025, 0.018, 0.038), SOCK]]);

function buildFox() {
  const root = new THREE.Group(), body = new THREE.Group(), all = []; root.add(body);
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }, put = (parent, g) => { const m = new THREE.Mesh(g, SOLID); m.castShadow = m.receiveShadow = true; parent.add(m); all.push(m); };
  put(body, BODY); const neck = joint(body, 0, 0.47, 0.25), head = joint(neck, 0, 0.15, 0.11), tail = joint(body, 0, 0.45, -0.3), mouth = joint(head, 0, -0.045, 0.2); put(neck, NECK); put(head, HEAD); put(tail, TAIL);
  const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([s, f]) => { const up = joint(body, s * 0.068, 0.355, f * 0.2), low = joint(up, 0, -0.17, f < 0 ? -0.01 : 0); put(up, THIGH[f > 0 ? 0 : 1]); put(low, SHIN); return { up, low, f }; });
  return { root, body, neck, head, tail, mouth, legs, all };
}

export class Foxes extends Deer {
  /** items, chickens, houses: where there is something to take, and how to get there. bright(x, z, far): whether a light pole shines or a campfire burns there, with a fourth number: that many minutes ago. stole(kind): called once it has got away with an egg or a chicken. dropped(kind, where): when it lost that again. */
  constructor(scene, saved, kit) { super(scene, null); Object.assign(this, kit); this.reset(saved); }
  reset(saved) { for (const h of this.herds ?? []) if (h.raid) { this.empty(h); h.raid = null; } super.reset(saved); this.night = saved?.night ?? -1; this.clock = null; this.dens = new Map(); }
  save() { const lost = super.save(); return lost || this.night >= 0 ? { ...lost, night: this.night } : undefined; }
  get tough() { return 1; }
  get girth() { return 0.17; }
  full() { return 1; }
  feeds() { return this.hour >= 20 || this.hour < 5.5; }
  sleeps() { return !this.feeds(); }
  lives(key) { return chance('fox ' + key) < LIVES && this.missing(key) < 1; }
  /** Where the one of an area sleeps: between the trees, away from houses. */
  home(key, i, j) {
    if (this.dens?.has(key)) return this.dens.get(key); let den = null;
    for (let k = 0; k < 60 && !den; k++) { const x = (i + chance(`fx ${key} ${k}`)) * AREA, z = (j + chance(`fz ${key} ${k}`)) * AREA; if (woods(x, z) > 0.85 && Math.hypot(x - START.x, z - START.z) > 60 && !obstaclesAt(x, z).some(o => o.house && Math.hypot(o.x - x, o.z - z) < 45 || Math.hypot(o.x - x, o.z - z) < o.r + 0.5)) den = { x, z }; }
    const at = den && { graze: den, rest: den }; this.dens?.set(key, at); return at;
  }
  settle(key, i, j, pos) {
    if (!this.lives(key)) return null; const spot = this.home(key, i, j); if (!spot) return null; const off = apart(spot.rest, pos); if (off < (this.fresh > 0 ? 45 : NEW) || off > KEEP - 40) return undefined; return this.appear(key, spot, spot.rest);
  }
  appear(key, spot, at) { const h = { key, ...spot, list: [], mode: 'calm', shy: 0, time: 0, still: 0, caught: 0, roam: null, roams: 0, raid: null }; this.add(h, at, 0); this.herds.push(h); this.areas.set(key, h); return h; }
  add(h, at) {
    const look = buildFox(), s = { ...at, herd: h, look, group: look.root, size: 1.12, slips: true, squeeze: 0, y: groundAt(at.x, at.z), turn: Math.random() * 6.283, v: 0, phase: Math.random(), time: Math.random() * 20, wait: Math.random() * 6, goal: null, graze: 0, lie: this.sleeps() ? 1 : 0, up: 0, look2: 0, hurt: 0, stuck: 0, leap: null, near: null, age: 0, start: 0 };
    s.group.scale.setScalar(s.size); s.group.visible = false; this.scene.add(s.group); h.list.push(s); this.list.push(s); return s;
  }
  place(h) { return h.at && (h.shy > 0 || h.caught > 0) ? h.at : this.feeds() && h.roam ? h.roam : h.rest; }
  points(s) { const k = s.size, y = s.group.position.y - s.lie * 0.24 * k, at = (d, h) => ({ x: s.x + Math.sin(s.turn) * d * k, y: y + h * k, z: s.z + Math.cos(s.turn) * d * k }); return [at(-0.2, 0.42), at(0.15, 0.42), at(0.42, 0.6)]; }
  strike(s, power, from) { this.lay(s.herd); s.herd.raid = null; return super.strike(s, power, from); }
  scare(h, x, z) { if (h.raid) { this.lay(h); h.raid = null; h.roam = null; } super.scare(h, x, z); }
  leave(h) { if (h.raid?.loot) this.eat(h); super.leave(h); }

  // ---------- what it steals ----------
  /** The ways to a place for a fox, as points from further out to there, or null when there is none. sly: it can slip through fences and jump over low walls. den: where it comes from. */
  wayIn(p, sly, den) {
    const from = [tile(p.x), tile(p.z)], id = (x, z) => x + ',' + z, seen = new Map([[id(...from), null]]), all = [from]; let best = null, least = Infinity;
    for (let i = 0; i < all.length; i++) {
      const [x, z] = all[i], off = Math.hypot(x - den.x, z - den.z); if ((Math.max(Math.abs(x - from[0]), Math.abs(z - from[1])) >= HOLE || off < 3) && off < least) { least = off; best = all[i]; }
      if (off < 3) break; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const n = [x + a, z + b], k = id(...n); if (seen.has(k) || Math.abs(n[0] - from[0]) > HOLE || Math.abs(n[1] - from[1]) > HOLE || this.houses.barred(x + a / 2, z + b / 2, sly)) continue; seen.set(k, all[i]); all.push(n); }
    }
    if (!best) return null; const way = []; for (let t = best; t; t = seen.get(id(...t))) way.push({ x: t[0], z: t[1] }); return way;
  }
  /** What one from a den could take from around a place, with the way there: a chicken first, when it can get out with that. */
  prize(den, eggs, hens) {
    for (const [list, sly, kind] of [[hens, false, 'chicken'], [eggs, true, 'egg']]) for (const it of list.slice(0, 6)) { if (apart(it, den) > RANGE || this.bright(it.x, it.z, LIGHT, this.ago)) continue; const way = this.wayIn(it, sly, den); if (way) return { kind, it, way, sly }; } return null;
  }
  /** The raids of one night: for each place with chickens or eggs at most one. */
  *raids(night) {
    const eggs = this.items.loose.filter(o => o.kind === 'egg' && o.y < 1.2), hens = this.chickens.list.filter(s => !this.chickens.young(s) && !s.comes), all = [...hens, ...eggs], done = [], mix = list => list.map(o => [Math.random(), o]).sort((a, b) => a[0] - b[0]).map(o => o[1]);
    for (const p of all) {
      if (done.some(o => apart(o, p) < 90)) continue; done.push(p); if (done.length > 6) return; const i = Math.floor(p.x / AREA), j = Math.floor(p.z / AREA); if (chance(`raid ${i} ${j} ${night}`) > HUNTS) continue;
      const dens = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const key = i + a + ',' + (j + b); if (!this.lives(key)) continue; const spot = this.home(key, i + a, j + b); if (spot && apart(spot.rest, p) < RANGE) dens.push({ key, spot }); }
      dens.sort((a, b) => apart(a.spot.rest, p) - apart(b.spot.rest, p)); const close = o => apart(o, p) < 90; for (const { key, spot } of dens.slice(0, 2)) { const prize = this.prize(spot.rest, mix(eggs.filter(close)), mix(hens.filter(close))); if (prize) { yield { key, spot, prize }; break; } }
    }
  }
  /** When it goes out in a night, from 0 to 1. */
  when(night) { return chance('when ' + night); }
  /** Goes out on a raid. slept: that part of the night is over already. */
  hunt(night, who, slept) {
    for (const { key, spot, prize } of [...this.raids(night)]) {
      if (this.guarded?.(prize.it)) { this.warded('a fox'); continue; }
      if (slept || apart(prize.it, who) > AWAKE - 20) { this.grab(prize); this.stole(prize.kind); continue; }
      let h = this.areas.get(key); if (!h?.list.length) { const { way } = prize, far = [spot.rest, way[0]].find(p => apart(p, who) > 75); if (!far) continue; h = this.appear(key, spot, far); }
      if (h.mode === 'flee' || h.shy > 0) continue; Object.assign(h, { mode: 'calm', caught: 0, raid: { ...prize, step: 0, back: false, time: 0, loot: false, look: 0 } }); const s = h.list[0]; s.goal = null; s.rests = false; s.stuck = 0;
    }
  }
  there({ kind, it }) { return kind === 'egg' ? this.items.loose.includes(it) : this.chickens.list.includes(it); }
  /** Takes it away from where it is. */
  grab({ kind, it }) { if (kind === 'egg') this.items.forget(it); else { it.goal = null; it.v = 0; this.chickens.remove(it); } }
  /** Takes what is in its mouth out of there. */
  empty(h) { const m = h.list[0]?.look.mouth; if (m) for (const o of [...m.children]) m.remove(o); }
  /** It lets go of what it carries. */
  lay(h) {
    const r = h.raid, s = h.list[0]; if (!r?.loot || !s) return; r.loot = false; this.empty(h); const at = { x: s.x + Math.sin(s.turn) * 0.4, z: s.z + Math.cos(s.turn) * 0.4 };
    if (r.kind === 'egg') this.items.put({ kind: 'egg', ...at, turn: 0, ...(r.it.laid !== undefined && { laid: r.it.laid }) }); else { const c = r.it; Object.assign(c, at, { home: { ...at }, near: null, goal: null, v: 0, wait: 1, start: 1 }); c.group.rotation.set(0, 0, 0); this.chickens.list.push(c); this.scene.add(c.group); this.chickens.settle(); this.chickens.show(c, 0); }
    this.dropped(r.kind, at);
  }
  eat(h) { const { kind } = h.raid; h.raid.loot = false; this.empty(h); this.stole(kind); }

  update(dt, minutes, who) {
    const slept = this.clock !== null && minutes - this.clock > 20; this.clock = minutes; super.update(dt, minutes, who);
    const night = Math.floor((minutes - 720) / 1440), since = (minutes - 720) % 1440; if (night !== this.night && (this.feeds() || slept) && since >= 570 + this.when(night) * 330) { this.night = night; this.ago = slept ? since - 570 - this.when(night) * 330 : 0; this.hunt(night, who, slept); }      // some time between 21:30 and 3:00
  }
  live(h, dt, who) {
    const r = h.raid, [s] = h.list; if (!s) return;
    if (!r) { if ((h.roams -= dt) <= 0) { h.roams = 50 + Math.random() * 70; const a = Math.random() * 6.283, d = 15 + Math.random() * 45, p = { x: h.rest.x + Math.sin(a) * d, z: h.rest.z + Math.cos(a) * d }; h.roam = woods(p.x, p.z) > 0.2 ? p : h.rest; } return super.live(h, dt, who); }
    const near = apart(s, who); r.time += dt;
    if (near > AWAKE) { if (!r.loot && !r.back && this.there(r)) { this.grab(r); r.loot = true; } if (r.loot) this.eat(h); h.raid = null; Object.assign(s, h.rest); return; }
    if (near < who.noise * 1.15) return this.scare(h, who.x, who.z);
    if (!r.back && !this.there(r) || r.time > 260 || s.stuck > 7) { this.lay(h); h.raid = null; h.roam = h.rest; h.roams = 90; return; }
    if (!r.back && (r.look -= dt) <= 0) { r.look = 1; if (this.bright(s.x, s.z, LIGHT * 0.7)) { h.raid = null; h.roam = h.rest; h.roams = 90; return; } }
    // Along the way in, or back out the same way and home.
    const stops = r.back ? [...r.way].reverse().concat(h.rest) : [...r.way.slice(0, -1), r.it], free = !r.back || r.sly, last = stops.length - 1;
    if (r.step < last && (r.wait = (r.wait ?? 0) - dt) <= 0) { r.wait = 0.3; for (let k = Math.min(last, r.step + 12); k > r.step; k--) if (!this.houses.crosses(s, stops[k], r.sly)) { r.step = k; break; } }
    const to = stops[r.step], far = apart(s, stops[last]), more = near < 6 ? [{ x: who.x, z: who.z, r: 0.4 }] : [];
    if (r.step < last && apart(s, to) < 0.9) r.step++;
    if (r.step === last && far < (r.kind === 'egg' ? 0.5 : 0.75)) { if (r.back) { this.eat(h); h.raid = null; h.roam = h.rest; h.roams = 60; return; } this.take(h); return; }
    if (r.back && r.step === last && far < 6) { this.eat(h); h.raid = null; h.roam = h.rest; h.roams = 60; return; }
    if ((r.rest = (r.rest ?? 0) - dt) > 0) return void this.halt(s, dt);
    this.go(s, to.x, to.z, !r.back && far < 22 ? PACE.sneak : PACE.trot, dt, more, free);
  }
  take(h) {
    const r = h.raid, [s] = h.list, { mouth } = s.look; this.grab(r); Object.assign(r, { loot: true, back: true, step: 0, rest: 1.1 }); s.stuck = 0;
    if (r.kind === 'egg') { const m = handItem('egg'); m.position.set(0, -0.02, 0); mouth.add(m); } else { const { group } = r.it; group.visible = true; group.rotation.set(0, Math.PI / 2, 0.5); group.position.set(0, 0.34, 0).multiplyScalar(-group.scale.y).applyEuler(group.rotation).add({ x: 0, y: -0.07, z: 0.03 }); mouth.add(group); }
  }

  show(s, dt, who) {
    const L = s.look, h = s.herd, k = dt || 1, v = Math.abs(s.v), runs = v > 4.6, floor = groundAt(s.x, s.z, s.y), sly = h.raid && !h.raid.back && v < 2.4; s.time += dt; s.y = dt ? ease(s.y, floor, 12, dt) : floor;
    s.group.position.set(s.x, s.y + s.up, s.z); s.group.rotation.y = s.turn; const go = Math.min(1, v / 0.6), long = 0.55 + v * 0.17; s.phase += s.v / long * dt; const p = s.phase * Math.PI * 2, tight = !!s.near?.list.some(o => o.rails && Math.hypot(o.x - s.x, o.z - s.z) < o.r + 0.55);
    s.lie = ease(s.lie, s.rests && !v && !h.raid ? 1 : 0, 2.6, k); s.squeeze = ease(s.squeeze, tight ? 1 : sly ? 0.45 : 0, 9, k); s.graze = ease(s.graze, h.raid?.rest > 0 || h.mode === 'calm' && !h.raid && !v && !s.rests && s.time % 11 < 4 ? 1 : 0, 6, k); s.start = Math.max(0, s.start - dt * 3); const flat = s.lie, low = s.squeeze * 0.15, air = s.leap ? Math.sin(Math.min(1, s.leap.t) * Math.PI) : 0, wave = Math.min(0.85, 0.32 + v * 0.06) * go * (1 - air);
    L.legs.forEach(({ up, low: shin, f }, i) => { const t = p + (runs ? [0, 0.7, 3.3, 4][i] : [0, Math.PI, Math.PI, 0][i]), bend = Math.max(0, Math.cos(t)) * wave * 1.4, fold = low * 5; up.rotation.x = -Math.sin(t) * wave + (f > 0 ? -air * 1.1 : air * 1.05) - flat * (f > 0 ? 1.45 : 1.3) - fold; shin.rotation.x = bend + (f > 0 ? air * 1.4 : air * 0.3) + flat * 2.7 + fold * 2; });
    L.body.position.y = go * Math.abs(Math.sin(p)) * (runs ? 0.07 : 0.008) - flat * 0.24 - low + Math.sin(s.start * Math.PI) * 0.08; L.body.rotation.x = (runs && !air ? Math.sin(p + 0.6) * 0.1 : 0) + (s.leap ? (s.leap.t - 0.5) * 0.7 * Math.min(1, s.up * 3) : 0);
    const watch = h.mode === 'alert' ? limit(wrap(Math.atan2(who.x - s.x, who.z - s.z) - s.turn), 1.4) : v || s.graze > 0.3 ? 0 : Math.sin(s.time * 0.7) * 0.7; s.look2 = ease(s.look2, flat ? watch * (1 - flat) + flat * 1.3 : watch, 6, k);
    L.neck.rotation.x = s.graze * 1.2 + s.squeeze * 0.75 + (runs ? 0.45 : 0.12) + flat * 0.9; L.neck.rotation.y = s.look2 * 0.5; L.head.rotation.x = -s.graze * 0.35 - s.squeeze * 0.6 - (runs ? 0.4 : 0.1) - flat * 0.6; L.head.rotation.y = s.look2 * 0.5;
    L.tail.rotation.x = (runs ? 0.1 : -0.42) + s.squeeze * 0.3 + flat * 0.15; L.tail.rotation.y = Math.sin(p) * 0.12 * go + Math.sin(s.time * 1.3) * 0.08 + flat * 1.5;
  }
}
/** For readying the shaders at the start, and for looking at it. */
export const foxModel = () => buildFox().root;
