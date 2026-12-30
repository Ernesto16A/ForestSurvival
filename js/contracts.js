// Contracts: a sheet of paper on a board beside the front door, one for everyone who lives in the house. It says who works on what. The player
// changes it there, also while the worker is away, see openWorker in main.js. A contract is there as long as its worker lives in the house, so nothing of it is saved.
import * as THREE from 'three';
import { WORK } from './workers.js';
import { JOBS, doesOf, gathered } from './jobs.js';

const W = 0.34, H = 0.44, HIGH = 1.42, ASIDE = 0.75, OUT = 0.1, STONE = 0.18, REACH = 2.4;      // W, H: the sheet. HIGH: its middle above the floor. ASIDE: how far from the middle of the door. OUT, STONE: how far from the middle of the wall, stones stick out more
const BOARD = new THREE.MeshLambertMaterial({ color: '#7d5530', flatShading: true }), NAIL = new THREE.MeshLambertMaterial({ color: '#4a4f55' });
const board = new THREE.BoxGeometry(W + 0.08, H + 0.08, 0.03), sheet = new THREE.PlaneGeometry(W, H), nail = new THREE.BoxGeometry(0.025, 0.025, 0.02);

/** What is written on the contract of someone. */
export const wording = (w, late) => [w.name, WORK[w.job] ? 'Factory work' : w.job === 'gather' && w.items ? w.items.length > 2 ? `Gather ${w.items.length} kinds` : `Gather ${w.items.map(gathered).join(', ')}` : w.job === 'supply' ? `Supply ${w.supplies ?? 'coal, food'}` : w.job === 'run' && w.unit ? doesOf(w).replace(/^runs/, 'Run') : JOBS[w.job]?.name ?? 'No work', w.hunger >= 0 ? 'Needs food' : late ? 'Until 21:00' : ''];

export class Contracts {
  constructor(scene, workers) { Object.assign(this, { scene, workers }); this.list = []; this.wait = 0; }
  /** Where the contract of someone hangs, or null while there is no way out of the house. taken: the places that are used already. */
  place(w, taken) {
    const t = w.bed.trailer; if (t) { const p = t.point(-1.02, t.model.room.board); return { ...p, y: t.pos.y + HIGH, nx: -t.cos, nz: t.sin }; }
    const way = this.workers.outOfHome(w.bed), d = way.find(s => s.shut)?.shut, p = way.findLast(s => s.x !== undefined); if (!d) return null;
    const nx = (p.x - d.x) / 1.15, nz = (p.z - d.z) / 1.15, y = this.workers.houses.surface(d.x - nx, d.z - nz, 0.5) ?? 0, out = this.workers.houses.has('wall', d.x, d.z, d.level)?.mat ? STONE : OUT;
    for (const s of [1, -1]) { const x = d.x + nx * out - nz * ASIDE * s, z = d.z + nz * out + nx * ASIDE * s, key = `${x.toFixed(2)},${z.toFixed(2)}`; if (!taken.has(key)) { taken.add(key); return { x, y: (y > -1 ? y : 0) + HIGH, z, nx, nz, key }; } }
    return null;
  }
  write(c, words) {
    const { ctx, map } = c, [name, job, late] = words; c.words = words.join(); ctx.fillStyle = '#f4ead0'; ctx.fillRect(0, 0, 204, 264); ctx.fillStyle = '#2b2114'; ctx.textAlign = 'center';
    const line = (text, y, size) => { do ctx.font = `700 ${size}px "Barlow Condensed", Impact, sans-serif`; while (ctx.measureText(text).width > 180 && --size > 12); ctx.fillText(text, 102, y); };
    line('CONTRACT', 62, 38); ctx.fillRect(22, 74, 160, 3); line(name, 118, 44); ctx.fillStyle = '#b23a22'; line(job, 162, 36); ctx.fillStyle = '#b9a988'; for (const y of late ? [222] : [186, 204, 222]) ctx.fillRect(22, y, y === 222 ? 90 : 160, 4); if (late) { ctx.fillStyle = '#2f5d7c'; line(late, 204, 32); } map.needsUpdate = true;
  }
  make(w) {
    const canvas = document.createElement('canvas'); canvas.width = 204; canvas.height = 264; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const group = new THREE.Group(), paper = new THREE.Mesh(sheet, new THREE.MeshLambertMaterial({ map })), pin = new THREE.Mesh(nail, NAIL); paper.position.z = 0.017; pin.position.set(0, H / 2 - 0.025, 0.022); group.add(new THREE.Mesh(board, BOARD), paper, pin); this.scene.add(group);
    return { w, group, paper, map, ctx: canvas.getContext('2d'), words: '' };
  }
  drop(c) { this.scene.remove(c.group); c.map.dispose(); c.paper.material.dispose(); }
  /** Hangs up what is missing, takes down what is over, and writes what changed. */
  settle() {
    const taken = new Set(), next = [];
    for (const w of this.workers.list) {
      const at = w.coming ? null : this.place(w, taken); if (!at) continue; const c = this.list.find(c => c.w === w) ?? this.make(w); Object.assign(c, at); next.push(c);
      c.group.position.set(at.x, at.y, at.z); c.group.rotation.y = Math.atan2(at.nx, at.nz); const words = wording(w, this.workers.now !== undefined && this.workers.overtime(w, this.workers.now)); if (c.words !== words.join()) this.write(c, words);
    }
    for (const c of this.list) if (!next.includes(c)) this.drop(c); this.list = next;
  }
  /** The ones the player can reach, from the side they hang on. */
  reach(pos) { return this.list.filter(c => Math.hypot(c.x - pos.x, c.z - pos.z) < REACH && (pos.x - c.x) * c.nx + (pos.z - c.z) * c.nz > 0 && Math.abs(c.y - HIGH - pos.y) < 1); }
  points(c) { return [-0.12, 0, 0.12].map(d => ({ x: c.x, y: c.y + d, z: c.z })); }
  update(dt, pos, far) { if ((this.wait -= dt) <= 0) { this.wait = 1; this.settle(); } for (const c of this.list) { if (c.w.bed.trailer) { const at = this.place(c.w); Object.assign(c, at); c.group.position.set(at.x, at.y, at.z); c.group.rotation.y = Math.atan2(at.nx, at.nz); } c.group.visible = Math.hypot(c.x - pos.x, c.z - pos.z) < Math.min(far, 90); } }
}
