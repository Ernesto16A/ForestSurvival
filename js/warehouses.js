// Warehouses. The hall itself is made of house parts, see HALL in houses.js, and this knows where on its raised floor the marked places for pallets are. Every place takes one product:
// the first thing that is put down there decides which one, and once it is empty again it takes anything. A board painted on the floor in front of it says what is there and how much.
import * as THREE from 'three';
import { inCrate, nameOf, namesOf, isMass } from './items.js';
import { HALL } from './houses.js';

const QUARTER = Math.PI / 2, W = 256, H = 144, COLS = 4, NEAR = 60;
/** The places, seen from the middle of a warehouse with its open front towards +z: their middles, [x, z]. Each is two metres wide and six long and covers three whole tiles of the floor, from the back wall towards the front, for six pallets behind
 *  each other that lie across, so that a forklift takes two at once. DEEP: half of that length. BOARD: how far in front of the middle its board is. */
export const PLOTS = [-7, -5, -3, -1, 1, 3, 5].map(x => [x, -7]);
const DEEP = 3, BOARD = DEEP + 0.36, ROWS = [2.5, 1.5, 0.5, -0.5, -1.5, -2.5];
/** What a thing counts as on such a place: [kind, how many], or null for an empty pallet or crate. */
function goodsOf(it) {
  if (it.kind === 'pallet') return null; const box = inCrate(it.kind); if (box) return box.n ? [box.kind, box.n] : null; const [base, what, n] = it.kind.split(':'); if (base === 'barrel') return what ? ['barrel:' + what, 1] : ['barrel', 1]; return [base, 1];
}
const sayOf = kind => { const [base, what] = kind.split(':'); return what ? nameOf(`barrel:${what}:10`).replace('barrel', 'barrels') : isMass(kind) ? nameOf(kind) : namesOf(kind); };

