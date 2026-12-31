// Owls. One lives here and there in a forest, high in a tree, and it can be away for a night. When it is dark it hoots, and one that notices danger goes quiet. An arrow or a bullet brings it down, with meat and a feather.
// Nothing is made in advance: where they sit follows from the place and the night, so only the ones that were shot are saved. A shot scares one into another tree, and so does felling its tree or an arrow that lands close by.
import * as THREE from 'three';
import { obstaclesAt, SQUARE } from './world.js';
import { box, drum, merge, SOLID } from './shapes.js';
import { HEARD, hoot } from './sound.js';

/** AREA: at most one lives in a place this large, in metres. LIVES, HOME: how often one lives there at all, and how often it is there that night. TREES: fewer are no forest. SEEN: how far away one is drawn. */
const AREA = 2 * SQUARE, LIVES = 0.85, HOME = 0.45, TREES = 6, SEEN = 110, AGAIN = 3;      // AGAIN: after how many days another one comes where one was shot
/** NIGHT: from and to which hour they hoot. EVERY: how many seconds are between two calls, at least and at most. DANGER: how close it has to be, in metres. HUSH: how long one stays quiet after that, in seconds. SHOT: a shot is heard that far away and keeps them quiet for longer. */
const NIGHT = [20.5, 5.5], EVERY = [9, 24], DANGER = 50, HUSH = 25, SHOT = [180, 90];
/** Flying. SPEED: metres a second. ROUND: how far away the next tree is, at least and at most. STROLL: after how many seconds it changes its tree by itself. CLOSE: how close an arrow has to land. LOW: how low it flies between the trunks. */
const SPEED = 8, ROUND = [20, 60], STROLL = [100, 260], CLOSE = 14, LOW = 1.7, among = ([a, b]) => a + Math.random() * (b - a);
const COAT = '#7d6248', DARK = '#574230', LIGHT = '#cdb693', BEAK = '#e0a63c', BARK = '#5a4331';
const lump = (x, y, z, w, h, l) => { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(w, h, l); g.translate(x, y, z); return g; }, spike = (x, y, z, r, h, tilt) => { const g = new THREE.ConeGeometry(r, h, 4); g.rotateZ(tilt); g.translate(x, y, z); return g; };
const BODY = merge([[lump(0, 0.2, 0, 0.13, 0.19, 0.12), COAT], [lump(0, 0.18, 0.04, 0.1, 0.15, 0.1), LIGHT], [box(0.11, 0.2, 0.03, 0, -0.03, -0.11), DARK], [box(0.03, 0.04, 0.06, -0.05, 0.015, 0.05), BEAK], [box(0.03, 0.04, 0.06, 0.05, 0.015, 0.05), BEAK]]);
const FOLDED = merge([[lump(-0.115, 0.19, -0.02, 0.045, 0.16, 0.1), DARK], [lump(0.115, 0.19, -0.02, 0.045, 0.16, 0.1), DARK]]);
/** An open wing, to the side s. Up on a sitting owl is forward on a flying one. */
const WINGS = [-1, 1].map(s => merge([[box(0.2, 0.2, 0.022, s * 0.1, 0, 0), COAT], [box(0.17, 0.165, 0.016, s * 0.275, 0.012, 0), DARK], [box(0.08, 0.1, 0.01, s * 0.39, 0.03, 0), DARK]]));
const HEAD = merge([[lump(0, 0.08, 0, 0.125, 0.105, 0.115), COAT], [lump(-0.048, 0.085, 0.07, 0.056, 0.06, 0.05), LIGHT], [lump(0.048, 0.085, 0.07, 0.056, 0.06, 0.05), LIGHT], [spike(-0.085, 0.185, 0.02, 0.03, 0.09, 0.35), DARK], [spike(0.085, 0.185, 0.02, 0.03, 0.09, -0.35), DARK], [(() => { const g = new THREE.ConeGeometry(0.018, 0.05, 4); g.rotateX(2.6); g.translate(0, 0.06, 0.125); return g; })(), BEAK]]);
const EYES = merge([-1, 1].flatMap(s => [[drum(0.027, 0.02, s * 0.048, 0.092, 0.115, 8, 'z'), '#ffffff']])), PUPILS = merge([-1, 1].map(s => [drum(0.013, 0.02, s * 0.048, 0.092, 0.122, 6, 'z'), '#17120e'])), BRANCH = merge([[drum(0.035, 1, 0, 0, 0.5, 6, 'z', 0.022), BARK]]);
const GOLD = new THREE.MeshBasicMaterial({ color: '#f2b32c' });
/** A number from 0 to 1 that is always the same for the same text. */
const chance = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

