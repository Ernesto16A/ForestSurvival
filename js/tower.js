// The monument: a tower that is built in three stages, far out in the direction the player went furthest. Its place is chosen once with the laptop, see main.js and frontier.js. Goods get into it by hand, or by themselves
// from the yard in front of it: from the ground, from heaps, and off vehicles that stand there. After the first stage it has a tap for liquids (hoses.js), after the second a socket for a cable (power.js) that its clock runs on, and at the end a light on top.
// Seen from above before turning, the door and the yard are along +z, the tap is beside the door, and the socket is on the side at -x.
import * as THREE from 'three';
import { groundAt, setPlaced, setStrips } from './world.js';
import { GHOST } from './fires.js';
import { bar, box, CREAM, drum, knob, merge, SOLID } from './shapes.js';
import { haze } from './lamps.js';
import { tapModel } from './wells.js';
import { inCrate, isMass, LIQUIDS, LITRES, nameOf, namesOf, unpacked } from './items.js';
import { bang, toll } from './sound.js';

/** The stages: needs: goods, wet: liquids in tens of litres, which come through the tap. gives: what is there afterwards. */
export const STAGES = [
  { name: 'the base', needs: { stone: 480, log: 48, plank: 144, beam: 48 }, wet: {}, gives: 'It has a tap now. Bring the liquids with a tanker and a hose' },
  { name: 'the clock', needs: { beam: 72, glass: 96, copper: 96, brass: 48, cable: 48, circuit: 24 }, wet: { water: 1000, bitumen: 500 }, gives: 'It has a socket now. With a cable from a generator the clock runs, and the bell rings at noon and at midnight' },
  { name: 'the top', needs: { engine3: 6, turbo: 6, rubber: 48, plastic: 48, screen: 12, wool: 24, gunpowder: 48 }, wet: { fuel: 500 }, gives: 'The tower is finished' },
];
/** WIDE: half the base. YARD: the yard, half its width and from where to where. TAP, SOCKET: where they are. SIGHT: how far away its light can be seen, NEAR: how far off it is still drawn where it is. */
const WIDE = 4, YARD = { hw: 8, from: 6, to: 18 }, TAP = [2.6, 0.84, 4.57], SOCKET = [-4.45, 0], SIGHT = 3000, NEAR = 360, HELP = 300, EVERY = 0.2, TAKES = 2, STROKES = 12, BETWEEN = 1.9, NOON = 720, PARTY = 21 * 60, SHOW = 80;      // HELP: how close a worker has to live to help. EVERY, TAKES: so many things come off the yard at once. BETWEEN: seconds from stroke to stroke. PARTY: when the fireworks start, SHOW: for how many seconds
const STONES = ['#a39e93', '#b3aea2', '#948f85', '#aaa498'], STEEL = '#4a555d', DARK = '#33393f', COPPER = '#b8673c', GREEN = '#5f927c', BRASS = '#d2a544', WOOD = '#7a5232', BOARDS = ['#a8743f', '#96683a'], TAR = '#3a3a40', RED = '#b8432c', TEAL = '#2c7486', PALE = '#c9d3d6';
const PANE = new THREE.MeshLambertMaterial({ color: '#a9d4dc', transparent: true, opacity: 0.45, depthWrite: false, flatShading: true }), SHINING = new THREE.MeshBasicMaterial({ color: '#fff0c4', toneMapped: false, fog: false }), RAY = new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, vertexColors: true });
const four = f => [0, 1, 2, 3].flatMap(k => f(k).map(([g, c]) => { g.rotateY(k * Math.PI / 2); return [g, c]; })), pyramid = (low, top, h, y) => { const g = new THREE.CylinderGeometry(top * Math.SQRT2, low * Math.SQRT2, h, 4); g.rotateY(Math.PI / 4); g.translate(0, y + h / 2, 0); return g; };

