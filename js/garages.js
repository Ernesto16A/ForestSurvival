// Garages. The buildings themselves are made of house parts, see GARAGES in houses.js. This knows where they stand, which holds their flat roofs up, makes their gates open to the outside and paints the lanes and their numbers on the floor.
import * as THREE from 'three';
import { BASE, GARAGES, placeHome } from './houses.js';

const NEAR = 70, SIZE = 128, HALF = 0.55;
export class Garages {
  constructor(scene, houses, saved) {
    Object.assign(this, { scene, houses }); this.list = []; this.wait = 0;
    const others = houses.spans; houses.spans = (x, z, level) => others?.(x, z, level) || this.list.some(g => GARAGES[g.kind].top === level && this.over(g, { x, z }));
    houses.within = p => { const g = this.list.find(g => { const { size: [w, l] } = GARAGES[g.kind], [a, b] = this.into(g, p); return Math.abs(a) < w / 2 && Math.abs(Math.abs(b) - l / 2) < 0.1; }); return g ? { x: g.x, z: g.z } : null; };
    this.reset(saved);
  }
  reset(saved) { for (const g of this.list) this.hide(g); this.list = (saved ?? []).filter(g => GARAGES[g.kind]).map(({ kind, x, z, turn = 0, set }) => ({ kind, x, z, turn, set })); }
  save() { return this.list.map(({ kind, x, z, turn, set }) => ({ kind, x, z, turn, set })); }
  lay(kind, x, z, turn, set) { this.list.push({ kind, x, z, turn, set }); }
  hide(g) { if (!g.view) return; g.view.group.removeFromParent(); g.view.map.dispose(); for (const m of g.view.group.children) { m.geometry.dispose(); if (m.material.map) m.material.dispose(); } g.view = null; }
  into(g, { x, z }) { const s = Math.sin(g.turn), c = Math.cos(g.turn), dx = x - g.x, dz = z - g.z; return [dx * c - dz * s, dx * s + dz * c]; }
  at(g, a, b) { const s = Math.sin(g.turn), c = Math.cos(g.turn); return { x: g.x + c * a + s * b, z: g.z - s * a + c * b }; }
  nameOf(g) { return GARAGES[g.kind].name; }
  /** A blueprint is taken away: the walls that another garage shares with it go over to that one. Gives the parts that go. */
  leave(parts, set) {
    const at = p => [p.x, p.z, p.level].join(), wall = p => ['wall', 'window'].includes(p.type), shared = new Map(this.list.filter(g => g.set !== set).flatMap(g => placeHome(GARAGES[g.kind], g.x, g.z, g.turn).parts.filter(wall).map(p => [at(p), g.set])));
    return parts.filter(p => { const to = wall(p) && shared.get(at(p)); if (to) p.set = to; return !to; });
  }
  /** Whether all of its parts are finished. */
  ready(g) { return this.houses.list.every(p => p.set !== g.set || this.houses.done(p)); }
  /** Whether a place is inside. more: how far beside it still counts. */
  over(g, p, more = 0) { const { size: [w, l] } = GARAGES[g.kind], [a, b] = this.into(g, p); return Math.abs(a) < w / 2 + more && Math.abs(b) < l / 2 + more; }
  update(dt, pos) {
    if ((this.wait -= dt) > 0) return; this.wait = 0.5;
    this.list = this.list.filter(g => { const left = this.houses.list.some(p => p.set === g.set && this.over(g, p)); if (!left) this.hide(g); return left; });
    for (const g of this.list) {
      if (Math.hypot(g.x - pos.x, g.z - pos.z) > NEAR) { if (g.view) g.view.group.visible = false; continue; }
      // Painted once the whole floor is there.
      const { size: [w, l] } = GARAGES[g.kind]; let whole = true; for (let a = 1 - w / 2; a < w / 2 && whole; a += 2) for (let b = 1 - l / 2; b < l / 2 && whole; b += 2) { const p = this.at(g, a, b), f = this.houses.has('base', Math.round(p.x), Math.round(p.z), 0); whole = !!f && this.houses.done(f); }
      if (!whole) { this.hide(g); continue; } g.view ??= this.paint(g); g.view.group.visible = true;
    }
  }
  paint(g) {
    const { size: [w, l], lanes, shelves, through } = GARAGES[g.kind], group = new THREE.Group(), lines = [], plates = [], uv = [], n = lanes.length; group.position.set(g.x, BASE + 0.012, g.z); group.rotation.y = g.turn;
    const flat = (x0, x1, z0, z1, to) => to.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0), back = -l / 2 + (through ? 0.2 : shelves.some(([, z]) => z === -l / 2) ? 0.75 : 0.2);
    for (const x of n > 1 ? lanes.slice(1).map(m => m - 2) : [-2, 2]) flat(x - 0.05, x + 0.05, back, l / 2 - 0.2, lines);
    const canvas = document.createElement('canvas'); canvas.width = SIZE * n; canvas.height = SIZE; const c = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    c.fillStyle = '#e0b93a'; c.textAlign = 'center'; c.font = '700 124px "Barlow Condensed", Impact, sans-serif';
    if (n > 1) lanes.forEach((x, i) => {
      c.fillText(i + 1, (i + 0.5) * SIZE, 108); const u0 = i / n, u1 = (i + 1) / n;
      for (const s of through ? [1, -1] : [1]) { const z = s * (l / 2 - 0.85); flat(x - HALF, x + HALF, z - HALF, z + HALF, plates); for (const [a, b] of [[0, 1], [0, 0], [1, 0], [0, 1], [1, 0], [1, 1]]) uv.push(s > 0 === !a ? u0 : u1, s > 0 ? b : 1 - b); }      // read by who drives in
    });
    const mesh = (position, mat, uv) => { const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); if (uv) m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const o = new THREE.Mesh(m, mat); o.receiveShadow = true; group.add(o); };
    mesh(lines, YELLOW); if (plates.length) mesh(plates, new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), uv); this.scene.add(group); return { group, map };
  }
}
const YELLOW = new THREE.MeshLambertMaterial({ color: '#e0b93a', polygonOffset: true, polygonOffsetFactor: -1 });
/** How one is drawn on the map while it is placed. */
export const drawGarage = kind => g => {
  const { size: [w, l], lanes, shelves, through } = GARAGES[kind]; g.fillStyle = '#d8cfba'; g.fillRect(-w / 2, -l / 2, w, l); g.fillStyle = '#e0b93a'; for (const x of lanes.length > 1 ? lanes.slice(1).map(m => m - 2) : [-2, 2]) g.fillRect(x - 0.08, -l / 2, 0.16, l);
  g.fillStyle = '#a8743f'; for (const [x, z] of shelves) if (Math.abs(x) === w / 2) g.fillRect(x < 0 ? x + 0.2 : x - 0.7, z - 0.55, 0.5, 1.1); else g.fillRect(x - 0.55, z + 0.2, 1.1, 0.5);
  g.fillStyle = '#97402c'; g.fillRect(-w / 2, -l / 2, 0.3, l); g.fillRect(w / 2 - 0.3, -l / 2, 0.3, l); if (!through) g.fillRect(-w / 2, -l / 2, w, 0.3); if (lanes.length === 1) for (const s of [-1, 1]) g.fillRect(s < 0 ? -w / 2 : 2, l / 2 - 0.3, w / 2 - 2, 0.3);
  g.fillStyle = '#b98a58'; for (const x of lanes) for (const s of through ? [-1, 1] : [1]) for (const e of [-1, 1]) g.fillRect(x + e * 1.93 - 0.07, s > 0 ? l / 2 : -l / 2 - 1.9, 0.14, 1.9);
};
