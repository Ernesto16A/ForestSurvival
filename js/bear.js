// Bears. One lives in a few of the larger forests, never close to where the player starts. By day it walks from berry bush to berry bush and eats them empty, at night it sleeps.
// It growls at whoever comes close. Who stays, runs past, hits it or takes berries near it is attacked. It is a bit faster than a running player, but gives up after a while.
// How it moves, appears and is let go comes from deer.js. It can't get over fences or into houses, and leaves vehicles alone.
import * as THREE from 'three';
import { AREA, chance, Deer, ease, limit, NOISE, wrap } from './deer.js';
import { groundAt, obstaclesAt, START, woods } from './world.js';
import { bar, merge, SOLID } from './shapes.js';

/** LIVES: how many forests have one. AWAY: none lives closer to the start than this. NEW: it appears no closer to the player than this, KEEP: and is let go further away than this. AWAKE: how far from the player it still moves. */
const LIVES = 0.4, AWAY = 260, NEW = 130, KEEP = 330, AWAKE = 200;
/** What one gives, and how much it stands: a fully drawn arrow does 3, so 8 of them. shot: what a bullet does, from any gun, so 10. sword: how much more a sword does than elsewhere, so 6 hits with steel. */
export const BEAR = { meat: 6, tough: 24, shot: 2.4, sword: 4 / 3 };
/** How close somebody can come before it growls. GUARDS: how far away it still minds somebody at a berry bush. */
const NOTICE = { [NOISE.still]: 12, [NOISE.crouched]: 5, [NOISE.sneaks]: 7, [NOISE.walks]: 16, [NOISE.runs]: 24 }, CLOSE = 6, GUARDS = 25, PATIENCE = 3.5;
/** HIT: what one blow takes, of 10. BLOW: seconds between two. GIVES_UP: after the player has gone this far, in metres, or after TIRED seconds without a blow. */
const HIT = 2, BLOW = 1.5, GIVES_UP = 60, TIRED = 22, REACH = 2.1, COOL = 40;
const PACE = { walk: 1.5, home: 3, charge: 7.2 }, apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- how it looks ----------
const COAT = '#6b472c', DARK = '#50331f', MUZZLE = '#a88058', NOSE = '#191210', CLAW = '#d9cbb0';
const lump = (x, y, z, w, h, l) => { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(w, h, l); g.translate(x, y, z); return g; };
const snout = (() => { const g = new THREE.CylinderGeometry(0.075, 0.125, 0.24, 7); g.rotateX(Math.PI / 2); g.translate(0, -0.055, 0.26); return g; })();
const RUMP = merge([[lump(0, 0.03, -0.02, 0.4, 0.42, 0.42), COAT], [lump(0, 0.1, -0.41, 0.07, 0.07, 0.06), DARK]]);
const TRUNK = merge([[lump(0, 0.06, 0.5, 0.41, 0.42, 0.72), COAT], [lump(0, 0.12, 0.92, 0.37, 0.42, 0.42), COAT], [lump(0, 0.3, 0.84, 0.25, 0.3, 0.4), DARK], [lump(0, -0.1, 0.5, 0.33, 0.33, 0.55), DARK]]);
const NECK = merge([[lump(0, 0.02, 0.1, 0.245, 0.27, 0.3), COAT]]);
const HEAD = merge([[lump(0, 0, 0.05, 0.215, 0.205, 0.22), COAT], [snout, MUZZLE], [lump(0, -0.015, 0.385, 0.045, 0.036, 0.03), NOSE], ...[-1, 1].flatMap(s => [[lump(s * 0.155, 0.17, -0.02, 0.07, 0.075, 0.045), DARK], [lump(s * 0.155, 0.168, 0.012, 0.042, 0.046, 0.03), MUZZLE], [lump(s * 0.1, 0.055, 0.225, 0.024, 0.028, 0.02), NOSE]])]);
const UPPER = [merge([[bar([0, 0.12, 0], [0, -0.4, 0], 0.21, 0.24), COAT], [lump(0, 0.03, 0, 0.17, 0.25, 0.2), COAT]]), merge([[bar([0, 0.1, 0.02], [0, -0.4, -0.02], 0.22, 0.26), COAT], [lump(0, 0.02, 0.02, 0.19, 0.29, 0.25), COAT]])];
const PAW = merge([[bar([0, 0.04, 0], [0, -0.34, 0], 0.17, 0.19), DARK], [lump(0, -0.345, 0.055, 0.115, 0.06, 0.16), DARK], ...[-0.06, 0, 0.06].map(x => [lump(x, -0.36, 0.205, 0.014, 0.014, 0.035), CLAW])]);