/** What each stage looks like: pieces in the order they appear, each a list of [shape, colour]. glass: seen through. Those of the scaffolding go away at the end. */
const range = n => Array.from({ length: n }, (_, i) => i);
function first() {
  const out = [], props = [];
  out.push([[box(9.4, 0.2, 9.4, 0, 0.1, 0), STONES[2]]]);
  for (const i of range(15)) for (const k of range(4)) { const y = 0.45 + i * 0.5, long = 2 * WIDE - 0.5 * (1 + (i + k) % 2) + 0.24, g = box(long, 0.47, 0.5, 0, y, WIDE - 0.25 - i % 2 * 0.03); g.rotateY(k * Math.PI / 2); out.push([[g, STONES[(i * 3 + k) % 4]]]); }
  for (const i of range(5)) out.push(four(() => [[box(0.6, 1.5, 0.6, WIDE - 0.1, 0.95 + i * 1.5, WIDE - 0.1), STEEL], [box(0.72, 0.1, 0.72, WIDE - 0.1, 1.6 + i * 1.5, WIDE - 0.1), DARK]]));
  out.push([[box(1.9, 2.7, 0.14, 0, 1.55, WIDE + 0.02), DARK], [box(0.8, 2.45, 0.16, -0.41, 1.43, WIDE + 0.05), BOARDS[0]], [box(0.8, 2.45, 0.16, 0.41, 1.43, WIDE + 0.05), BOARDS[1]], [box(0.05, 0.3, 0.1, 0.1, 1.4, WIDE + 0.16), BRASS]]);
  out.push([[box(8.6, 0.35, 8.6, 0, 7.9, 0), STONES[1]]]);
  for (const s of [-1, 1]) for (const x of [-1, 1]) props.push([[drum(0.09, 8.4, s * 5.1, 4.2, x * 2.4, 7), WOOD]]);
  for (const x of [-2.4, 2.4]) props.push([[drum(0.09, 8.4, x, 4.2, -5.1, 7), WOOD]]);
  for (const y of [3.6, 6.4]) { for (const s of [-1, 1]) props.push([[box(0.9, 0.07, 6.4, s * 4.75, y, 0), BOARDS[y > 5 ? 0 : 1]], [box(0.07, 0.12, 6.4, s * 5.1, y + 0.9, 0), WOOD]]); props.push([[box(6.4, 0.07, 0.9, 0, y, -4.75), BOARDS[y > 5 ? 1 : 0]], [box(6.4, 0.12, 0.07, 0, y + 0.9, -5.1), WOOD]]); }
  return { out, props };
}
const HALF = 2.4, FACE = 29, LAMP = 36.4;      // HALF: half the shaft. FACE: the middle of the clock. LAMP: how high the light is
function second() {
  const out = [];
  for (const [x, z, w, l] of [[0, -6.6, 18, 4.4], [-7, 0.8, 4, 10.4], [7, 0.8, 4, 10.4], [0, 5.35, 10, 1.3], [-4.5, 12, 9, 12], [4.5, 12, 9, 12]]) out.push([[box(w, 0.03, l, x, 0.02, z), TAR]]);
  for (const i of range(7)) {
    const y = 8.05 + i * 2; out.push(four(() => [[box(0.34, 2, 0.34, HALF, y + 1, HALF), STEEL]])); out.push(four(() => [[box(2 * HALF, 0.2, 0.2, 0, y + 1.95, HALF), i % 2 ? DARK : COPPER], [bar([-HALF, y, HALF], [HALF, y + 1.9, HALF], 0.09), STEEL]]));
    const g = four(() => [[box(2 * HALF - 0.3, 1.8, 0.05, 0, y + 0.95, HALF - 0.12), '#ffffff']]); g.glass = true; out.push(g);
  }
  out.push([[box(6, 0.3, 6, 0, 22.2, 0), COPPER]]); out.push(four(() => [[box(0.42, 3.6, 0.42, HALF, 24.1, HALF), STEEL], [box(2 * HALF, 0.14, 0.1, 0, 23.2, HALF), BRASS]]));
  out.push([[box(6.2, 0.3, 6.2, 0, 26, 0), COPPER]]); for (const k of range(4)) { const g = box(5.8, 5.7, 0.3, 0, FACE, 2.75); g.rotateY(k * Math.PI / 2); out.push([[g, STONES[k]]]); }
  out.push(four(() => [[box(0.34, 5.9, 0.34, 2.9, FACE, 2.9), BRASS]]));
  for (const k of range(4)) out.push([[drum(2.3, 0.12, 0, 0, 2.92, 28, 'z'), BRASS], [drum(2.12, 0.16, 0, 0, 2.93, 28, 'z'), CREAM], ...range(12).map(i => { const g = box(i % 3 ? 0.09 : 0.16, i % 3 ? 0.28 : 0.42, 0.05, 0, 1.82, 3.01); g.rotateZ(i * Math.PI / 6); return [g, DARK]; })].map(([g, c]) => { g.translate(0, FACE, 0); g.rotateY(k * Math.PI / 2); return [g, c]; }));
  out.push([[pyramid(3.5, 1.9, 2.4, 32), GREEN], [box(6.6, 0.25, 6.6, 0, 32, 0), COPPER]]);
  return out;
}
function third() {
  const out = [];
  for (const x of [-2.4, 0, 2.4]) out.push([[box(1.7, 0.3, 2, x, 0.2, -5.2), DARK], [box(1.3, 0.9, 1.6, x, 0.8, -5.2), RED], [box(0.9, 0.3, 1.2, x, 1.35, -5.2), STEEL], [drum(0.3, 0.5, x - 0.35, 1.6, -4.8, 10, 'x'), BRASS], [drum(0.12, 2.4, x + 0.4, 2.4, -5.6, 8), DARK]]);
  for (const k of [0, 1, 3]) { const g = [[box(3.7, 2.1, 0.16, 0, 5.6, WIDE + 0.1), DARK], [box(0.12, 0.6, 0.12, -1.2, 6.9, WIDE + 0.08), STEEL], [box(0.12, 0.6, 0.12, 1.2, 6.9, WIDE + 0.08), STEEL]]; for (const [s] of g) s.rotateY(k * Math.PI / 2); out.push(g); }
  out.push([[box(4.6, 0.25, 4.6, 0, 34.5, 0), COPPER]]); out.push(four(() => [[box(0.1, 1, 0.1, 2.2, 35.1, 2.2), STEEL], [box(4.4, 0.08, 0.08, 0, 35.6, 2.2), BRASS], [box(4.4, 0.06, 0.06, 0, 35.15, 2.2), STEEL]]));
  out.push([[drum(0.7, 0.6, 0, 34.9, 0, 12), DARK]]); out.push(four(() => [[box(0.12, 2.6, 0.12, 0.95, 36.3, 0.95), STEEL]]));
  out.push([[pyramid(1.7, 0.1, 2, 37.6), GREEN], [drum(0.07, 1.6, 0, 40.1, 0, 6), BRASS], [new THREE.IcosahedronGeometry(0.28, 1).translate(0, 40.9, 0), BRASS]]);
  out.push(four(() => [[drum(0.06, 4, WIDE - 0.1, 10, WIDE - 0.1, 7), PALE], [drum(0.1, 0.12, WIDE - 0.1, 12.05, WIDE - 0.1, 7), BRASS]]));
  return out;
}
let shapes = null; const look = () => shapes ??= (({ out, props }) => { const n = out.length, mixed = []; let k = 0; out.forEach((p, i) => { mixed.push(p); while (k < props.length && (k + 1) / props.length <= (i + 1) / n) mixed.push(Object.assign(props[k++], { prop: true })); }); return [mixed, second(), third()]; })(first());
const BELL = merge([[drum(0.62, 0.5, 0, -1.35, 0, 16, 'y', 0.5), BRASS], [drum(0.74, 0.18, 0, -1.66, 0, 16, 'y', 0.62), BRASS], [drum(0.5, 0.6, 0, -0.82, 0, 16, 'y', 0.3), BRASS], [drum(0.09, 0.6, 0, -0.3, 0, 8), DARK], [drum(0.12, 0.3, 0, -1.75, 0, 8), DARK]]), BEAM = merge([[box(4.6, 0.2, 0.2, 0, 25.55, 0), WOOD]]);
const HOUR = merge([[box(0.2, 1.25, 0.05, 0, 0.5, 0), DARK]]), MINUTE = merge([[box(0.13, 1.95, 0.05, 0, 0.82, 0.05), DARK], [drum(0.14, 0.14, 0, 0, 0.05, 10, 'z'), BRASS]]), FLAG = merge([[box(1.5, 0.42, 0.03, 0.78, 0.21, 0), CREAM], [box(1.5, 0.42, 0.03, 0.78, -0.21, 0), RED]]);
const PLUG = merge([[box(0.34, 2.7, 0.7, 0, 1.55, 0), TEAL], [box(0.04, 0.5, 0.4, -0.18, 1.5, 0), CREAM], [box(0.04, 0.12, 0.3, -0.2, 1.5, 0), RED], ...knob(0, 2.9, 0)]), LENS = merge([[drum(0.62, 1.7, 0, 0, 0, 12), '#ffffff']]);
const LINES = merge([[box(16, 0.02, 0.16, 0, 0.045, YARD.from + 0.1), CREAM], [box(16, 0.02, 0.16, 0, 0.045, YARD.to - 0.1), CREAM], [box(0.16, 0.02, 12, -7.92, 0.045, 12), CREAM], [box(0.16, 0.02, 12, 7.92, 0.045, 12), CREAM]]);
const many = kind => isMass(kind) ? nameOf(kind) : namesOf(kind), some = (n, kind) => `${n} ${n === 1 ? nameOf(kind) : many(kind)}`, litres = n => (n * LITRES).toLocaleString('en-US') + ' L';

