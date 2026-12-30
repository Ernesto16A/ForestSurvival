// Wolves. Packs of two to four live in some of the larger forests, never close to where the player starts. By day they sleep and run from people, at night they are out: they circle a player who is on foot
// and far from light, then bite in turns. On some nights they go to animals that they can reach through an open gate or a gap, or after a deer, and eat what they kill. Fences, walls, light and vehicles keep them off.
// Some wolves live alone and are almost white. Those can be tamed with bones: a tame one stays where it is left, and foxes and other wolves keep away from there. How they move and find their way comes from deer.js and fox.js.
import * as THREE from 'three';
import { AREA, chance, Deer, ease, limit, NOISE, wrap } from './deer.js';
import { Foxes } from './fox.js';
import { groundAt, obstaclesAt, START, woods } from './world.js';
import { bar, drum, merge, SOLID } from './shapes.js';

/** LIVES: how many forests have some. ALONE: how many of those only one. AWAY: none live closer to the start than this. NEW: they appear no closer to the player than this, KEEP: and are let go further away than this. AWAKE: how far from the player they still move. */
const LIVES = 0.55, ALONE = 0.3, AWAY = 220, NEW = 120, KEEP = 330, AWAKE = 200;
/** What one gives, how much it stands (a fully drawn arrow does 3), and how many bones make it tame. */
export const WOLF = { bones: 1, tough: 6, tame: 3 };
/** RAIDS: on how many nights a pack comes to a place with animals. RANGE: how far it goes for that. LIGHT: how close it comes to a light pole that is on. DEER: how far away it notices deer. MEAL: how many seconds they need for a piece of meat. */
const RAIDS = 0.4, RANGE = 240, LIGHT = 16, DEER = 110, MEAL = 20;
/** BITE: what one bite takes, of 10. CIRCLE: how long they only go around the player. LASTS: how long they try. RING: how far from the player they go around. LOST: how far behind the player a tame one gives up. WATCH: how far around it others stay away. */
const BITE = 1, CIRCLE = 9, LASTS = 45, RING = 9.5, LOST = 60; export const WATCH = 35;
/** What scares a white one so much that it attacks: this close without a bone, or running this close. WARY: from how far away it growls. ANGER: how long it attacks, and how far the player has to go. */
const TOUCH = 5, RUSH = 18, WARY = { [NOISE.still]: 9, [NOISE.crouched]: 3, [NOISE.sneaks]: 5, [NOISE.walks]: 14, [NOISE.runs]: RUSH }, ANGER = 20, FLED = 40;
const PACE = { walk: 1.6, trot: 4.2, run: 7.4, sprint: 11.6 }, apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- how it looks ----------
const NOSE = '#191514', EYE = '#e0b04a', COLLAR = '#b5322b';
const lump = (x, y, z, w, h, l) => { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(w, h, l); g.translate(x, y, z); return g; };
const spike = (r, h, x, y, z, tilt, side = 0, sides = 4) => { const g = new THREE.ConeGeometry(r, h, sides); g.rotateX(tilt); g.rotateZ(side); g.translate(x, y, z); return g; };
const snout = (() => { const g = new THREE.CylinderGeometry(0.043, 0.082, 0.2, 7); g.rotateX(Math.PI / 2); g.translate(0, -0.028, 0.2); return g; })();
/** The parts of a wolf. Those of a pack are gray, the ones that live alone and can be tamed almost white. */
function dress(COAT, DARK, LIGHT_FUR) {
  const BODY = merge([[lump(0, 0.69, 0, 0.165, 0.175, 0.42), COAT], [lump(0, 0.69, 0.27, 0.185, 0.225, 0.22), COAT], [lump(0, 0.69, -0.31, 0.165, 0.185, 0.2), COAT], [lump(0, 0.785, 0, 0.115, 0.115, 0.44), DARK], [lump(0, 0.595, 0.3, 0.13, 0.15, 0.15), LIGHT_FUR]]);
  const NECK = merge([[bar([0, -0.06, -0.07], [0, 0.17, 0.15], 0.24, 0.27), COAT], [lump(0, 0.1, 0.02, 0.15, 0.15, 0.16), DARK], [lump(0, -0.01, 0.13, 0.115, 0.14, 0.09), LIGHT_FUR]]);
  const HEAD = merge([[lump(0, 0.02, 0.01, 0.14, 0.122, 0.145), COAT], [snout, COAT], [lump(0, -0.062, 0.17, 0.057, 0.034, 0.125), LIGHT_FUR], [lump(0, -0.012, 0.305, 0.032, 0.027, 0.022), NOSE],
    ...[-1, 1].flatMap(s => [[spike(0.056, 0.145, s * 0.083, 0.158, -0.035, -0.1, -s * 0.16), DARK], [lump(s * 0.1, -0.035, 0.05, 0.052, 0.068, 0.07), LIGHT_FUR], [lump(s * 0.072, 0.052, 0.122, 0.02, 0.018, 0.018), EYE], [lump(s * 0.075, 0.053, 0.138, 0.009, 0.012, 0.008), NOSE]])]);
  const TAIL = merge([[lump(0, 0, -0.14, 0.055, 0.055, 0.17), COAT], [lump(0, 0.002, -0.32, 0.068, 0.068, 0.17), DARK], [lump(0, 0, -0.46, 0.042, 0.042, 0.075), NOSE]]);
  const THIGH = [merge([[bar([0, 0.09, 0], [0, -0.28, 0], 0.088, 0.105), COAT]]), merge([[bar([0, 0.09, 0.02], [0, -0.28, -0.015], 0.09, 0.12), COAT], [lump(0, 0, 0.01, 0.082, 0.18, 0.135), COAT]])], SHIN = merge([[bar([0, 0.02, 0], [0, -0.27, 0], 0.06, 0.066), LIGHT_FUR], [lump(0, -0.278, 0.022, 0.045, 0.032, 0.066), LIGHT_FUR]]);
  return { BODY, NECK, HEAD, TAIL, THIGH, SHIN };
}
const GRAY = dress('#7d7c79', '#53524f', '#cfcabd'), PALE = dress('#e4ddcb', '#b9a88a', '#f8f4ea');
const BAND = (() => { const g = drum(0.165, 0.055, 0, 0, 0, 10, 'z', 0.17); g.rotateX(-0.72); g.translate(0, 0.085, 0.068); return merge([[g, COLLAR]]); })();