function buildBear() {
  const root = new THREE.Group(), body = new THREE.Group(), all = []; root.add(body);
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }, put = (parent, g) => { const m = new THREE.Mesh(g, SOLID); m.castShadow = m.receiveShadow = true; parent.add(m); all.push(m); };
  const hips = joint(body, 0, 0.82, -0.5), front = joint(hips, 0, 0, 0); put(hips, RUMP); put(front, TRUNK); const neck = joint(front, 0, 0.16, 1.18), head = joint(neck, 0, 0.03, 0.3); put(neck, NECK); put(head, HEAD);
  const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([s, f]) => { const up = f > 0 ? joint(front, s * 0.23, -0.04, 0.95) : joint(body, s * 0.22, 0.78, -0.5), low = joint(up, 0, -0.4, f < 0 ? -0.02 : 0); put(up, UPPER[f > 0 ? 0 : 1]); put(low, PAW); return { up, low, f, s }; });
  return { root, body, hips, front, neck, head, legs, all };
}

const FIRE = 14;      // how far it keeps away from a campfire that burns, in metres
export class Bears extends Deer {
  /** bushes: what it eats. minutes(): the time. hit(much): the player gets a blow. growls(far, side): its voice. tell(text): a note for the player. sees(s): called while it is awake, for others who should run. */
  constructor(scene, saved, kit) { super(scene, null); Object.assign(this, kit); this.reset(saved); }
  reset(saved) { super.reset(saved); this.dens = new Map(); }
  lives(key) { return chance('bear ' + key) < LIVES && !(this.missing(key) > 0); }
  get tough() { return BEAR.tough; }
  get girth() { return 0.42; }
  get nimble() { return 0.32; }
  full() { return 1; }
  feeds() { return this.hour >= 6.5 && this.hour < 20.5; }
  sleeps() { return !this.feeds(); }
  startle() {}      // a shot somewhere doesn't frighten it
  home(key, i, j) {
    if (this.dens.has(key)) return this.dens.get(key); let den = null, tries = 0;
    for (let k = 0; k < 60 && tries < 4; k++) { const x = (i + chance(`bx ${key} ${k}`)) * AREA, z = (j + chance(`bz ${key} ${k}`)) * AREA; if (woods(x, z) < 0.9 || Math.hypot(x - START.x, z - START.z) < AWAY || obstaclesAt(x, z).some(o => o.house && Math.hypot(o.x - x, o.z - z) < 60 || Math.hypot(o.x - x, o.z - z) < o.r + 0.9)) continue; tries++; den ??= { x, z }; if (this.bushes.at(x, z).length > 2) { den = { x, z }; break; } }
    const at = den && { graze: den, rest: den }; this.dens.set(key, at); return at;
  }
  settle(key, i, j, pos) {
    if (chance('bear ' + key) >= LIVES || this.missing(key) > 0) return null; const spot = this.home(key, i, j); if (!spot) return null; const off = apart(spot.rest, pos); if (off < (this.fresh > 0 ? 60 : NEW) || off > KEEP - 40) return undefined;
    const h = { key, ...spot, list: [], mode: 'calm', time: 0, cool: 0, wait: 0, bush: null, eat: 0 }; this.add(h, spot.rest); this.herds.push(h); return h;
  }
  add(h, at) {
    const look = buildBear(), s = { ...at, herd: h, look, group: look.root, size: 1, y: groundAt(at.x, at.z), turn: Math.random() * 6.283, v: 0, phase: Math.random(), time: Math.random() * 20, wait: Math.random() * 4, goal: null, graze: 0, lie: this.sleeps() ? 1 : 0, rise: 0, swipe: 0, hand: 0, up: 0, look2: 0, hurt: 0, stuck: 0, leap: null, near: null, age: 0, start: 0 };
    s.group.visible = false; this.scene.add(s.group); h.list.push(s); this.list.push(s); return s;
  }
  points(s) { const y = s.group.position.y - s.lie * 0.5, r = s.rise, at = (d, h) => ({ x: s.x + Math.sin(s.turn) * d, y: y + h, z: s.z + Math.cos(s.turn) * d }); return r > 0.5 ? [at(-0.45, 0.85), at(-0.25, 1.3), at(-0.05, 1.75), at(0.05, 2.15)] : [at(-0.5, 0.85), at(0, 0.88), at(0.45, 0.95), at(0.98, 1.02)]; }
  reach(pos) { return this.list.filter(s => apart(s, pos) < 2.8 && Math.abs(pos.y - s.group.position.y) < 1.5); }
  strike(s, power) {
    const h = s.herd; s.hurt += power; s.start = 1; if (s.hurt < this.tough - 0.01) { this.charge(h, true); return false; }
    this.lost.set(h.key, [1, this.day]); this.drop(s); this.herds.splice(this.herds.indexOf(h), 1); this.areas.set(h.key, null); return true;
  }
  asleep(s) { return s.lie > 0.5; }
  /** Somebody takes berries here. */
  guard(x, z) { for (const h of this.herds) { const [s] = h.list; if (s && !this.asleep(s) && Math.hypot(s.x - x, s.z - z) < GUARDS) this.charge(h); } }
  /** Whether a bear that is awake is around a place. */
  about(p, far) { return this.list.some(s => !this.asleep(s) && Math.hypot(s.x - p.x, s.z - p.z) < far); }
  roar(s, who, much = 1) { this.growls(apart(s, who), who.side?.(s) ?? 0, much); }
  charge(h) { const [s] = h.list; if (!s || h.mode === 'charge') { h.since = 0; return; } Object.assign(h, { mode: 'charge', since: 0, ran: 0, last: null, cool: 0, bush: null, tell: true }); s.goal = null; s.rests = false; s.stuck = 0; s.blow = 0.3; }
  /** It keeps away from a campfire: it goes the other way. */
  shuns(h, s, f) { const a = Math.atan2(s.x - f.x, s.z - f.z); Object.assign(h, { mode: 'calm', cool: Math.max(h.cool, 8), bush: null, next: null }); s.goal = { x: f.x + Math.sin(a) * (FIRE + 14), z: f.z + Math.cos(a) * (FIRE + 14) }; s.stuck = 0; s.wait = 4; }
  /** It has had enough and goes back to its forest. */
  calm(h, cool = COOL) { const [s] = h.list; Object.assign(h, { mode: 'calm', cool, bush: null }); s.goal = { ...h.rest }; s.stuck = 0; }