// ---------- flying ----------
const fits = o => o.tree && o.crown > 2.6, bend = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Where it sits in a tree, on the side a. */
const perch = (tree, a) => { const d = tree.r + 0.42; return { tree, d, turn: a, x: tree.x + Math.sin(a) * d, y: Math.min(tree.crown - 0.85, 5.5), z: tree.z + Math.cos(a) * d }; };
/** Where it is on the way, k from 0 to 1. It sinks a little first and comes up again at the end. */
const spot = (a, b, dip, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * dip, z: a.z + (b.z - a.z) * k });
/** Whether nothing solid stands in the way. leaves: whether it also has to stay out of the crowns. */
function clear(all, a, b, dip, leaves) {
  const x = b.x - a.x, z = b.z - a.z, far = Math.hypot(x, z);
  return all.every(o => {
    const k = Math.max(0, Math.min(1, ((o.x - a.x) * x + (o.z - a.z) * z) / far / far)), p = spot(a, b, dip, k), off = Math.hypot(o.x - p.x, o.z - p.z), end = Math.min(k, 1 - k) * far < 1.5; if (o.sheep || off > (o.wide ?? 0) + o.r + 1) return true;
    if (off < o.r + (end ? 0.3 : 0.6) && (o.top ?? 9) > p.y - 0.3 && (o.low ?? 0) < p.y + 0.6) return false; return !leaves || end || !o.wide || off > o.wide || o.crown > p.y + 0.45;
  });
}

// ---------- for testing: a mark on every owl that shows through the trees ----------
const RING = 40, MARKS = { angry: '#ff5a43', den: '#ffffff', calls: '#7dff7a', awake: '#ffd23f', quiet: '#ff5a43', flies: '#ffffff', sleeps: '#9fc4ff' };      // RING: how far below the middle of the picture the words are
export function badge() { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, depthWrite: false, fog: false, toneMapped: false, sizeAttenuation: false })); m.material.map.colorSpace = THREE.SRGBColorSpace; m.scale.set(0.16, 0.1, 1); m.renderOrder = 999; m.userData.ctx = c.getContext('2d'); return m; }
export function label(m, words, state) {
  const key = words + state; if (m.userData.key === key) return; m.userData.key = key; const g = m.userData.ctx; g.clearRect(0, 0, 256, 160); g.strokeStyle = g.fillStyle = MARKS[state]; g.lineWidth = state === 'calls' ? 12 : 7; g.beginPath(); g.arc(128, 60, state === 'calls' ? 44 : 34, 0, 7); g.stroke();
  g.font = '700 38px sans-serif'; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = '#14110d'; g.lineJoin = 'round'; g.strokeText(words, 128, 80 + RING + 22, 244); g.fillText(words, 128, 80 + RING + 22, 244); m.material.map.needsUpdate = true;
}