function buildWolf(pale) {
  const { BODY, NECK, HEAD, TAIL, THIGH, SHIN } = pale ? PALE : GRAY;
  const root = new THREE.Group(), body = new THREE.Group(), all = []; root.add(body);
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }, put = (parent, g) => { const m = new THREE.Mesh(g, SOLID); m.castShadow = m.receiveShadow = true; parent.add(m); all.push(m); return m; };
  put(body, BODY); const neck = joint(body, 0, 0.77, 0.38), head = joint(neck, 0, 0.21, 0.19), tail = joint(body, 0, 0.75, -0.46); put(neck, NECK); put(head, HEAD); put(tail, TAIL); const band = put(neck, BAND); band.visible = false;
  const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([s, f]) => { const up = joint(body, s * 0.105, 0.59, f * 0.3), low = joint(up, 0, -0.28, f < 0 ? -0.015 : 0); put(up, THIGH[f > 0 ? 0 : 1]); put(low, SHIN); return { up, low, f }; });
  return { root, body, neck, head, tail, legs, band, all };
}

export class Wolves extends Foxes {
  /** From the game: houses and bright() as for a fox. prizes(): the player's animals that they hunt, as { s, kind }. slay({ s, kind }): takes one of them away and leaves what it gives. deer: the wild ones. venison(at): the meat of a deer. items: what lies around, for the meat. news(text), tell(text): for the player. hit(much), howls(far, side), snarls(far, side). sees(s): called for one that is awake, for others who should run. guarded(at): whether a tame one watches a place. */
  reset(saved) {
    super.reset(saved); this.trust = new Map(Object.entries(saved?.trust ?? {})); for (const f of this.friends ?? []) this.scene.remove(f.group);
    this.friends = (saved?.friends ?? []).map(o => this.adopt(this.make({ x: o.x, z: o.z }), o)); this.voice = 20;
  }
  save() {
    const more = { ...(this.trust.size && { trust: Object.fromEntries(this.trust) }), ...(this.friends.length && { friends: this.friends.map(({ x, z, turn, base, comes }) => ({ x, z, turn, base, ...(comes && { comes }) })) }) }, own = super.save();
    return own || Object.keys(more).length ? { ...own, ...more } : undefined;
  }
  get tough() { return WOLF.tough; }
  get girth() { return 0.25; }
  full(key) { const c = chance('pack ' + key); return c < ALONE ? 1 : 2 + Math.floor((c - ALONE) / (1 - ALONE) * 3); }
  feeds() { return this.hour >= 21 || this.hour < 5.5; }
  lives(key) { return chance('wolf ' + key) < LIVES && this.missing(key) < this.full(key); }
  home(key, i, j) {
    if (this.dens?.has(key)) return this.dens.get(key); let den = null;
    for (let k = 0; k < 60 && !den; k++) { const x = (i + chance(`wx ${key} ${k}`)) * AREA, z = (j + chance(`wz ${key} ${k}`)) * AREA; if (woods(x, z) > 0.9 && Math.hypot(x - START.x, z - START.z) > AWAY && !obstaclesAt(x, z).some(o => o.house && Math.hypot(o.x - x, o.z - z) < 60 || Math.hypot(o.x - x, o.z - z) < o.r + 0.5)) den = { x, z }; }
    const at = den && { graze: den, rest: den }; this.dens?.set(key, at); return at;
  }
  settle(key, i, j, pos) {
    if (!this.lives(key)) return null; const spot = this.home(key, i, j); if (!spot) return null; const off = apart(spot.rest, pos); if (off < (this.fresh > 0 ? 60 : NEW) || off > KEEP - 40) return undefined; return this.appear(key, spot, spot.rest);
  }
  appear(key, spot, at) {
    const h = { key, ...spot, list: [], mode: 'calm', shy: 0, time: 0, still: 0, caught: 0, roam: null, roams: 0, raid: null, prey: null, chase: null, kill: null, cool: 0, hungry: 40 + Math.random() * 120, fed: -1 };
    for (let q = this.full(key) - this.missing(key); q > 0; q--) this.add(h, at); this.herds.push(h); this.areas.set(key, h); return h;
  }
  /** Whether the ones of a forest can be tamed: only one that lives there alone. */
  mild(key) { return this.full(key) === 1; }
  make(at, pale = true) {
    const look = buildWolf(pale), s = { ...at, look, group: look.root, size: 0.96 + Math.random() * 0.1, y: groundAt(at.x, at.z), turn: Math.random() * 6.283, v: 0, phase: Math.random(), time: Math.random() * 20, wait: Math.random() * 6, goal: null, graze: 0, lie: 0, up: 0, look2: 0, hurt: 0, stuck: 0, leap: null, near: null, age: 0, start: 0, snap: 0, low: 0, eats: 0 };
    s.group.scale.setScalar(s.size); s.group.visible = false; this.scene.add(s.group); return s;
  }
  add(h, at) {
    let p = at; for (let t = 0; t < 14; t++) { const a = Math.random() * 6.283, r = 1 + Math.random() * 4; p = { x: at.x + Math.sin(a) * r, z: at.z + Math.cos(a) * r }; if (!obstaclesAt(p.x, p.z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.5) && !h.list.some(s => apart(s, p) < 1.2)) break; }
    const s = this.make(p, this.mild(h.key)); s.herd = h; if (this.sleeps()) s.lie = 1; h.list.push(s); this.list.push(s); return s;
  }
  points(s) { const k = s.size, y = s.group.position.y - s.lie * 0.42 * k, at = (d, h) => ({ x: s.x + Math.sin(s.turn) * d * k, y: y + h * k, z: s.z + Math.cos(s.turn) * d * k }); return [at(-0.35, 0.7), at(0, 0.7), at(0.3, 0.7), at(0.62, 0.95)]; }
  lay() {} empty() {} eat() {}      // a fox carries what it takes, they don't
  /** They stop what they are doing. */
  quit(h, cool = 40) { Object.assign(h, { prey: null, chase: null, kill: null, raid: null, rage: null }); h.cool = Math.max(h.cool, cool); for (const s of h.list) { s.lunge = 0; s.goal = null; s.stuck = 0; s.rests = false; } }
  scare(h, x, z) { this.quit(h, 90); super.scare(h, x, z); }
  /** A white one attacks. hit: somebody hurt it, then it forgets the bones it got. */
  enrage(h, hit = false) { if (hit) this.trust.delete(h.key); if (h.rage) { h.rage.time = 0; return; } this.quit(h, 0); h.mode = 'calm'; h.rage = { time: 0, bite: 0.2, ran: 0, last: null }; const [s] = h.list; s.begs = false; s.eats = 0; if (this.who) this.snarls(apart(s, this.who), this.who.side?.(s) ?? 0); this.tell(hit ? 'The white wolf is hurt and attacks!' : 'The white wolf is scared and attacks!'); }
  startle(x, z, far) { for (const h of [...this.herds]) if (h.list.some(s => Math.hypot(s.x - x, s.z - z) < far)) this.angers(h) ? this.enrage(h) : this.scare(h, x, z); }
  /** Whether a scare makes this one attack. */
  angers(h) { const { who } = this, [s] = h.list; return this.mild(h.key) && !this.trust.has(h.key) && !!who && !!s && !who.safe && apart(s, who) < 50; }
  /** One that is hit fights back when it isn't alone. When one is killed, the others run away. */
  strike(s, power, from) {
    const h = s.herd; if (s.hurt + power < this.tough && h.list.length > 1 && this.feeds() && from && apart(s, from) < 50 && !from.safe) { s.hurt += power; s.start = 1; if (!h.prey) { this.quit(h, 0); h.cool = 0; this.stalk(h, from, CIRCLE - 2); } return false; }
    if (s.hurt + power < this.tough && this.mild(h.key) && from && apart(s, from) < 50 && !from.safe) { s.hurt += power; s.start = 1; this.enrage(h, true); return false; }
    return Deer.prototype.strike.call(this, s, power, from);
  }