  live(h, dt, who) {
    const [s] = h.list; if (!s) return; const near = apart(s, who); if (near > KEEP) return this.leave(h);
    h.cool = Math.max(0, h.cool - dt); if (near > AWAKE) { if (h.mode !== 'calm') this.calm(h, 0); return; }
    if (!this.asleep(s)) this.sees(s);
    const more = near < 5 && h.mode !== 'charge' ? [{ x: who.x, z: who.z, r: 0.6 }] : []; if (h.mode === 'charge') return this.hunt(h, s, near, dt, who);
    const sees = (NOTICE[who.noise] ?? 0) * (this.asleep(s) ? 0.35 : h.cool ? 0.5 : 1), fire = h.mode === 'calm' && !this.asleep(s) && this.hearth(s.x, s.z, FIRE); s.rests = false;
    if (fire && !(s.goal && apart(s.goal, fire) > FIRE)) this.shuns(h, s, fire);
    if (h.mode === 'warn') {
      this.halt(s, dt); this.face(s, who, dt); h.time += dt; if ((h.voice -= dt) <= 0) { h.voice = 2.6; this.roar(s, who); }
      if (near > h.ref + 0.8) { h.ref = near; h.time = Math.min(h.time, 1.5); }      // whoever goes away is left alone
      if (who.safe ? h.time > 2 : near > Math.max(sees, 12) + 4) return this.calm(h, 6);
      if (!who.safe && (near < CLOSE || who.noise === NOISE.runs && near < h.ref + 0.2 && near < 18 || h.time > PATIENCE && near < 17)) this.charge(h); return;
    }
    if (!who.safe && near < sees) { if (near < (this.asleep(s) ? 3 : CLOSE - 1.5) || who.noise === NOISE.runs && near < 14) return this.charge(h); Object.assign(h, { mode: 'warn', time: 0, voice: 0.25, ref: near, bush: null }); s.goal = null; this.tell('A bear growls at you. Go away slowly'); return; }
    if (this.sleeps() && !s.goal && apart(s, h.rest) < 6) { this.halt(s, dt); s.rests = true; return; }
    if (!s.goal) {
      this.halt(s, dt); if ((s.wait -= dt) > 0 || this.asleep(s)) return; if (h.bush) { if (this.bushes.stands(h.bush) && this.bushes.ripe(h.bush)) this.bushes.pick(h.bush, this.minutes()); h.bush = null; }
      if (this.sleeps()) s.goal = { ...h.rest }; else {
        const full = this.bushes.at(s.x, s.z).filter(b => this.bushes.ripe(b) && apart(b, h.rest) < 60 && !this.hearth(b.x, b.z, FIRE + 2)); if (full.length && Math.random() < 0.6) { const b = full.sort((a, b) => apart(a, s) - apart(b, s))[Math.floor(Math.random() * Math.min(3, full.length))]; h.next = b; s.goal = { x: b.x, z: b.z }; }
        else { const a = Math.random() * 6.283, r = 8 + Math.random() * 40, g = { x: h.rest.x + Math.sin(a) * r, z: h.rest.z + Math.cos(a) * r }; h.next = null; if (woods(g.x, g.z) < 0.4 || this.hearth(g.x, g.z, FIRE + 2) || obstaclesAt(g.x, g.z).some(o => Math.hypot(o.x - g.x, o.z - g.z) < o.r + 0.9)) return; s.goal = g; }
      }
      s.stuck = 0;
    }
    const left = this.go(s, s.goal.x, s.goal.z, h.cool > 6 ? PACE.home : PACE.walk, dt, more, false), eats = h.next && s.goal.x === h.next.x; if (left < (eats ? 1.25 : 1) || s.stuck > 5) { if (eats && left < 1.4) h.bush = h.next; h.next = null; s.goal = null; s.stuck = 0; s.wait = h.bush ? 7 : 3 + Math.random() * 9; }
  }
  /** Turns towards somebody. */
  face(s, who, dt) { s.turn += limit(wrap(Math.atan2(who.x - s.x, who.z - s.z) - s.turn), 2.6 * dt); return Math.abs(wrap(Math.atan2(who.x - s.x, who.z - s.z) - s.turn)); }
  /** It runs after the player and hits. */
  hunt(h, s, near, dt, who) {
    if (h.tell) { h.tell = false; if (who.safe) return this.calm(h, 6); this.roar(s, who, 1.5); this.tell('The bear attacks!'); }
    h.since += dt; if (h.last) h.ran += Math.min(1.5, apart(h.last, who)); h.last = { x: who.x, z: who.z }; s.blow = Math.max(0, s.blow - dt); const high = Math.abs((who.y ?? 0) - s.group.position.y) > 1.3;
    if (who.safe || h.ran > GIVES_UP && near > REACH || h.since > TIRED || s.stuck > 4 || h.since > 9 && (high || this.walled(s, who))) { this.tell(who.fire ? 'The bear stays away from the fire' : 'The bear gives up'); return this.calm(h); }
    if (s.swings > 0) { this.halt(s, dt); this.face(s, who, dt); if ((s.swings -= dt) <= 0 && near < REACH + 0.35 && !high && !this.walled(s, who)) { this.hit(HIT); h.since = 0; } return; }
    if (near < REACH - 0.25) { this.halt(s, dt); s.stuck = this.walled(s, who) ? s.stuck + dt : 0; if (this.face(s, who, dt) < 0.7 && !s.blow && !high && !this.walled(s, who)) { s.blow = BLOW; s.swings = 0.28; s.swipe = 1; s.hand ^= 1; } return; }
    this.go(s, who.x, who.z, PACE.charge, dt, [], false);
  }

