// Foals. They walk like sheep, see sheep.js, but look like small horses. One runs along with its mother, also when she is ridden or pulls a
// cart, and after three days, or sooner when it gets carrots, it is a horse like the others.
import { Sheep } from './sheep.js';
import { Horses, horseLook } from './horses.js';

export const FOAL_WORTH = 30;      // what the market pays for one
const PACE = { graze: 0.9, walk: 2.4, run: 11.8, turn: 3.6 }, STAY = [2.8, 4.6];      // STAY: how close it comes to its mother, and how far away she may be before it follows
export class Foals extends Sheep {
  constructor(scene, saved, lost, herd) { super(scene, null, lost); this.herd = herd; this.reset(saved); }
  get layer() { return 'foals'; }
  daily() { return true; }
  get cub() { return 'foal'; }
  get pace() { return PACE; }
  get wide() { return 0.3; }
  get mothers() { return this.herd?.list ?? []; }
  build(coat) { return horseLook(coat); }
  size(s) { return 0.52 + 0.4 * this.age(s); }
  points(s) { const k = this.size(s); return [-0.5, 0, 0.5].map(d => ({ x: s.x + Math.sin(s.turn) * d * k, y: s.group.position.y + 1.1 * k, z: s.z + Math.cos(s.turn) * d * k })); }
  mature(s) { this.remove(s); this.herd.grow(s); }
  /** Its mother has it. */
  add(o) { const s = this.make(o); this.list.push(s); this.settle(); return s; }
  stray(s, dt, more) {
    const m = this.mothers.includes(s.ma) ? s.ma : null, far = m ? Math.hypot(m.x - s.x, m.z - s.z) : 0;
    if (!m || far < STAY[s.goal?.ma ? 0 : 1]) { if (s.goal?.ma) { s.goal = s.way = null; s.stuck = 0; this.settle(); } return super.stray(s, dt, more); }
    if (!s.goal?.ma) { s.goal = { ma: true }; s.way = s.near = null; s.stuck = 0; this.settle(); } this.follow(s, 2, dt, m, more.slice(m === this.herd.ridden ? 1 : 0));
  }
  show(s, dt) { s.fast ??= 0; s.seed ??= 1; Horses.prototype.show.call({ ridden: null }, s, dt); s.group.scale.setScalar(this.size(s)); }
}