export class Owls {
  /** marked: whether they show through the trees, for testing. The command /show owl switches it. */
  marked = false;
  /** list: the ones around the player. shot: where one was shot and until which night no other comes. dangers(): what they are afraid of, as [{ x, z }]: enemies, once there are any. */
  constructor(scene, saved) { Object.assign(this, { scene, list: [], areas: new Map(), dangers: () => [], turn: 0, night: 0 }); this.reset(saved); }
  reset(saved) { for (const s of [...this.list]) this.leave(s); this.areas.clear(); this.shot = new Map(Object.entries(saved?.shot ?? {})); }
  save() { const shot = Object.fromEntries([...this.shot].filter(([, n]) => n > this.night)); return Object.keys(shot).length ? { shot } : undefined; }
  young() { return false; }
  /** Looks for the one of an area: which tree it sits in tonight. */
  settle(key, i, j) {
    const { night } = this; if (chance('lives ' + key) > LIVES || (this.shot.get(key) ?? 0) > night || chance(`home ${key} ${night}`) > HOME) return null;
    const side = Math.floor(chance('side ' + key) * 4), x = i * AREA + (side % 2 + 0.5) * SQUARE, z = j * AREA + ((side >> 1) + 0.5) * SQUARE, trees = obstaclesAt(x, z).filter(fits); if (trees.length < TREES) return null;
    const tree = trees.reduce((a, b) => chance(b.tree + night) < chance(a.tree + night) ? b : a), at = perch(tree, chance('way ' + tree.tree) * 6.283), group = new THREE.Group();
    const bird = new THREE.Group(), head = new THREE.Group(), body = new THREE.Mesh(BODY, SOLID), folded = new THREE.Mesh(FOLDED, SOLID), eyes = new THREE.Mesh(EYES, GOLD), wings = WINGS.map((g, k) => { const m = new THREE.Mesh(g, SOLID); m.position.set((k ? 1 : -1) * 0.09, 0.27, -0.03); m.visible = false; return m; }); head.position.y = 0.33; for (const m of [body, ...wings]) m.castShadow = true;
    head.add(new THREE.Mesh(HEAD, SOLID), eyes, new THREE.Mesh(PUPILS, SOLID)); bird.add(body, folded, head, ...wings); bird.rotation.order = 'YXZ'; bird.position.set(at.x, at.y, at.z); bird.rotation.y = at.turn; group.add(bird); group.visible = false; this.scene.add(group);
    const s = { key, home: tree, tree, ...at, group, bird, head, eyes, folded, wings, branches: [], wait: 3 + Math.random() * EVERY[1], hush: 0, check: 2, puff: 0, look: 0, stroll: among(STROLL), scared: 0, from: null, fly: null }; this.branch(s, at); this.list.push(s); return s;
  }
  /** The branch it sits on. The ones it has left stay where they are until it is gone. */
  branch(s, { tree, y, turn, d }) { const m = new THREE.Mesh(BRANCH, SOLID); m.scale.z = d + 0.22; m.position.set(tree.x, y - 0.035, tree.z); m.rotation.y = turn; m.castShadow = true; m.userData.tree = tree.tree; s.group.add(m); s.branches.push(m); }
  /** Looks for another tree with a free way there, and away from what scared it. Gives whether it flies. */
  flee(s) {
    if (s.fly) return false; const { from } = s, home = Math.hypot(s.home.x - s.x, s.home.z - s.z), seen = new Set();
    for (let a = 0; a < 8; a++) for (const o of obstaclesAt(s.x + Math.sin(a * 0.785) * 40, s.z + Math.cos(a * 0.785) * 40)) seen.add(o); for (const o of obstaclesAt(s.x, s.z)) seen.add(o);
    const all = [...seen], good = o => { const far = Math.hypot(o.x - s.x, o.z - s.z); return fits(o) && o.tree !== s.tree.tree && far > ROUND[0] && far < ROUND[1] && Math.hypot(o.x - s.home.x, o.z - s.home.z) < Math.max(ROUND[1], home); };
    const list = all.filter(good).map(o => ({ o, n: Math.random() + (from ? (Math.hypot(o.x - from.x, o.z - from.z) - Math.hypot(s.x - from.x, s.z - from.z)) / 40 : 0) })).sort((a, b) => b.n - a.n).slice(0, 30);
    // Best under the crowns all the way. If there is no such way, then through leaves, but never through a trunk or a wall.
    for (const leaves of [true, false]) for (const { o } of list) {
      const to = perch(o, Math.atan2(s.x - o.x, s.z - o.z) + (Math.random() - 0.5) * 0.8), far = Math.hypot(to.x - s.x, to.z - s.z), dip = Math.max(0, Math.min(1.5, Math.min(s.y, to.y) - LOW)); if (!clear(all, s, to, dip, leaves)) continue;
      s.fly = { x: s.x, y: s.y, z: s.z, turn: s.turn, to, dip, t: 0, time: far / SPEED + 0.6, way: Math.atan2(to.x - s.x, to.z - s.z), beat: 0 }; s.tree = o; s.puff = 0; this.branch(s, to); return true;
    }
    return false;
  }
  /** One moment of a flight. */
  glide(s, dt) {
    const f = s.fly, { to } = f; f.t = Math.min(1, f.t + dt / f.time); const { t } = f, k = t * t * (3 - 2 * t) * 0.35 + t * 0.65, open = Math.min(1, t * f.time / 0.35, (1 - t) * f.time / 0.45);      // open: from 0, sitting, to 1, flying
    Object.assign(s, spot(f, to, f.dip, k)); s.turn = open < 1 ? t < 0.5 ? f.turn + bend(f.way - f.turn) * open : to.turn + bend(f.way - to.turn) * open : f.way;
    f.beat += dt * (t < 0.25 || t > 0.85 ? 26 : Math.sin(f.t * f.time * 2.2) > 0.2 ? 5 : 17); const flap = Math.sin(f.beat) * (t < 0.25 || t > 0.85 ? 0.85 : 0.5) + 0.1; s.wings.forEach((m, i) => { m.visible = true; m.rotation.y = (i ? 1 : -1) * flap * open; m.scale.x = 0.25 + 0.75 * open; }); s.folded.visible = false;
    s.bird.position.set(s.x, s.y, s.z); s.bird.rotation.set(1.25 * open, s.turn, 0); s.head.rotation.set(-1.05 * open, 0, 0); s.look = 0; s.bird.scale.set(1, 1, 1); s.eyes.visible = true;
    if (t < 1) return; s.fly = null; Object.assign(s, to); s.bird.position.set(to.x, to.y, to.z); s.bird.rotation.set(0, to.turn, 0); s.head.rotation.set(0, 0, 0); for (const m of s.wings) m.visible = false; s.folded.visible = true; s.wait = Math.max(s.wait, 4); s.stroll = among(STROLL);
  }
  mark(s, off, dark) {
    if (!this.marked) { if (s.badge) { this.scene.remove(s.badge); s.badge.material.map.dispose(); s.badge.material.dispose(); s.badge = null; } return; } if (!s.badge) { s.badge = badge(); this.scene.add(s.badge); }
    s.badge.position.set(s.x, s.y + 0.25, s.z);    label(s.badge, `${Math.round(off)} m`, s.fly ? 'flies' : !dark ? 'sleeps' : s.hush ? 'quiet' : s.puff ? 'calls' : 'awake');
  }
  leave(s) { if (s.badge) { this.scene.remove(s.badge); s.badge.material.map.dispose(); s.badge.material.dispose(); } this.scene.remove(s.group); this.list.splice(this.list.indexOf(s), 1); }
  points(s) { if (s.fly) { const a = Math.sin(s.turn), b = Math.cos(s.turn); return [[0.12, 0], [0.35, 0], [0.26, 0.24], [0.26, -0.24]].map(([l, w]) => ({ x: s.x + a * l + b * w, y: s.y + 0.1, z: s.z + b * l - a * w })); } return [0.2, 0.4].map(y => ({ x: s.x, y: s.y + y, z: s.z })); }
  /** One comes down. */
  kill(s) { this.leave(s); this.shot.set(s.key, this.night + AGAIN); }
  /** Something loud, like a shot: those that hear it fly to another tree and are quiet for a while. */
  startle(x, z, reach = SHOT[0]) { for (const s of this.list) if (Math.hypot(s.x - x, s.z - z) < reach) { s.hush = Math.max(s.hush, SHOT[1]); if (!s.fly && !s.scared) { s.scared = 0.15 + Math.random() * 0.9; s.from = { x, z }; } } }
  /** An arrow landed there: only the ones close by mind. */
  whizz(x, z) { this.startle(x, z, CLOSE); }
  /** Whether one would hoot now, if nothing scares it. */
  dark(minutes) { const h = minutes / 60 % 24; return h >= NIGHT[0] || h < NIGHT[1]; }
  update(dt, minutes, pos, camera) {
    const night = Math.floor((minutes - 720) / 1440) + 1; if (night !== this.night) { this.night = night; for (const s of [...this.list]) this.leave(s); this.areas.clear(); }      // they change places at noon, when nobody hears them
    // One area a frame, all around the player.
    const n = this.turn++ % 25, i = Math.floor(pos.x / AREA) + n % 5 - 2, j = Math.floor(pos.z / AREA) + Math.floor(n / 5) - 2, key = i + ',' + j; if (!this.areas.has(key)) this.areas.set(key, this.settle(key, i, j));
    const dark = this.dark(minutes), dangers = this.list.length ? this.dangers() : [];
    for (const s of [...this.list]) {
      const dx = pos.x - s.x, dz = pos.z - s.z, off = Math.hypot(dx, dz); if (off > AREA * 5) { this.leave(s); this.areas.delete(s.key); continue; }
      if ((s.check -= dt) <= 0) {      // its tree was felled: it flies to another one, and away for the night if there is none
        s.check = off < SEEN ? 0.4 : 1.5; if (!obstaclesAt(s.tree.x, s.tree.z).some(o => o.tree === s.tree.tree)) { for (const m of s.branches.filter(m => m.userData.tree === s.tree.tree)) { s.group.remove(m); s.branches.splice(s.branches.indexOf(m), 1); } s.fly = null; s.from = pos; s.hush = Math.max(s.hush, SHOT[1]); if (!this.flee(s)) { this.leave(s); continue; } }
      }
      if (s.scared && (s.scared = Math.max(0, s.scared - dt)) === 0) this.flee(s);
      if (dark && !s.hush && !s.fly && (s.stroll -= dt) <= 0) { s.stroll = among(STROLL); s.from = null; this.flee(s); }
      if (dangers.some(o => Math.hypot(o.x - s.x, o.z - s.z) < DANGER)) s.hush = Math.max(s.hush, HUSH); s.hush = Math.max(0, s.hush - dt);
      if (dark && !s.hush && !s.fly && (s.wait -= dt) <= 0) { s.wait = EVERY[0] + Math.random() * (EVERY[1] - EVERY[0]); s.puff = 1; s.calls = (s.calls ?? 0) + 1; if (off < HEARD) { const e = camera.matrixWorld.elements; hoot(off, off < 1 ? 0 : (e[0] * -dx + e[2] * -dz) / off); } }
      if (s.fly) { this.glide(s, dt); s.group.visible = off < SEEN; this.mark(s, off, dark); continue; }
      s.group.visible = off < SEEN; if (!s.group.visible) s.puff = Math.max(0, s.puff - dt / 2.6); this.mark(s, off, dark); if (!s.group.visible) continue;
      // It watches who comes close, and looks around otherwise. A head turns far, but not all the way.
      const watch = off < 25 && (dark || off < 8), want = watch ? Math.atan2(dx, dz) - s.turn : Math.sin(s.wait * 0.7) > 0.4 ? 0.9 : Math.sin(s.wait * 0.7) < -0.4 ? -0.8 : 0, a = Math.max(-2.4, Math.min(2.4, Math.atan2(Math.sin(want), Math.cos(want)))); s.look += (a - s.look) * (1 - Math.exp(-5 * dt)); s.head.rotation.y = s.look;
      s.puff = Math.max(0, s.puff - dt / 2.6); const k = Math.sin(s.puff * Math.PI) * 0.09; s.bird.scale.set(1 + k, 1 - k * 0.4, 1 + k); s.eyes.visible = dark || watch;      // it sleeps by day
    }
  }
}
/** For readying the shaders at the start, and for looking at it. */
export const owlModel = () => { const g = new THREE.Group(), h = new THREE.Group(); h.position.y = 0.33; h.add(new THREE.Mesh(HEAD, SOLID), new THREE.Mesh(EYES, GOLD), new THREE.Mesh(PUPILS, SOLID)); g.add(new THREE.Mesh(BODY, SOLID), h); return g; };