let dot = null; const spark = () => { if (dot) return dot; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(0.35, '#ddd'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return dot = new THREE.CanvasTexture(c); };
/** How many fireworks can be in the air at once, and how many sparks each has. */
const BURSTS = 7, SPARKS = 90, COLORS = ['#ffb02e', '#ff3b1f', '#2e9bff', '#3fdc4a', '#ff4fd0', '#ffe9b0'].map(c => new THREE.Color(c));

export class Tower {
  /** list: the towers. The next one gets its place only once the one before is finished, so the last is the one that is being built. standing(): vehicles that stand still, as [kit, vehicle], see jobs.js. */
  constructor(scene, saved, { calm }) { Object.assign(this, { scene, calm, list: [], items: null, bunkers: null, power: null, standing: null, say: () => {}, wait: 0, far: HELP }); this.reset(saved); }
  reset(saved) { for (const t of this.list) this.drop(t); this.list = [saved ?? []].flat().map(s => this.make(s));      // older games have only one
     this.settle(); }
  drop(t) { this.scene.remove(t.group, t.glow, t.show); }
  save() { return this.list.length ? this.list.map(t => ({ x: t.x, z: t.z, turn: t.turn, stage: t.stage, have: { ...t.have }, ...(t.party !== null && { party: Math.round(t.party) }), ...(t.lit && { lit: true }), ...(t.stopped !== null && { stopped: Math.floor(t.stopped) }), ...(t.built && { built: t.built }) })) : undefined; }
  /** stage: which one is being built, 3 at the end. have: what was brought for it, liquids too. party: when the fireworks start, or null. lit: the light has its coal for this night. stopped: the time on the clock while it has no power, or null while it runs. built: the day it was finished. */
  make({ x, z, turn = 0, stage = 0, have = {}, party = null, lit = false, stopped = 0, built = 0 }) {
    const t = { x, z, turn, stage, have: { ...have }, party, lit, stopped, built, bright: 0, turned: 0, strokes: 0, next: 0, swing: 0, group: new THREE.Group(), glow: new THREE.Group(), show: new THREE.Group(), parts: null, drawn: '' }, y = groundAt(x, z);
    for (const g of [t.group, t.glow, t.show]) { g.position.set(x, y, z); g.rotation.y = turn; this.scene.add(g); }
    t.socket = { ...this.at(t, ...SOCKET), turn, group: { position: { y } }, plan: { unit: 'tower', machines: [{ name: 'tower' }] }, tower: t }; this.dress(t); return t;
  }
  at(t, x, z) { const s = Math.sin(t.turn), c = Math.cos(t.turn); return { x: t.x + c * x + s * z, z: t.z - s * x + c * z }; }
  own(t, p) { const s = Math.sin(t.turn), c = Math.cos(t.turn), dx = p.x - t.x, dz = p.z - t.z; return { x: dx * c - dz * s, z: dx * s + dz * c }; }
  /** The one that was placed last. */
  get last() { return this.list.at(-1); }
  lay(x, z, turn) { if (!this.last || this.done(this.last)) { this.list.push(this.make({ x, z, turn })); this.settle(); } return this.last; }

  // ---------- what it looks like ----------
  /** How much of the stage that is being built is there, from 0 to 1. */
  part(t) { const s = STAGES[t.stage]; if (!s) return 1; const all = Object.entries({ ...s.needs, ...s.wet }); return all.reduce((n, [k, m]) => n + Math.min(1, (t.have[k] ?? 0) / m), 0) / all.length; }
  dress(t) {
    const all = look(), n = t.stage < 3 ? Math.min(all[t.stage].length, Math.ceil(this.part(t) * all[t.stage].length - 1e-6)) : 0, key = t.stage + ':' + n; if (key === t.drawn) return; const anew = !t.parts || !t.drawn.startsWith(t.stage + ':'); t.drawn = key;
    const add = (list, mat, real) => { const out = []; for (const glass of [false, true]) { const some = list.filter(p => !!p.glass === glass).flat(); if (!some.length) continue; const m = new THREE.Mesh(merge(some), real ? glass ? PANE : mat : GHOST); m.castShadow = real && !glass; m.receiveShadow = real; m.userData.own = true; t.group.add(m); out.push(m); } return out; };
    if (anew) {
      for (const m of t.group.children) if (m.userData.own) m.geometry.dispose(); t.group.clear(); t.parts = [];
      const lines = new THREE.Mesh(LINES, SOLID); lines.receiveShadow = true; t.group.add(lines);
      all.forEach((list, i) => { if (i < t.stage) add(t.stage > 2 ? list.filter(p => !p.prop) : list, SOLID, true); else if (i > t.stage) add(list, null, false); });
      if (t.stage > 0) { const tap = tapModel(1); tap.position.set(TAP[0], TAP[1] - 0.44, TAP[2] - 1.12); t.group.add(tap); }
      t.hands = []; t.bell = null; if (t.stage > 1) {
        const plug = new THREE.Mesh(PLUG, SOLID); plug.position.set(SOCKET[0], 0, SOCKET[1]); plug.castShadow = true; const beam = new THREE.Mesh(BEAM, SOLID); t.bell = new THREE.Mesh(BELL, SOLID); t.bell.position.y = 25.5; t.bell.castShadow = true; t.group.add(plug, beam, t.bell);
        for (let k = 0; k < 4; k++) { const f = new THREE.Group(), h = new THREE.Mesh(HOUR, SOLID), m = new THREE.Mesh(MINUTE, SOLID); f.rotation.y = k * Math.PI / 2; h.position.set(0, FACE, 3.07); m.position.set(0, FACE, 3.07); f.add(h, m); t.group.add(f); t.hands.push([h, m]); }
      }
      t.flags = []; t.board = null; t.glow.clear(); if (t.stage > 2) this.top(t);
    } else for (const m of t.parts) { t.group.remove(m); m.geometry.dispose(); }
    t.parts = t.stage < 3 ? [...add(all[t.stage].slice(0, n), SOLID, true), ...add(all[t.stage].slice(n), null, false)] : [];
  }
  /** What moves and shines on the finished one. */
  top(t) {
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const f = new THREE.Mesh(FLAG, SOLID); f.position.set(x * 3.9, 11.5, z * 3.9); f.castShadow = true; t.group.add(f); t.flags.push(f); }
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 144; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; t.board = { ctx: canvas.getContext('2d'), map, words: '', mat: new THREE.MeshBasicMaterial({ map }) };
    for (const k of [0, 1, 3]) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.85), t.board.mat); m.position.set(0, 5.6, WIDE + 0.2); g.rotation.y = k * Math.PI / 2; g.add(m); t.group.add(g); }
    const lens = new THREE.Mesh(LENS, SHINING), halo = new THREE.Sprite(haze()), cone = new THREE.CylinderGeometry(7, 0.5, 90, 18, 8, true); cone.rotateX(Math.PI / 2); cone.translate(0, 0, 45); { const p = cone.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(Math.max(0, 1 - p.getZ(i) / 90) ** 1.5, i * 3, i * 3 + 3); cone.setAttribute('color', new THREE.BufferAttribute(c, 3)); }      // fades with the distance
    lens.position.y = halo.position.y = LAMP; halo.scale.setScalar(9); t.rays = new THREE.Group(); t.rays.position.y = LAMP; for (const a of [0, Math.PI]) { const m = new THREE.Mesh(cone, RAY); m.rotation.set(0.04, a, 0, 'YXZ'); t.rays.add(m); } t.halo = halo; t.glow.add(lens, halo, t.rays); t.glow.visible = false;
  }
  /** Where nobody can walk: the walls, once something of them is there. */
  settle() {
    const solid = this.list.filter(t => t.stage || this.part(t) > 0), round = (t, x, z, r) => ({ ...this.at(t, x, z), r, top: 30 });
    setPlaced('tower', solid.flatMap(t => [-2.9, -0.97, 0.97, 2.9].flatMap(x => [-2.9, -0.97, 0.97, 2.9].map(z => round(t, x, z, 1.32))).concat(t.stage < 3 && (t.stage || this.part(t) > 0.5) ? [[-5.1, 2.4], [-5.1, -2.4], [5.1, 2.4], [5.1, -2.4], [-2.4, -5.1], [2.4, -5.1]].map(([x, z]) => round(t, x, z, 0.12)) : [], t.stage > 2 ? [-2.4, 0, 2.4].map(x => round(t, x, -5.2, 1)) : [])));
    setStrips('tower', this.list.flatMap(t => { const p = this.at(t, 0, 4.6), side = Math.abs(Math.sin(t.turn)) > 0.5; return [{ x: p.x, z: p.z, hw: side ? 13.4 : 9, hl: side ? 9 : 13.4 }]; }));
  }

  // ---------- building ----------
  done(t) { return t.stage > 2; }
  /** How much of something the stage still needs. */
  short(t, kind) { const s = STAGES[t.stage]; return s ? Math.max(0, (s.needs[kind] ?? s.wet[kind] ?? 0) - (t.have[kind] ?? 0)) : 0; }
  takes(t, kind) { return !!STAGES[t.stage]?.needs[kind] && this.short(t, kind) > 0; }
  add(t, kind, n = 1) { t.have[kind] = (t.have[kind] ?? 0) + n; const bare = t.drawn; this.grow(t); if (t.drawn !== bare) this.settle(); }
  /** Goes on to the next stage when everything is there. The last one also needs power. */
  grow(t, sure = false) {
    const s = STAGES[t.stage]; if (s && Object.keys({ ...s.needs, ...s.wet }).every(k => !this.short(t, k)) && (sure || !(t.stage === 2 && this.dark(t)))) { t.stage++; t.have = {}; if (t.stage > 2) { t.built = Math.floor(this.now / 1440) + 1; t.party = this.evening(this.now); } this.dress(t); this.settle(); this.say(t.stage > 2 ? 'The monument is finished! Tonight there are fireworks over the tower, from 21:00' : `Stage ${t.stage} of the monument is finished. ${s.gives}`); return; }
    this.dress(t);
  }
  /** All stages at once, with everything they need, also without power. */
  finish(t) { const { say } = this; this.say = () => {}; while (!this.done(t)) { const { needs, wet } = STAGES[t.stage]; t.have = { ...needs, ...wet }; this.grow(t, true); } this.say = say; }
  now = 0;
  evening(m) { const h = m % 1440; return h >= PARTY || h < 240 ? m : Math.floor(m / 1440) * 1440 + PARTY; }
  /** Why it has no power, or null. */
  dark(t) { return t.stage < 2 ? 'it has no socket yet' : this.power ? this.power.lacks(t.socket) : 'no power'; }
  /** Rows for the laptop: [name, what is there]. */
  rows(t) { const s = STAGES[t.stage]; if (!s) return []; return [...Object.entries(s.needs).map(([k, n]) => [many(k), `${t.have[k] ?? 0} of ${n}`, !this.short(t, k)]), ...Object.entries(s.wet).map(([k, n]) => [LIQUIDS[k].name, `${litres(t.have[k] ?? 0).replace(' L', '')} of ${litres(n)}`, !this.short(t, k)]), ...(t.stage === 2 ? [['Power', this.dark(t) ? 'needs a cable' : 'connected', !this.dark(t)]] : [])]; }
  /** One line about it. */
  left(t) {
    if (this.done(t)) return `The monument, finished on day ${t.built}. ${this.clock(t)}`; const s = STAGES[t.stage], all = [...Object.keys(s.needs).map(k => [this.short(t, k), k]).filter(([n]) => n).map(([n, k]) => some(n, k)), ...Object.keys(s.wet).map(k => [this.short(t, k), k]).filter(([n]) => n).map(([n, k]) => `${litres(n)} of ${LIQUIDS[k].name}`)];
    return `Monument, stage ${t.stage + 1} of 3: ${all.length ? `needs ${all.slice(0, 3).join(', ')}${all.length > 3 ? ` and ${all.length - 3} more` : ''}` : `it only needs power now, ${this.dark(t)}`}`;
  }
  clock(t) { const no = this.dark(t); return no ? `The clock stands still, ${no}` : 'The clock runs'; }
  /** Where to look at it from a place: the wall that is closest. */
  points(t, pos = t) { const p = this.own(t, pos), m = Math.max(Math.abs(p.x), Math.abs(p.z)) || 1, k = v => Math.max(-WIDE, Math.min(WIDE, v)), x = Math.abs(p.x) === m ? Math.sign(p.x || 1) * WIDE : k(p.x), z = Math.abs(p.x) === m ? k(p.z) : Math.sign(p.z || 1) * WIDE; return [0.4, 0.9, 1.4, 1.9, 2.6].map(y => ({ ...this.at(t, x, z), y: t.group.position.y + y })); }
  reach(pos) { return this.list.filter(t => { const p = this.own(t, pos); return Math.max(Math.abs(p.x), Math.abs(p.z)) < WIDE + 2.6; }); }
  /** Whether a place is on the yard. */
  inYard(t, x, z, more = 0) { const p = this.own(t, { x, z }); return Math.abs(p.x) < YARD.hw + more && p.z > YARD.from - more && p.z < YARD.to + more; }
  /** Why a piece of ground can't be built on, or null. */
  keep({ x, z, hw = 0, hl = 0 }) { return this.list.some(t => { const p = this.own(t, { x, z }), side = Math.abs(Math.sin(t.turn)) > 0.5, a = side ? hl : hw, b = side ? hw : hl; return Math.abs(p.x) < 8 + a - 0.1 && p.z + b > -6.4 && p.z - b < YARD.to - 0.1; }) ? 'Keep the space around the monument free' : null; }
  /** Takes what is needed off the yard. */
  unload(t) {
    const { items, bunkers } = this; let left = TAKES; const need = kind => { const c = inCrate(kind); return c ? c.n && this.takes(t, c.kind) ? c.kind : null : this.takes(t, kind) ? kind : null; };
    for (const o of items.loose.filter(o => Math.abs(o.x - t.x) < 20 && Math.abs(o.z - t.z) < 20 && need(o.kind) && this.inYard(t, o.x, o.z)).sort((a, b) => b.y - a.y)) while (left && items.loose.includes(o) && need(o.kind)) { const k = need(o.kind); if (inCrate(o.kind)) { o.kind = unpacked(o.kind); items.stale = true; } else items.forget(o); this.add(t, k); left--; }
    for (const b of [...bunkers.list]) while (left && b.pile && b.n && bunkers.list.includes(b) && this.inYard(t, b.x, b.z, 0.5) && this.takes(t, b.kind)) { this.add(t, bunkers.take(b)); left--; }
    if (left && this.standing) for (const [kit, c] of this.standing()) { if (c.berth || c.model?.fork || c.model?.tub || !this.inYard(t, c.x, c.z, 1.5)) continue; for (const o of [...c.load].sort((a, b) => (b.y ?? 0) - (a.y ?? 0))) while (left && c.load.includes(o) && need(o.kind)) { const k = need(o.kind); if (inCrate(o.kind)) kit.turnInto(c, o, unpacked(o.kind)); else kit.off(c, o); this.add(t, k); left--; } }
  }

  // ---------- the tap, see hoses.js ----------
  get taps() { return this.list.filter(t => t.stage > 0); }
  tapAt(t) { return { ...this.at(t, TAP[0], TAP[2]), y: t.group.position.y + TAP[1], dx: Math.sin(t.turn), dz: Math.cos(t.turn) }; }
  tapPoints(t) { const p = this.tapAt(t); return [0, 0.16].map(y => ({ x: p.x - p.dx * 0.1, y: p.y + y, z: p.z - p.dz * 0.1 })); }
  wetRoom(t, kind) { return STAGES[t.stage]?.wet[kind] ? this.short(t, kind) : 0; }
  tapText(t) { const s = STAGES[t.stage], all = Object.keys(s?.wet ?? {}); return !all.length ? 'The tower needs no liquids any more' : all.map(k => `${LIQUIDS[k].name.replace(/^./, c => c.toUpperCase())}: ${litres(t.have[k] ?? 0).replace(' L', '')} of ${litres(s.wet[k])}`).join(', '); }

  // ---------- every frame ----------
  update(dt, minutes, time, pos, far) {
    const before = this.now, due = (this.wait -= dt) <= 0; this.now = minutes; if (due) this.wait = EVERY; for (const t of this.list) this.run(t, dt, minutes, before, time, pos, far, due);
  }
  run(t, dt, minutes, before, time, pos, far, due) {
    const off = Math.hypot(t.x - pos.x, t.z - pos.z), passed = minutes - before; if (due && off < 200 && t.stage < 3) { this.unload(t); if (t.stage === 2) this.grow(t); }
    t.group.visible = off < far + 40; if (t.stage < 2) return; const no = this.dark(t), day = minutes % 1440, night = day >= 1170 || day < 390;
    if (no) t.stopped ??= minutes; else { t.stopped = null; this.power.use(t.socket); }
    // The bell: twelve strokes at noon and at midnight, each time for one coal. Not for hours that were slept through.
    if (passed > 0 && passed < 30 && Math.floor(minutes / NOON) > Math.floor(before / NOON) && !no) { this.power.burn(t.socket, 1); t.strokes = STROKES; t.next = 0; }
    if (t.strokes && (t.next -= dt) <= 0) { t.next = BETWEEN; t.strokes--; t.swing = 1; toll(off); } t.swing = t.swing < 0.01 ? 0 : t.swing * Math.exp(-0.55 * dt);
    if (t.group.visible) { const m = t.stopped ?? minutes, a = m % 720 / 720 * 2 * Math.PI, b = m % 60 / 60 * 2 * Math.PI; for (const [h, l] of t.hands) { h.rotation.z = -a; l.rotation.z = -b; } t.bell.rotation.x = Math.sin(time * 3.4) * 0.5 * t.swing; }
    if (t.stage < 3) return;
    if (!night) t.lit = false; else if (!t.lit && !no && !this.power.lacks(t.socket)) { this.power.burn(t.socket, 1); t.lit = true; } const on = night && t.lit; t.bright += ((on ? 1 : 0) - t.bright) * (1 - Math.exp(-2 * dt)); t.glow.visible = t.bright > 0.05 && off < SIGHT;
    if (t.glow.visible) { t.turned += dt * (this.calm ? 0.12 : 0.45); t.rays.rotation.y = t.turned; t.rays.visible = off < NEAR; const f = Math.min(1, NEAR / off), g = t.group.position; t.glow.position.set(pos.x + (t.x - pos.x) * f, f < 1 ? 1.6 + (g.y + LAMP - 1.6) * f - LAMP : g.y, pos.z + (t.z - pos.z) * f); t.halo.scale.setScalar(f < 1 ? 8 : 9); }      // the sky and the hills are closer than a light that is far off, so it is drawn on the way to it
    if (t.group.visible) { t.flags.forEach((f, i) => { f.rotation.y = 0.5 - t.turn + (this.calm ? 0 : Math.sin(time * 1.7 + i) * 0.16); }); this.write(t, minutes, off, !no); }
    this.party(t, dt, minutes, off);
  }
  /** The screens: the time, the day and when it was finished. */
  write(t, minutes, off, on) {
    const { board } = t, two = n => String(n).padStart(2, '0'), day = Math.floor(minutes / 1440) + 1, words = on ? `${two(Math.floor(minutes / 60) % 24)}:${two(Math.floor(minutes) % 60)}|Day ${day}|Built on day ${t.built}` : ''; if (off > 110 || words === board.words) return; board.words = words;
    const { ctx } = board; ctx.fillStyle = on ? '#12323d' : '#15181b'; ctx.fillRect(0, 0, 256, 144); if (on) { const [a, b, c] = words.split('|'); ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9a8'; ctx.font = '700 72px "Barlow Condensed", Impact, sans-serif'; ctx.fillText(a, 128, 72); ctx.fillStyle = '#bfe3ea'; ctx.font = '600 26px "Barlow Condensed", Impact, sans-serif'; ctx.fillText(b, 128, 104); ctx.font = '500 20px "Barlow Condensed", Impact, sans-serif'; ctx.fillText(c, 128, 130); } board.map.needsUpdate = true;
  }
  /** Fireworks, once, on the evening of the day it is finished. When nobody is there to see them they wait for the next evening. */
  party(t, dt, minutes, off) {
    const fly = t.fly ??= []; if (t.party !== null && minutes >= t.party) { if (off > 350 || minutes > t.party + SHOW + 5) t.party = this.evening(Math.floor(minutes / 1440) * 1440 + PARTY + (minutes % 1440 >= PARTY - 1 ? 1440 : 0)); else if (minutes > t.party + SHOW) t.party = null; else if ((t.gap = (t.gap ?? 0) - dt) <= 0 && fly.length < BURSTS) { t.gap = this.calm ? 2.2 : 0.55 + Math.random() * 0.9; this.launch(t); } }
    for (const b of [...fly]) {
      b.t += dt; if (b.t < b.rise) { const u = b.t / b.rise; b.trail.position.set(b.x * u, 34 + (b.y - 34) * (1 - (1 - u) ** 2), b.z * u); continue; }
      if (!b.burst) { b.burst = true; b.trail.visible = false; b.dots.visible = true; bang(Math.hypot(off, b.y)); } const s = b.t - b.rise, p = b.dots.geometry.attributes.position, drag = (1 - Math.exp(-1.5 * s)) / 1.5; for (let i = 0; i < SPARKS; i++) p.setXYZ(i, b.x + b.v[i * 3] * drag, b.y + b.v[i * 3 + 1] * drag - 2.2 * s * s, b.z + b.v[i * 3 + 2] * drag); p.needsUpdate = true; b.dots.material.opacity = Math.max(0, 1 - s / 2.6);
      if (s > 2.6) { t.show.remove(b.dots, b.trail); b.dots.geometry.dispose(); b.dots.material.dispose(); fly.splice(fly.indexOf(b), 1); }
    }
  }
  launch(t) {
    const a = Math.random() * 6.28, d = 6 + Math.random() * 20, v = new Float32Array(SPARKS * 3), g = new THREE.BufferGeometry(), fast = 13 + Math.random() * 8; for (let i = 0; i < SPARKS; i++) { const y = 1 - 2 * (i + 0.5) / SPARKS, r = Math.sqrt(1 - y * y), k = i * 2.4, f = fast * (0.85 + Math.random() * 0.3); v.set([Math.cos(k) * r * f, y * f, Math.sin(k) * r * f], i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3)); const color = COLORS[Math.floor(Math.random() * COLORS.length)], dots = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 2.6, map: spark(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })), trail = new THREE.Sprite(haze()); dots.frustumCulled = false; dots.visible = false; trail.scale.setScalar(2.2); t.show.add(dots, trail);
    t.fly.push({ t: 0, rise: 1.5, x: Math.sin(a) * d, z: Math.cos(a) * d, y: 52 + Math.random() * 22, v, dots, trail, burst: false });
  }
}