  show(s, dt, who) {
    const L = s.look, h = s.herd, k = dt || 1, v = Math.abs(s.v), runs = v > 4, floor = groundAt(s.x, s.z, s.y); s.time += dt; s.y = dt ? ease(s.y, floor, 12, dt) : floor; s.group.position.set(s.x, s.y, s.z); s.group.rotation.y = s.turn;
    const go = Math.min(1, v / 0.7), long = 1.15 + v * 0.22; s.phase += s.v / long * dt; const p = s.phase * Math.PI * 2, eats = !!h.bush && !v;
    s.lie = ease(s.lie, s.rests && !v && h.mode === 'calm' ? 1 : 0, h.mode === 'calm' ? 2 : 6, k); s.rise = ease(s.rise, h.mode === 'warn' && v < 0.3 ? 1 : 0, 4.5, k); s.graze = ease(s.graze, eats ? 1 : 0, 3, k); s.start = Math.max(0, s.start - dt * 3); s.swipe = Math.max(0, s.swipe - dt * 2.1);
    const flat = s.lie, up = s.rise, hit = Math.sin(Math.min(1, s.swipe) * Math.PI), wave = Math.min(0.75, 0.3 + v * 0.06) * go;
    L.legs.forEach(({ up: top, low, f, s: side }, i) => {
      const t = p + (runs ? [0, 0.6, 3.3, 3.9][i] : [0, Math.PI, Math.PI * 1.5, Math.PI / 2][i]), bend = Math.max(0, Math.cos(t)) * wave * 1.2, paw = f > 0 && (side > 0) === !!s.hand ? hit : 0;
      top.rotation.x = -Math.sin(t) * wave - flat * (f > 0 ? 1.42 : 1.35) + (f > 0 ? up * 0.55 - paw * 1.7 : -up * 0.12 - hit * 0.1); top.rotation.z = f > 0 ? side * up * 0.12 - side * paw * 0.35 : side * flat * 0.18; low.rotation.x = bend + flat * (f > 0 ? 1.35 : 2.5) - (f > 0 ? up * 0.7 : 0) + paw * 0.3;
    });
    L.body.position.y = go * Math.abs(Math.sin(p)) * (runs ? 0.09 : 0.02) - flat * 0.48 + Math.sin(s.start * Math.PI) * 0.05; L.body.rotation.x = runs ? Math.sin(p + 0.6) * 0.1 : 0; L.body.rotation.z = go * Math.sin(p) * (runs ? 0 : 0.035);
    L.front.rotation.x = L.hips.rotation.x = 0; L.front.rotation.x = -up * 1.12 - hit * 0.3 + s.graze * 0.04 + flat * 0.03 + Math.sin(s.time * 1.6) * 0.012; L.hips.position.y = 0.82 - up * 0.04;
    const watch = h.mode !== 'calm' ? limit(wrap(Math.atan2(who.x - s.x, who.z - s.z) - s.turn), 0.9) : v || s.graze > 0.3 || flat > 0.5 ? 0 : Math.sin(s.time * 0.5) * 0.55; s.look2 = ease(s.look2, watch, 5, k); const growl = up * Math.sin(s.time * 21) * 0.02;
    L.neck.rotation.x = 0.12 + up * 0.75 + s.graze * (0.35 + Math.sin(s.time * 4) * 0.08) + (runs ? 0.1 : 0) + flat * 0.42 + growl; L.neck.rotation.y = s.look2 * 0.5; L.head.rotation.x = up * 0.3 - (runs ? 0.12 : 0) - flat * 0.25 + s.graze * 0.15 - hit * 0.2; L.head.rotation.y = s.look2 * 0.5;
  }
}
/** For readying the shaders at the start, and for looking at it. */
export const bearModel = () => buildBear().root;
