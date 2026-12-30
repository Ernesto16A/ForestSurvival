// The build menu (B) and the ghost that shows where something will stand.
import * as THREE from 'three';
import { groundAt } from './world.js';
import { fit, gridLines } from './grid.js';

const NEAREST = 1.35, FARTHEST = 4;      // how far from the player something can be placed, in metres
const $ = id => document.getElementById(id);

/** The spot on the ground the camera looks at, between least and most metres ahead of the player. side: how far the camera is to the player's right. */
export function lookSpot(camera, pos, yaw, side, least, most) {
  const look = camera.getWorldDirection(new THREE.Vector3()), t = look.y < -0.02 ? -(camera.position.y - Math.max(0, pos.y)) / look.y : Infinity;
  const ahead = -(camera.position.x + look.x * t - pos.x) * Math.sin(yaw) - (camera.position.z + look.z * t - pos.z) * Math.cos(yaw), far = t === Infinity ? most : Math.min(most, Math.max(least, ahead));
  return { x: pos.x - Math.sin(yaw) * far + Math.cos(yaw) * side, z: pos.z - Math.cos(yaw) * far - Math.sin(yaw) * side };
}

const REST = 200;      // ms
export class Builder {
  /** plans: things that can be built, { name, needs, near, ghost(), check(x, z, turn), place(x, z, turn), size, ahead }. near: how close it can be placed, far: how far away.
   *  size and ahead: the cells of the grid it takes, see fit.
   *  corner: it stands where the lines of the grid meet, with size [0, 0]. There the ground may be higher on one side.
   *  ask(x, z, turn): a question before it is placed, { title, options }, or null; the option goes to place as well.
   *  find(camera, pos, yaw, quarters, spot): for parts of a house, which can also be higher up; after one is placed the next one follows, unless once is set. plans: a menu of its own. check gives the reason why not, or null.
   *  keep(cells): can be set to say why a piece of ground has to stay free. Plans with `anywhere` don't ask.
   *  wheel(found): what the wheel does with it, { word, info, touch }, touch: the words for a touch screen, when that isn't turning.
   *  storeys: it can stand on any floor of a house, so check and place get the height of that floor last.
   *  floor: it brings its own foundations, so the ground under it may have some already.
   *  onMenu(open): called when the menu opens and closes. */
  constructor(scene, plans, onMenu) {
    this.onMenu = onMenu; this.up = null; this.seated = null;      // seated(back): set while the player sits at a desk. There a menu doesn't close after a choice or on the way back, and this opens the next one. up(): opens the menu that this one came from, for the way back
    this.scene = scene; this.keep = null; this.plans = plans; this.mode = null; this.chosen = 0; this.plan = null; this.ghost = null; this.grid = gridLines(); this.quarters = 0; this.at = new THREE.Vector3(); this.problem = null;
    // The buttons below the rows. On the way there the cursor slides over other rows, so what counts is the last one it rested on.
    this.over = -1; this.since = 0; this.rested = -1; this.shownAt = 0; const keys = $('plans-keys');
    for (const [id, go] of [['plans-yes', () => this.choose(this.chosen)], ['plans-no', () => this.back()]]) { const b = $(id); b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', () => { if (this.mode === 'menu' && !this.tooSoon()) go(); }); }
    keys.addEventListener('pointerenter', () => { if (this.mode !== 'menu') return; this.leaveRow(); if (this.rested >= 0) this.mark(this.rested); });
  }
  /** Keeps in mind which row the cursor was on, if it was more than passing by. */
  leaveRow() { if (this.over >= 0 && performance.now() - this.since > REST) this.rested = this.over; this.over = -1; }
  /** At a desk one menu follows the other under the cursor: the second half of a double click isn't meant for the new one. */
  tooSoon() { return !!(this.seated || this.up) && performance.now() - this.shownAt < 250; }
  open() { this.list('Build', this.plans, i => this.start(this.plans[i])); }
  /** go: for a choice that leads somewhere else. */
  start(plan) { if (plan.go) return plan.go(); this.mode = 'place'; this.plan = plan; this.ghost = plan.ghost(); this.quarters = 0; this.scene.add(this.ghost.object, this.grid.mesh); }
  /** Opens a menu. options: [{ name, needs, off, stay }], off when it can't be chosen now, stay when the menu is opened anew by what it does. pick(i) is called with the choice. */
  list(title, options, pick) {
    this.up = null; if (!this.seated) $('plans-esc').textContent = 'Close'; if (this.mode !== 'menu') this.close(); const already = this.mode === 'menu'; this.mode = 'menu'; this.options = options; this.pick = pick; $('plans-title').textContent = title;
    this.rows = options.map((p, i) => {
      const row = document.createElement('button'), key = document.createElement('b'), name = document.createElement('span'), needs = document.createElement('small');
      row.type = 'button'; row.tabIndex = -1; key.textContent = i === 9 ? 0 : i + 1; name.textContent = p.name; needs.textContent = p.needs; row.append(key, name, needs); row.classList.toggle('lacking', !!p.off);
      row.addEventListener('mousedown', e => e.preventDefault());        // the keys stay with the game
      row.addEventListener('pointermove', () => { if (this.mode !== 'menu') return; if (this.over !== i) { this.leaveRow(); this.over = i; this.since = performance.now(); } this.mark(i, true); }); row.addEventListener('click', () => { if (!this.tooSoon()) this.choose(i); });
      return row;
    });
    $('plans-list').replaceChildren(...this.rows); this.over = -1; this.mark(0); this.shownAt = performance.now(); $('plans').classList.toggle('long', options.length > 6 || !!this.seated);      // at a desk all menus have the same size, so that nothing moves under the cursor
    $('plans').classList.remove('off'); if (!already) this.onMenu(true);
  }
  /** The way back from the menu that was just opened: up() opens the one before it. */
  below(up) { this.up = up; $('plans-esc').textContent = 'Back'; }
  /** hover: the cursor does it, and not the wheel or the game. */
  mark(i, hover = false) { this.chosen = (i + this.rows.length) % this.rows.length; if (!hover) this.rested = this.chosen; this.rows.forEach((r, k) => r.classList.toggle('on', k === this.chosen)); }
  choose(i) {
    if (this.mode !== 'menu' || !this.options[i]) return;
    const { pick } = this, option = this.options[i]; if (option.plans) return this.list(option.title ?? option.name, option.plans, k => this.start(option.plans[k]));
    if (!option.stay && !this.seated) this.close(); const { options } = this; pick(i); if (this.seated && !option.stay && this.options === options) this.seated(false);
  }
  /** Closes the menu. After a question it goes back to placing. */
  back() { if (this.seated) return this.seated(true); if (this.up) return this.up(); const { asked } = this; this.close(); if (asked) { this.start(asked.plan); this.quarters = asked.quarters; } }
  close() {
    const menu = this.mode === 'menu'; this.mode = this.asked = this.up = null; $('plans').classList.add('off'); if (menu) this.onMenu(false);
    if (this.ghost) { this.scene.remove(this.ghost.object, this.grid.mesh); this.ghost = null; }
  }
  /** Turns what is being placed, a quarter at a time. */
  turnBy(n) { this.quarters += n; }
  /** Moves the ghost to the place on the grid that the camera looks at, within reach of the player. side: how far the camera is to the player's right. */
  aim(camera, pos, yaw, side) {
    const { plan } = this, least = plan.near ?? NEAREST, spot = lookSpot(camera, pos, yaw, side, least, plan.far ?? least + FARTHEST - NEAREST);
    if (plan.find) {
      const f = this.found = plan.find(camera, pos, yaw, this.quarters, spot); this.at.set(f.x, f.y, f.z); this.turn = f.turn; this.problem = f.problem ?? this.kept(f.cells, f.level > 0);
      this.ghost.object.position.copy(this.at); this.ghost.object.rotation.y = f.turn; this.ghost.show?.(f); this.ghost.allowed(!this.problem); return this.grid.show(f.cells, this.problem, Math.max(0, f.base ?? f.y));
    }
    let { x, z, turn, cells } = fit(spot.x, spot.z, yaw + this.quarters * Math.PI / 2, plan.size, plan.ahead, plan.cell); if (plan.slide) ({ x, z, cells } = this.slid({ x, z, cells }, turn, spot, pos)); const y = plan.storeys ? Math.max(0, groundAt(x, z, pos.y)) : 0, up = y > 1.5; this.at.set(x, y, z); this.turn = turn;
    this.problem = (plan.storeys ? plan.check(x, z, turn, y) : plan.check(x, z, turn)) ?? (plan.floor ? pos.y > 1.5 ? 'This only goes on the ground floor' : null : plan.corner && pos.y <= 1.5 ? null : this.uneven(cells, pos, plan.storeys)) ?? this.kept(cells, up);
    this.ghost.object.position.set(this.at.x, plan.floor ? 0 : Math.max(0, groundAt(x, z, y)), this.at.z); this.ghost.object.rotation.y = turn; this.ghost.allowed(!this.problem); this.grid.show(cells, this.problem, Math.max(0, groundAt(x, z, y)));
  }
  /** Something in the way, such as a fence: the free place a cell further that is closest to where the player looks, if there is one. */
  slid(at, turn, spot, pos) {
    const { plan } = this, free = p => !(plan.check(p.x, p.z, turn) ?? this.uneven(p.cells, pos) ?? this.kept(p.cells)); if (free(at)) return at;
    const far = p => Math.hypot(p.x - spot.x, p.z - spot.z); return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ({ x: at.x + a, z: at.z + b, cells: { ...at.cells, x: at.cells.x + a, z: at.cells.z + b } })).filter(p => far(p) < 1.25).sort((a, b) => far(a) - far(b)).find(free) ?? at;
  }
  /** up: it goes on a higher storey. */
  kept(cells, up = false) { return this.plan.anywhere ? null : this.keep?.(cells, up) ?? null; }
  /** Things stand on one height: not half on a foundation, and not upstairs, since for most of them the world only knows one ground. storeys: this one can. */
  uneven(c, pos, storeys) {
    if (!storeys && pos.y > 1.5) return 'This only goes on the ground floor';
    const high = [-1, 1].flatMap(a => [-1, 1].map(b => groundAt(c.x + a * (c.hw - 0.1), c.z + b * (c.hl - 0.1), storeys ? pos.y : 0))); return Math.max(...high) - Math.min(...high) > 0.1 ? 'The ground is not level here' : null;
  }
  place() {
    if (this.problem) return false;
    if (this.plan.find) { this.plan.place(this.found); if (this.plan.once) this.close(); return true; }
    const { plan, turn, quarters } = this, { x, z } = this.at, ask = plan.ask?.(x, z, turn);
    if (ask) { this.list(ask.title, ask.options, i => plan.place(x, z, turn, ask.options[i])); this.asked = { plan, quarters }; return true; }
    if (plan.storeys) plan.place(x, z, turn, this.at.y); else plan.place(x, z, turn); this.close();
    return true;
  }
}