export class Warehouses {
  constructor(scene, houses, items, saved) { Object.assign(this, { scene, houses, items }); houses.spans = (x, z, level) => level === HALL.top && this.list.some(w => { const [a, b] = this.into(w, { x, z }); return a > HALL.left && a < HALL.right && b > HALL.back && b < HALL.edge; }); this.list = []; this.wait = 0; this.reset(saved); }
  reset(saved) { for (const w of this.list) this.hide(w); this.list = (saved ?? []).map(({ x, z, turn = 0, set, open }) => ({ x, z, turn, set, open })); }
  save() { return this.list.map(({ x, z, turn, set, open }) => ({ x, z, turn, set, open })); }
  lay(x, z, turn, set) { this.list.push({ x, z, turn, set, open: 6 }); }
  hide(w) { if (!w.view) return; w.view.group.removeFromParent(); w.view.map.dispose(); w.view.boards.material.dispose(); w.view.boards.geometry.dispose(); w.view = null; }
  /** From the world to a warehouse, and back. */
  into(w, { x, z }) { const s = Math.sin(w.turn), c = Math.cos(w.turn), dx = x - w.x, dz = z - w.z; return [dx * c - dz * s, dx * s + dz * c]; }
  at(w, a, b) { const s = Math.sin(w.turn), c = Math.cos(w.turn); return { x: w.x + c * a + s * b, z: w.z - s * a + c * b }; }
  /** The warehouse whose foundations are at a place, or undefined. */
  over({ x, z }) { return this.list.find(w => { const [a, b] = this.into(w, { x, z }); const out = Math.abs(b) < 2 ? 4 : 0; return a > HALL.left - out && a < HALL.right + out && b > HALL.back && b < 8; }); }
  /** Whether all of its parts that still stand are finished. */
  ready(w) { return this.houses.list.every(p => p.set !== w.set || !this.over(p) || this.houses.done(p)); }
  /** Whether the raised floor is there under a place. */
  floored(w, i) {
    const [a, b] = PLOTS[i], tile = v => Math.floor(v / 2) * 2 + 1;
    return [-0.7, 0.7].flatMap(u => [-2.7, -0.7, 0.7, 2.7].map(v => [u, v])).every(([u, v]) => { const p = this.at(w, a + u, b + v), f = this.houses.has('floor', tile(p.x), tile(p.z), 1 / 3); return !!f && this.houses.done(f); });
  }
  /** The marked place that something would be on, as [warehouse, number], or null. */
  plotAt(p) {
    if (p.y !== undefined && p.y < HALL.floor - 0.15) return null;
    for (const w of this.list) { const [a, b] = this.into(w, p); if (a < HALL.left || a > HALL.right || b < HALL.back || b > HALL.edge) continue; const i = PLOTS.findIndex(([x, z]) => Math.abs(a - x) < 1 && Math.abs(b - z) < DEEP); if (i >= 0 && this.floored(w, i)) return [w, i]; }
    return null;
  }
  /** Where pallets lie in the marked places around a place: across, six behind each other in each, { x, z, turn, pair }. pair: two that are set down at once begin there, seen from the front, so that three times two fit. */
  berths(p) {
    return this.list.flatMap(w => { const [a, b] = this.into(w, p); return PLOTS.flatMap(([x, z], i) => Math.abs(a - x) < 1.3 && Math.abs(b - z) < DEEP + 1 && this.floored(w, i) ? ROWS.map((d, k) => ({ ...this.at(w, x, z + d), turn: w.turn + QUARTER, pair: k % 2 === 0 })) : []); });
  }
  /** What is on one: a Map from the product to how many. */
  stock(w, i) {
    const [x, z] = PLOTS[i], out = new Map();
    for (const it of this.items.loose) { if (it.y < HALL.floor - 0.1 || Math.abs(it.x - w.x) > 12 || Math.abs(it.z - w.z) > 12) continue; const [a, b] = this.into(w, it); if (Math.abs(a - x) > 1 || Math.abs(b - z) > DEEP) continue; const g = goodsOf(it); if (g) out.set(g[0], (out.get(g[0]) ?? 0) + g[1]); }
    return out;
  }
  /** Why something can't go to a place, or null: { kind, x, z }. */
  refuse(it) {
    if (!this.list.length) return null; const g = goodsOf(it), at = g && this.plotAt(it); if (!at) return null; const have = this.stock(...at); return !have.size || have.has(g[0]) ? null : `This spot is for ${sayOf([...have.keys()][0])}`;
  }
  update(dt, pos) {
    if ((this.wait -= dt) > 0) return; this.wait = 0.4;
    this.list = this.list.filter(w => { const [x, z] = [w.x, w.z], left = this.houses.list.some(p => p.set === w.set && Math.abs(p.x - x) < 13 && Math.abs(p.z - z) < 13); if (!left) this.hide(w); return left; });
    // The first ones had two docks and the ramp in front. They get the open front and the ramp at the side, when there is room for that. The next ones had pillars, were a storey lower, or two metres less deep or less long, or had only one ramp.
    for (const w of this.list) if (w.open !== 6 && !((w.stays ?? 0) > 0 && w.stays--)) {
      w.stays = 10; const was = w.open; if (this.crowded?.([[-13, -1], [-13, 1], [-11, -1], [-11, 1]].map(([a, b]) => { const p = this.at(w, a, b); return { x: Math.round(p.x), z: Math.round(p.z) }; }), w.set)) { this.full(w); continue; }      // looked at again every few seconds
      if (this.houses.relay(HALL, w.x, w.z, w.turn, w.set, this.items.loose.filter(o => o.y < 0.3))) { w.open = 6; this.shift(w, was); this.hide(w); } else this.full(w);
    }
    for (const w of this.list) {
      if (Math.hypot(w.x - pos.x, w.z - pos.z) > NEAR) { if (w.view) w.view.group.visible = false; continue; }
      const key = PLOTS.map((_, i) => { if (!this.floored(w, i)) return '-'; const s = [...this.stock(w, i)]; return s.length ? s.map(g => g.join()).join(';') : 'free'; }); if (key.every(k => k === '-')) { this.hide(w); continue; }
      const on = key.map(k => k !== '-').join(); if (w.view?.on !== on) { this.hide(w); w.view = this.show(w, key.map(k => k !== '-'), on); } w.view.group.visible = true; this.write(w.view, key);
    }
  }
  /** Says once that the second ramp has no room. crowded and told: set from outside. */
  full(w) { if (w.open === 5 && !w.said) { w.said = true; this.told?.(); } }
  /** What stands in a hall moves along with its marked places when those moved. was: which kind of hall it was. */
  shift(w, was) {
    if (!(was >= 3) || was >= 5) return; const by = this.at({ x: 0, z: 0, turn: w.turn }, -1, was === 3 ? -2 : 0);
    for (const it of this.items.loose) { if (it.id || it.y < HALL.floor - 0.1) continue; const [a, b] = this.into(w, it); if (Math.abs(a) < 8 && b > HALL.back + (was === 3 ? 2 : 0) && b < HALL.edge) { it.x += Math.round(by.x); it.z += Math.round(by.z); } }
    this.items.settle(); this.items.stale = true;
  }
  /** The lines and the boards on the floor. */
  show(w, there, on) {
    const canvas = document.createElement('canvas'), rows = Math.ceil(PLOTS.length / COLS); canvas.width = W * COLS; canvas.height = H * rows; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const group = new THREE.Group(), lines = [], boards = { position: [], uv: [] }; group.position.set(w.x, HALL.floor + 0.012, w.z); group.rotation.y = w.turn;
    const flat = (x0, x1, z0, z1, to) => to.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0);
    PLOTS.forEach(([x, z], i) => {
      if (!there[i]) return; const hx = 1, hz = DEEP, t = 0.03, bz = z + BOARD; for (const s of [-1, 1]) { flat(x - hx, x + hx, z + s * hz - t, z + s * hz + t, lines); flat(x + s * hx - t, x + s * hx + t, z - hz, z + hz, lines); }
      const u0 = (i % COLS) / COLS, u1 = u0 + 1 / COLS, v1 = 1 - Math.floor(i / COLS) / rows, v0 = v1 - 1 / rows, a = 0.54, b = 0.3; flat(x - a, x + a, bz - b, bz + b, boards.position);
      const uv = (px, pz) => [px < 0 ? u0 : u1, pz < 0 ? v1 : v0]; for (const [px, pz] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) boards.uv.push(...uv(px, pz));
    });
    // Black and yellow along the edge at the front.
    const edge = [[], []]; for (const [from, to] of [[HALL.left, HALL.right]]) for (let i = 0, n = Math.round((to - from) / 0.25); i < n; i++) flat(from + i * 0.25, from + (i + 1) * 0.25, HALL.edge - 0.3, HALL.edge - 0.06, edge[i % 2]);
    const mesh = (position, mat, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m); return m; };
    mesh([...lines, ...edge[0]], YELLOW); mesh(edge[1], BLACK); const plate = mesh(boards.position, new THREE.MeshLambertMaterial({ map, polygonOffset: true, polygonOffsetFactor: -1 }), boards.uv); this.scene.add(group); return { group, boards: plate, map, ctx: canvas.getContext('2d'), on, shown: [] };
  }
  write(view, key) {
    const { ctx } = view; let any = false;
    key.forEach((k, i) => {
      if (k === '-' || view.shown[i] === k) return; view.shown[i] = k; any = true; const x = (i % COLS) * W, y = Math.floor(i / COLS) * H, text = (t, size, py, color) => { ctx.fillStyle = color; ctx.textAlign = 'center'; do ctx.font = `700 ${size}px "Barlow Condensed", Impact, sans-serif`; while (ctx.measureText(t).width > W - 28 && --size > 16); ctx.fillText(t, x + W / 2, y + py); };
      const free = k === 'free', all = free ? [] : k.split(';').map(g => g.split(',')); ctx.fillStyle = free ? '#5d646d' : '#f2efe4'; ctx.fillRect(x, y, W, H); ctx.strokeStyle = free ? '#e0b93a' : '#23282e'; ctx.lineWidth = 8; ctx.strokeRect(x + 6, y + 6, W - 12, H - 12);
      if (free) text('FREE', 76, 98, '#e0b93a'); else { text(all.length > 1 ? 'MIXED GOODS' : sayOf(all[0][0]).toUpperCase(), 50, 58, '#23282e'); text(all.reduce((n, g) => n + +g[1], 0).toLocaleString('en'), 66, 122, '#b4432c'); }
    });
    if (any) view.map.needsUpdate = true;
  }
}
const YELLOW = new THREE.MeshLambertMaterial({ color: '#e0b93a', polygonOffset: true, polygonOffsetFactor: -1 }), BLACK = new THREE.MeshLambertMaterial({ color: '#2b2f36', polygonOffset: true, polygonOffsetFactor: -1 });
/** How it is drawn on the map while it is placed: the hall, its places, the lane for trucks and the ramps. Its middle is a metre beside that of the hall, and one metre further back. */
export function drawWarehouse(g) {
  g.save(); g.translate(1, 1); g.fillStyle = '#d8cfba'; g.fillRect(HALL.left, HALL.back, HALL.right - HALL.left, HALL.edge - HALL.back); g.fillStyle = '#e0b93a'; for (const [x, z] of PLOTS) g.fillRect(x - 0.92, z - DEEP + 0.08, 1.84, DEEP * 2 - 0.16); g.fillStyle = '#97402c'; g.fillRect(HALL.left, 3.7, HALL.right - HALL.left, 0.5); g.fillStyle = '#b9b2a2'; g.fillRect(HALL.left, 4.2, HALL.right - HALL.left, 3.8); g.fillRect(10, -2, 2, 4); g.fillRect(-14, -2, 2, 4); g.fillStyle = '#8b98a3'; g.fillRect(8, -2, 2, 4); g.fillRect(-12, -2, 2, 4); g.restore();
}
