// The Workers program of the laptop: the big map once more, inside the laptop, with every worker who has a phone on it, and beside it a list of them. The game goes on behind it, so they move.
import { listen } from './map.js';
const make = (tag, text) => { const e = document.createElement(tag); if (text) e.textContent = text; return e; };

export class CrewMap {
  /** map: the big map, whose drawing and lists it shares. crew(): [{ w, name, does, x, z }], those who have a phone. */
  constructor(map, crew) {
    const box = this.box = document.getElementById('crew'), find = s => box.querySelector(s); this.crew = crew; this.open = false; this.list = find('.names'); this.rows = [];
    // A view of its own on the same map: its place, its zoom and its canvas, and nothing to build.
    const view = this.view = Object.assign(Object.create(map), { canvas: find('canvas'), big: box, plan: null, asking: false, listed: false, open: false, scale: 2, x: 0, z: 0, marksAt: -1, changed: true, tell() {}, back() { return false; }, people: [], moved: () => { this.after = null; } });
    listen(view); this.after = null; this.was = ''; this.wait = 0;      // after: the worker it stays with, until the map is dragged
    find('.in').addEventListener('click', () => view.zoom(1.5)); find('.out').addEventListener('click', () => view.zoom(1 / 1.5)); find('.all').addEventListener('click', () => this.all());
    for (const b of box.querySelectorAll('button')) b.addEventListener('mousedown', e => e.preventDefault());
  }
  show() { this.open = true; this.after = null; this.was = ''; this.wait = 0; this.view.marksAt = -1; this.look(); this.all(); this.view.draw(0, { x: 0, y: 0 }); }
  hide() { this.open = false; this.view.held.clear(); }
  /** Moves and zooms so that all of them are in sight, with their names. */
  all() {
    const { view } = this, { people } = view, c = view.canvas; this.after = null; if (!people.length) return; const ends = k => [Math.min(...people.map(p => p[k])), Math.max(...people.map(p => p[k]))], [l, r] = ends('x'), [t, b] = ends('z');
    view.x = (l + r) / 2; view.z = (t + b) / 2; view.scale = Math.min(4, Math.max(0.3, Math.min((c.clientWidth - 150) / (r - l + 1), (c.clientHeight - 90) / (b - t + 1)))); view.changed = true;
  }
  /** Goes to one of them and stays with them. */
  follow(p) { this.after = p.w; this.view.scale = Math.max(3, this.view.scale); this.look(); }
  /** Where they are now, and what the list says. */
  look() {
    const { view } = this, people = view.people = this.crew(), me = view.me(), key = [me.x.toFixed(1), me.z.toFixed(1), me.facing.toFixed(1), ...people.map(p => p.x.toFixed(1) + ',' + p.z.toFixed(1))].join('|'); if (key !== this.was) { this.was = key; view.changed = true; }
    const one = people.find(p => p.w === this.after); if (one && (view.x !== one.x || view.z !== one.z)) { view.x = one.x; view.z = one.z; view.changed = true; }
    while (this.rows.length > people.length) this.rows.pop().row.remove();
    people.forEach((p, i) => {
      let r = this.rows[i]; if (!r) { const row = make('button'), name = make('b'), does = make('small'); row.type = 'button'; row.append(name, does); row.addEventListener('mousedown', e => e.preventDefault()); r = this.rows[i] = { row, name, does }; row.addEventListener('click', () => this.follow(r.p)); this.list.append(row); }
      r.p = p; if (r.name.textContent !== p.name) r.name.textContent = p.name; if (r.does.textContent !== p.does) r.does.textContent = p.does; r.row.classList.toggle('on', p.w === this.after);
    });
  }
  /** move: the walking keys. Gives false once nobody is left on it. */
  update(dt, move) {
    if (move.x || move.y) this.after = null; if ((this.wait -= dt) <= 0) { this.wait = 0.1; this.look(); }
    if (performance.now() - this.view.marksAt > 1000) this.view.changed = true;      // carts and trucks move too
    this.view.draw(dt, move); return this.view.people.length > 0;
  }
}