  /** A shot: they run from it, but not once they are after the player. */
  shot(pos) { for (const h of [...this.herds]) if (!h.prey && !h.rage && h.list.some(s => apart(s, pos) < 190)) this.angers(h) ? this.enrage(h) : this.scare(h, pos.x, pos.z); }

  // ---------- what they hunt ----------
  when(night) { return chance('pack ' + night); }
  *raids(night) {
    const all = this.prizes().map(o => [Math.random(), o]).sort((a, b) => a[0] - b[0]).map(o => o[1]), done = [];
    for (const { s: p } of all) {
      if (done.some(o => apart(o, p) < 90)) continue; done.push({ x: p.x, z: p.z }); if (done.length > 6) return; const i = Math.floor(p.x / AREA), j = Math.floor(p.z / AREA); if (chance(`hunt ${i} ${j} ${night}`) > RAIDS) continue;
      const dens = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const key = i + a + ',' + (j + b); if (!this.lives(key) || this.full(key) - this.missing(key) < 2) continue; const spot = this.home(key, i + a, j + b); if (spot && apart(spot.rest, p) < RANGE) dens.push({ key, spot }); }
      dens.sort((a, b) => apart(a.spot.rest, p) - apart(b.spot.rest, p)); if (!dens.length) continue; const [{ key, spot }] = dens; let tries = 0;
      for (const o of all) { if (apart(o.s, p) > 90 || this.bright(o.s.x, o.s.z, LIGHT, this.ago)) continue; if (++tries > 6) break; const way = this.wayIn(o.s, false, spot.rest); if (way) { yield { key, spot, prize: { kind: o.kind, it: o.s, way, sly: false } }; break; } }
    }
  }
  there({ it, kind }) { return this.prizes().some(o => o.s === it && o.kind === kind); }
  /** Kills one of the player's animals. seen: what it leaves stays, otherwise they have eaten the meat. */
  grab({ kind, it }, seen = false) { this.slay({ s: it, kind }, seen); }
  hunt(night, who, slept) {
    for (const { key, spot, prize } of [...this.raids(night)]) {
      if (this.guarded(prize.it)) { this.warded('wolves'); continue; }
      if (slept || apart(prize.it, who) > AWAKE - 20) { this.grab(prize); continue; }
      let h = this.areas.get(key); if (!h?.list.length) { const { way } = prize, far = [spot.rest, way[0]].find(p => apart(p, who) > 80); if (!far) continue; h = this.appear(key, spot, far); }
      if (h.mode === 'flee' || h.shy > 0 || h.prey || h.list.length < 2) continue; this.quit(h, 0); Object.assign(h, { mode: 'calm', caught: 0, raid: { ...prize, time: 0, look: 0 } }); for (const s of h.list) { s.step = 0; s.late = h.list.indexOf(s) * 0.7; } this.call(h, who);
    }
  }
  call(h, who) { const m = this.middle(h); this.voice = 45; this.howls(apart(m, who), who.side?.(m) ?? 0); }
  /** They have noticed the player. */
  stalk(h, who, time = 0) { h.prey = { time, turn: Math.random() < 0.5 ? 1 : -1, base: Math.random() * 6.283, bite: 0 }; h.mode = 'calm'; for (const s of h.list) { s.rests = false; s.goal = null; s.lunge = 0; s.stuck = 0; } this.call(h, who); this.tell('Wolves! Get to a light, a house or a vehicle'); }

  update(dt, minutes, who) {
    this.who = who; super.update(dt, minutes, who); if (dt && this.feeds() && (this.voice -= dt) <= 0) { this.voice = 45 + Math.random() * 60; const h = this.herds.filter(h => h.list.length > 1 && !h.kill && !h.raid && h.mode === 'calm').sort((a, b) => apart(this.middle(a), who) - apart(this.middle(b), who))[0]; if (h) this.call(h, who); }
    let left = 0; for (const f of this.friends) { const near = apart(f, who); if (f.comes && near > LOST) { this.stay(f); left++; } if (dt && near < AWAKE) this.heel(f, dt, who, near); f.group.visible = near < 160; if (f.group.visible) this.show(f, dt, who); } if (left) this.news('Your wolf could not keep up and stays where it is');
  }
  live(h, dt, who) {
    if (!h.list.length) return; let near = Infinity; for (const s of h.list) near = Math.min(near, apart(s, who)); if (near > KEEP) return this.leave(h); h.cool = Math.max(0, h.cool - dt); for (const s of h.list) { s.rests = false; if (this.feeds() && h.list.length > 1) this.sees(s); }
    if (near > AWAKE) { if (h.raid && this.there(h.raid)) this.grab(h.raid); if (h.raid || h.prey || h.chase || h.kill || h.rage) { this.quit(h, 60); for (const s of h.list) Object.assign(s, { x: h.rest.x + (h.list.indexOf(s) - 1) * 1.3, z: h.rest.z, near: null }); } return Deer.prototype.live.call(this, h, dt, who); }
    if (h.mode !== 'flee') {
      if (h.rage) return this.fight(h, dt, who, near); if (h.kill) return this.feast(h, dt, who, near); if (h.raid) return this.march(h, dt, who, near); if (h.prey) return this.prowl(h, dt, who, near); if (h.chase) return this.sprint(h, dt, who);
      const [s] = h.list, alone = h.list.length === 1; if (s.eats > 0) { s.eats -= dt; return this.halt(s, dt); }
      if (alone && this.mild(h.key) && who.bone && !who.safe && near < 22 && who.noise !== NOISE.runs) { h.grace = 6; h.warns = 0; return this.beg(s, dt, who, near); } s.begs = false;
      if (alone && this.mild(h.key) && !this.trust.has(h.key)) { h.grace = Math.max(0, (h.grace ?? 0) - dt); if (this.guards(h, s, dt, who, near)) return; }
      if (this.feeds() && !alone && !h.cool && h.mode === 'calm') {
        if (!who.safe && !who.lit && near < Math.min(60, who.noise * 1.8)) return this.stalk(h, who);
        if (h.fed !== this.night && (h.hungry -= dt) <= 0) { h.hungry = 15; const m = this.middle(h), d = this.deer.list.filter(d => apart(d, m) < DEER && d.herd.mode === 'calm' && !this.houses.crosses(m, d)).sort((a, b) => apart(a, m) - apart(b, m))[0]; if (d) { h.chase = { s: d, time: 0, runs: 0 }; return; } }
      }
    } else for (const s of h.list) s.begs = false;
    if ((h.roams -= dt) <= 0) { h.roams = 40 + Math.random() * 60; const a = Math.random() * 6.283, d = 15 + Math.random() * 50, p = { x: h.rest.x + Math.sin(a) * d, z: h.rest.z + Math.cos(a) * d }; h.roam = woods(p.x, p.z) > 0.3 ? p : h.rest; }
    const known = h.list.length === 1 && this.mild(h.key), brave = known || this.feeds() && h.list.length > 1 && !h.cool;      // known: a white one doesn't run from people
 Deer.prototype.live.call(this, h, dt, who.driving ? who : { ...who, noise: brave ? 0 : who.noise * 0.7 });
  }
  /** The others of a pack are in each other's way. */
  others(h, s, who, wide = 0.4) { const more = h.list.filter(o => o !== s && apart(o, s) < 5).map(o => ({ x: o.x, z: o.z, r: 0.3 })); if (wide && apart(who, s) < 6) more.push({ x: who.x, z: who.z, r: wide }); return more; }
  /** Around the player, closer and closer, and then in turns at them. */
  prowl(h, dt, who, near) {
    const p = h.prey, n = h.list.length; p.time += dt; if (who.safe || who.lit || who.driving || n < 2) { if (who.lit) this.tell('The wolves stay out of the light'); return this.scare(h, who.x, who.z); }
    if (p.time > CIRCLE + LASTS || near > 75 || h.list.every(s => s.stuck > 5)) { this.tell('The wolves are gone'); return this.scare(h, who.x, who.z); }
    const fights = p.time > CIRCLE; if (fights && (p.bite -= dt) <= 0) { const s = h.list.filter(s => !s.lunge).sort((a, b) => apart(a, who) - apart(b, who))[0]; if (s) { s.lunge = 3.5; p.bite = 1 + 3 / n; this.snarls(apart(s, who), who.side?.(s) ?? 0); } }
    p.base += p.turn * dt * 0.38; const ring = fights ? RING * 0.6 : RING - p.time * 0.35;
    h.list.forEach((s, i) => {
      const off = apart(s, who);
      if (s.lunge > 0) { s.lunge = Math.max(0, s.lunge - dt); if (off < 1.25) { const high = Math.abs((who.y ?? 0) - s.group.position.y) > 1.2; s.lunge = 0; s.snap = 1; if (!high && !this.houses.crosses(s, who)) this.hit(BITE); return this.halt(s, dt); } this.go(s, who.x, who.z, PACE.run, dt, this.others(h, s, who, 0), false); return; }
      const a = p.base + i / n * 6.283, x = who.x + Math.sin(a) * ring, z = who.z + Math.cos(a) * ring, far = Math.hypot(x - s.x, z - s.z); if (far < 0.7) { this.halt(s, dt); return void this.face(s, who, dt); }
      this.go(s, x, z, far > 9 ? PACE.run : far > 3 ? PACE.trot : 2.6, dt, this.others(h, s, who, 2.2), false);
    });
  }
  /** A white one growls at whoever comes close without a bone. Closer still, or running, and it attacks. Gives whether it is busy with that. */
  guards(h, s, dt, who, near) {
    if (who.safe || h.cool || h.grace || near > (WARY[who.noise] ?? 0) * (h.warns > 0 ? 1.3 : 1)) { h.warns = 0; return false; }
    if (near < TOUCH && who.noise !== NOISE.crouched || who.noise === NOISE.runs && near < RUSH) { h.warns = 0; this.enrage(h); return true; }
    if (!(h.warns > 0)) { h.warns = 0.01; h.voice = 0; this.tell('A white wolf growls. Take a bone in your hand or go away'); } h.warns += dt; if ((h.voice -= dt) <= 0) { h.voice = 3; this.snarls(near, who.side?.(s) ?? 0); } s.goal = null; this.halt(s, dt); this.face(s, who, dt); return true;
  }
  /** One that attacks alone: it bites, jumps back, and comes again. */
  fight(h, dt, who, near) {
    const r = h.rage, [s] = h.list; r.time += dt; if (r.last) r.ran += Math.min(1.5, apart(r.last, who)); r.last = { x: who.x, z: who.z }; if (who.safe || who.driving || who.lit || r.time > ANGER || r.ran > FLED && near > 3 || s.stuck > 5) { this.tell('The white wolf calms down'); this.quit(h, 25); h.roam = h.rest; h.roams = 60; return; }
    if ((r.bite -= dt) > 0) { this.halt(s, dt); return this.face(s, who, dt); }
    if (near < 1.25) { s.snap = 1; r.bite = 2; if (Math.abs((who.y ?? 0) - s.group.position.y) < 1.2 && !this.houses.crosses(s, who)) this.hit(BITE); return this.halt(s, dt); } this.go(s, who.x, who.z, PACE.run, dt, [], false);
  }
  face(s, who, dt) { s.turn += limit(wrap(Math.atan2(who.x - s.x, who.z - s.z) - s.turn), 4 * dt); }
  /** To the animals of the player, each along the same way in. */
  march(h, dt, who, near) {
    const r = h.raid; r.time += dt; if (near < who.noise * 0.6 || (r.look -= dt) <= 0 && (r.look = 1) && h.list.some(s => this.bright(s.x, s.z, LIGHT * 0.7))) return this.scare(h, who.x, who.z);
    if (!this.there(r) || r.time > 260 || h.list.every(s => s.stuck > 7)) { this.quit(h); h.roam = h.rest; h.roams = 90; return; }
    const stops = [...r.way.slice(0, -1), r.it], last = stops.length - 1;
    for (const s of h.list) {
      if ((s.late -= dt) > 0) { this.halt(s, dt); continue; }
      if (s.step < last && (s.peek = (s.peek ?? 0) - dt) <= 0) { s.peek = 0.3; for (let k = Math.min(last, s.step + 12); k > s.step; k--) if (!this.houses.crosses(s, stops[k])) { s.step = k; break; } }
      const to = stops[s.step], far = apart(s, r.it); if (s.step < last && apart(s, to) < 1) s.step++;
      if (s.step === last && far < 1) { s.snap = 1; const at = { x: r.it.x, z: r.it.z }; this.grab(r, true); this.fell(h, at, r.way); return; }
      this.go(s, to.x, to.z, s.step === last && far < 14 ? PACE.run : PACE.trot, dt, this.others(h, s, who).filter(o => apart(o, to) > 0.6), false);
    }
  }
  /** After a deer: quietly until it notices them, and then as fast as they can. */
  sprint(h, dt, who) {
    const c = h.chase, d = c.s; c.time += dt; if (!this.deer.list.includes(d) || c.time > 60 || c.runs > 9) { this.quit(h, 15); h.hungry = 90; return; }
    const least = Math.min(...h.list.map(s => apart(s, d))); if (least < 16 || d.herd.mode === 'flee') c.runs += dt; if (least < 6) this.deer.scare(d.herd, this.middle(h).x, this.middle(h).z);
    for (const s of h.list) { if (apart(s, d) < 1.3) { s.snap = 1; const at = { x: d.x, z: d.z }; h.fed = this.night; this.deer.strike(d, 99, s); this.venison(at); this.fell(h, at); return; } this.go(s, d.x, d.z, c.runs ? PACE.sprint : PACE.trot, dt, this.others(h, s, who).filter(o => apart(o, d) > 1), false); }
  }
  /** Something is dead: they gather around it and eat. */
  fell(h, at, way = null) { this.quit(h, 0); h.kill = { ...at, time: 0, bite: MEAL, way }; for (const s of h.list) s.step = 0; }
  scraps(k) { return this.items.loose.filter(o => o.kind === 'meat' && apart(o, k) < 2.2 && o.y < 1.2); }
  feast(h, dt, who, near) {
    const k = h.kill; k.time += dt; if (near < who.noise * 0.55) { const left = this.scraps(k).length; this.tell(left ? 'The wolves run away and leave the meat' : 'The wolves run away'); return this.scare(h, who.x, who.z); }
    if ((k.bite -= dt) <= 0) { k.bite = MEAL; const o = this.scraps(k)[0]; if (o) this.items.forget(o); } if (k.time > 6 && !this.scraps(k).length) { this.quit(h, 60); h.roam = h.rest; h.roams = 90; return; }
    h.list.forEach((s, i) => { const a = i / h.list.length * 6.283 + 0.6, x = k.x + Math.sin(a) * 0.95, z = k.z + Math.cos(a) * 0.95, far = Math.hypot(x - s.x, z - s.z); s.feeds = far < 0.45 || s.feeds && far < 0.9 || s.stuck > 1; if (s.feeds) { this.halt(s, dt); this.face(s, k, dt); } else this.go(s, x, z, far > 4 ? PACE.trot : PACE.walk, dt, this.others(h, s, who).filter(o => Math.hypot(o.x - x, o.z - z) > 0.6), false); });
  }

  // ---------- tame ones ----------
  /** One that lives alone comes for a bone. */
  beg(s, dt, who, near) { s.begs = true; s.goal = null; s.herd.mode = 'calm'; s.herd.roams = 20; if (near < 1.9) { this.halt(s, dt); return this.face(s, who, dt); } this.go(s, who.x, who.z, near > 9 ? PACE.trot * 0.7 : PACE.walk, dt, [], false); }
  /** Whether it takes a bone now. */
  begging(s) { return !!s.begs && !(s.eats > 0) && this.list.includes(s); }
  /** Gets a bone. Gives how many more it wants: at 0 it is tame. */
  feed(s) {
    const { key } = s.herd, n = (this.trust.get(key) ?? 0) + 1; s.eats = 5; s.v = 0; if (n < WOLF.tame) { this.trust.set(key, n); return WOLF.tame - n; }
    this.trust.delete(key); const h = s.herd; this.lost.set(key, [this.full(key), this.day]); this.list.splice(this.list.indexOf(s), 1); this.herds.splice(this.herds.indexOf(h), 1); this.areas.set(key, null); this.friends.push(this.adopt(s, { x: s.x, z: s.z, turn: s.turn, comes: true })); return 0;
  }
  adopt(s, { turn = 0, base = null, x, z, comes = false }) { Object.assign(s, { herd: { mode: 'calm', list: [s] }, turn, base: base ?? { x, z }, comes, tame: true, begs: false, goal: null, wait: 3, stuck: 0, rests: false }); s.look.band.visible = true; return s; }
  near(pos) { return [...this.friends, ...this.list.filter(s => this.begging(s))].filter(s => apart(s, pos) < 2.8 && Math.abs(pos.y - s.group.position.y) < 1.5); }
  stay(f) { Object.assign(f, { comes: false, base: { x: f.x, z: f.z }, goal: null, wait: 2, stuck: 0 }); }
  /** Tells a tame one to come along or to stay here. */
  bid(f) { if (f.comes) this.stay(f); else Object.assign(f, { comes: true, goal: null, stuck: 0, way: null, rests: false }); return f.comes; }
  watches(p, far = WATCH) { return this.friends.some(f => apart(f, p) < far); }
  /** What a tame one does: it comes along, or walks around at night and lies down by day. */
  heel(f, dt, who, near) {
    if (f.eats > 0) { f.eats -= dt; return this.halt(f, dt); } const more = near < 5 ? [{ x: who.x, z: who.z, r: 0.6 }] : [];
    if (f.comes) {
      if (near < (f.v ? 2 : 3)) { f.stuck = 0; return this.halt(f, dt); } if (!f.way || (f.old -= dt) <= 0) { f.old = 0.4; const p = this.houses.route(f, who); f.way = p === who ? 'straight' : p ?? 'shut'; } if (f.way === 'shut') return this.halt(f, dt);
      const to = f.way.x === undefined ? who : f.way; this.go(f, to.x, to.z, near > 9 ? PACE.run * 1.15 : near > 5 ? PACE.trot : PACE.walk + 1.2, dt, more, false); if (f.stuck > 3) { f.stuck = 0; f.near = { x: f.x, z: f.z, list: [], low: [] }; f.age = 0; } return;
    }
    const night = this.hour >= 20 || this.hour < 6; f.rests = false;
    if (!f.goal) { this.halt(f, dt); f.rests = !night && apart(f, f.base) < 3; if (f.rests || (f.wait -= dt) > 0) return; f.wait = 5 + Math.random() * 12; const a = Math.random() * 6.283, r = night ? 2 + Math.random() * 6 : 0, g = { x: f.base.x + Math.sin(a) * r, z: f.base.z + Math.cos(a) * r }; if (obstaclesAt(g.x, g.z).some(o => Math.hypot(o.x - g.x, o.z - g.z) < o.r + 0.5) || this.houses.crosses(f, g)) return; f.goal = g; f.stuck = 0; }
    if (this.go(f, f.goal.x, f.goal.z, PACE.walk, dt, more, false) < 0.6 || f.stuck > 3) f.goal = null;
  }

  show(s, dt, who) {
    const L = s.look, h = s.herd, k = dt || 1, v = Math.abs(s.v), runs = v > 5, floor = groundAt(s.x, s.z, s.y), feeds = !!h.kill && s.feeds && !v || s.eats > 0; s.time += dt; s.y = dt ? ease(s.y, floor, 12, dt) : floor;
    s.group.position.set(s.x, s.y + s.up, s.z); s.group.rotation.y = s.turn; const go = Math.min(1, v / 0.6), long = 0.85 + v * 0.21; s.phase += s.v / long * dt; const p = s.phase * Math.PI * 2, creeps = !!h.prey && !s.lunge || h.warns > 0;
    s.lie = ease(s.lie, s.rests && !v ? 1 : 0, 3, k); s.low = ease(s.low, creeps ? 1 : 0, 4, k); s.graze = ease(s.graze, feeds ? 1 : 0, 6, k); s.start = Math.max(0, s.start - dt * 3); s.snap = Math.max(0, s.snap - dt * 2.6); const flat = s.lie, air = s.leap ? Math.sin(Math.min(1, s.leap.t) * Math.PI) : 0, wave = Math.min(0.85, 0.3 + v * 0.055) * go * (1 - air), snap = Math.sin(s.snap * Math.PI), sink = s.low * 0.06;
    L.legs.forEach(({ up, low: shin, f }, i) => { const t = p + (runs ? [0, 0.7, 3.3, 4][i] : [0, Math.PI, Math.PI, 0][i]), bend = Math.max(0, Math.cos(t)) * wave * 1.4, fold = sink * 6.5; up.rotation.x = -Math.sin(t) * wave + (f > 0 ? -air * 1.1 - snap * 0.6 : air * 1.05 + snap * 0.35) - flat * (f > 0 ? 1.45 : 1.3) - fold; shin.rotation.x = bend + (f > 0 ? air * 1.4 : air * 0.3) + flat * 2.7 + fold * 2; });
    L.body.position.y = go * Math.abs(Math.sin(p)) * (runs ? 0.1 : 0.01) - flat * 0.41 - sink + Math.sin(s.start * Math.PI) * 0.09 + snap * 0.09; L.body.rotation.x = (runs && !air ? Math.sin(p + 0.6) * 0.1 : 0) + (s.leap ? (s.leap.t - 0.5) * 0.7 * Math.min(1, s.up * 3) : 0) - snap * 0.2;
    const eyes = h.prey || h.rage || h.warns > 0 || s.begs || h.mode === 'alert' || s.tame && !v && apart(s, who) < 7, watch = eyes && !feeds ? limit(wrap(Math.atan2(who.x - s.x, who.z - s.z) - s.turn), 1.5) : v || s.graze > 0.3 ? 0 : Math.sin(s.time * 0.6) * 0.6; s.look2 = ease(s.look2, watch * (1 - flat * 0.5), 6, k);
    L.neck.rotation.x = s.graze * 1.25 + s.low * 0.4 + (runs ? 0.4 : 0.1) + flat * 0.62 + (s.graze > 0.7 ? Math.sin(s.time * 7) * 0.06 : 0); L.neck.rotation.y = s.look2 * 0.5; L.head.rotation.x = -s.graze * 0.35 - s.low * 0.4 - (runs ? 0.36 : 0.08) - flat * 0.45 + snap * 0.35; L.head.rotation.y = s.look2 * 0.5;
    const glad = s.tame && apart(s, who) < 6 || s.begs; L.tail.rotation.x = (runs ? 0.05 : -0.75) + s.low * 0.3 + flat * 0.35 + (glad ? 0.55 : 0); L.tail.rotation.y = Math.sin(p) * 0.1 * go + (glad && !flat ? Math.sin(s.time * 11) * 0.45 : Math.sin(s.time * 1.2) * 0.08);
  }
}
/** For readying the shaders at the start, and for looking at it. */
export const wolfModel = (tame = false) => { const { root, band } = buildWolf(tame); band.visible = tame; return root; };
