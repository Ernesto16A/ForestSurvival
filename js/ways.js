// Finds a way on foot from one place outside to another, around everything solid but closed fence gates, which are opened on the way. It looks a little further every frame, so that it doesn't
// hold up the game.
import { CHUNK } from './grid.js';
import { obstaclesAt } from './world.js';

const ROUND = 0.42, MARGIN = 30, STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
export class Way {
  constructor(from, to) {
    this.from = from; this.to = to; this.x0 = Math.floor(Math.min(from.x, to.x)) - MARGIN; this.z0 = Math.floor(Math.min(from.z, to.z)) - MARGIN;
    this.wide = Math.ceil(Math.abs(from.x - to.x)) + 2 * MARGIN + 2; this.deep = Math.ceil(Math.abs(from.z - to.z)) + 2 * MARGIN + 2; const n = this.wide * this.deep;
    this.cost = new Float32Array(n).fill(Infinity); this.back = new Int32Array(n).fill(-1); this.shut = new Uint8Array(n); this.free = new Int8Array(n); this.chunks = new Map(); this.doors = new Set(); this.heap = [];
    this.goal = this.cell(to.x, to.z); this.start = this.cell(from.x, from.z); this.free[this.goal] = this.free[this.start] = 1; this.cost[this.start] = 0; this.push(this.start, this.guess(this.start)); this.path = null;
  }
  cell(x, z) { return (Math.floor(x) - this.x0) * this.deep + Math.floor(z) - this.z0; }
  middle(i) { return { x: Math.floor(i / this.deep) + this.x0 + 0.5, z: i % this.deep + this.z0 + 0.5 }; }
  guess(i) { const a = this.middle(i), b = this.middle(this.goal), dx = Math.abs(a.x - b.x), dz = Math.abs(a.z - b.z); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); }
  push(i, f) { const h = this.heap; let k = h.length; h.push([f, i]); while (k) { const up = (k - 1) >> 1; if (h[up][0] <= f) break; h[k] = h[up]; k = up; } h[k] = [f, i]; }
  pull() { const h = this.heap, top = h[0], last = h.pop(); if (h.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= last[0]) break; h[k] = h[c]; k = c; } h[k] = last; } return top[1]; }
  /** Whether there is room for someone at a place. */
  room(x, z) {
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK), key = cx + ',' + cz; let list = this.chunks.get(key);
    if (!list) { const mx = (cx + 0.5) * CHUNK, mz = (cz + 0.5) * CHUNK; const all = obstaclesAt(mx, mz); for (const o of all) if (o.pass) this.doors.add(o.pass); this.chunks.set(key, list = all.filter(o => !o.cart && !o.gate && !o.pass && (o.low ?? 0) < 1.6 && (o.top ?? 9) > 0.35 && Math.abs(o.x - mx) < CHUNK / 2 + 2 && Math.abs(o.z - mz) < CHUNK / 2 + 2)); }
    return !list.some(o => Math.abs(o.x - x) < o.r + ROUND && Math.hypot(o.x - x, o.z - z) < o.r + ROUND);
  }
  /** Whether a wall is between two places that are next to each other. */
  walled(a, b) { const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; this.room(x, z); return this.chunks.get(Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK)).some(o => o.house && Math.hypot(o.x - x, o.z - z) < o.r + 0.12); }
  open(i) { if (!this.free[i]) { const { x, z } = this.middle(i); this.free[i] = this.room(x, z) ? 1 : -1; } return this.free[i] > 0; }
  /** Looks on for so many milliseconds. Gives whether it is finished: then path has the places to walk to, straight there when no way was found. */
  look(ms = 1) {
    const end = performance.now() + ms; if (this.path) return true;
    for (let n = 1; this.heap.length; n++) {
      const i = this.pull(); if (this.shut[i]) continue; this.shut[i] = 1; if (i === this.goal) { this.trace(); return true; }
      const a = Math.floor(i / this.deep), b = i % this.deep;
      for (const [da, db, far] of STEPS) {
        const u = a + da, v = b + db, j = u * this.deep + v; if (u < 0 || v < 0 || u >= this.wide || v >= this.deep || this.shut[j] || !this.open(j)) continue;
        if (da && db && !(this.open(a * this.deep + v) && this.open(u * this.deep + b))) continue;
        if ((i === this.start || j === this.goal) && this.walled(this.middle(i), this.middle(j))) continue;      // those two are always free, so a wall right beside them has to be looked for
        const cost = this.cost[i] + far; if (cost < this.cost[j] - 1e-4) { this.cost[j] = cost; this.back[j] = i; this.push(j, cost + this.guess(j)); }
      }
      if (n % 8 === 0 && performance.now() > end) return false;
    }
    this.path = [this.to]; return true;
  }
  /** Leaves out every place that can be passed by in a straight line. */
  trace() {
    const all = []; for (let i = this.goal; i >= 0; i = this.back[i]) all.unshift(this.middle(i)); all[0] = this.from; all[all.length - 1] = this.to; const out = []; let at = 0;
    const straight = (a, b) => { const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / 0.35); for (let k = 1; k < n; k++) if (!this.room(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n)) return false; return true; };
    while (at < all.length - 1) { let to = at + 1; for (let k = Math.min(all.length - 1, at + 24); k > to; k -= 3) if (straight(all[at], all[k])) { to = k; break; } out.push(all[to]); at = to; }
    // Through the middle of every doorway on the way: { door } opens it, { shut } closes it again.
    let from = this.from; this.path = out.flatMap(to => {
      const by = [...this.doors].flatMap(d => { const flat = Math.round(d.x) % 2 !== 0, a = flat ? from.z - d.z : from.x - d.x, b = flat ? to.z - d.z : to.x - d.x; if (a * b >= 0) return []; const t = a / (a - b), at = flat ? from.x + (to.x - from.x) * t - d.x : from.z + (to.z - from.z) * t - d.z; return Math.abs(at) < 1 ? [{ d, t, way: Math.sign(b), flat }] : []; }).sort((p, q) => p.t - q.t); from = to;
      return [...by.flatMap(({ d, way, flat }) => { const p = k => flat ? { x: d.x, z: d.z + way * k } : { x: d.x + way * k, z: d.z }; return [p(-0.6), { door: d }, p(1), { shut: d }]; }), to];
    });
  }
}
