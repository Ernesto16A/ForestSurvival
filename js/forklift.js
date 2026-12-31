// The forklift: what it looks like, and lifting pallets with everything on them. Its nose points along +Z, the fork is in front and the
// wheels at the back steer. It is built and driven like the trucks, see truck.js. The fork finds its height by itself: the driver goes up to
// a pallet, or to a place for the one that is carried, and presses one key. The fork is two metres long: a pallet from its short end, or two that stand
// side by side, when it goes all the way in under both.
// What it carries is its load, as on a bed: a list of { kind, x, z, y, turn }, measured from the middle of the pallet at the bottom that is closer to the driver.
import * as THREE from 'three';
import { allNear, groundAt } from './world.js';
import { FULL_PILE, tiers, tooHigh, towering, berths, borne, clash, footOf, highOf, isLong, isPart, outOf, into, stackOn, TANKS } from './items.js';
import { BLOCKED, GHOST } from './fires.js';
import { CRADLE, HEADERS, headModel, LIFTED, loadHead, loadRack } from './harvester.js';
import { bench, C, FACE, HOODS, MODELS, seatOf, secondOf, TINES, weld } from './truck.js';

const TYRE = 0.3, CARRY = 0.13, RAISE = 1.4, MOST = 8.6, STAGES = 5;      // CARRY: how high a pallet is carried, RAISE: how fast the fork goes up, in metres and seconds, MOST: how high: enough for the sixth pallet of barrels. STAGES: how many parts of the mast slide out of each other
const SEAT = LIFTED.seat;
const quarter = Math.PI / 2, round = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = k => k * k * (3 - 2 * k);
/** The turn closest to a that is some quarters, or halves, away from b. */
const nearest = (a, b, step = quarter) => b + Math.round((a - b) / step) * step;

export function buildForklift(has, ghost) {
  const { root, body, piece, add, box, slab, steering, electrics, motor, lidOf, hung, tankAt } = bench(has, ghost), { rear, base } = MODELS.forklift, back = rear + base;
  // Two beams: the frame, and the mast with the four posts of the roof
  piece('beam', 0); box(C.dark, 0.7, 0.2, 1.7, 0, 0.36, -0.25);
  piece('beam', 1); for (const s of [-1, 1]) { box(C.dark, 0.06, 1.95, 0.1, s * 0.3, 1.14, 0.7); box(C.dark, 0.06, 1.2, 0.06, s * 0.45, 1.55, -0.92).rotation.x = 0.12; box(C.dark, 0.06, 1.35, 0.06, s * 0.45, 1.48, 0.47).rotation.x = -0.16; }
  box(C.dark, 0.66, 0.08, 0.1, 0, 2.08, 0.7); box(C.dark, 0.66, 0.1, 0.1, 0, 0.3, 0.7);
  piece('engine', 0); motor({ x: -0.09, y: 0.475, z: -0.85, w: 0.32, h: 0.31, l: 0.42, front: -1, turbo: [0.185, 0.66, -0.88, 0.8] });
  piece('tank', 0); const { size, bands } = TANKS[has.fitted?.[0] ?? 'tank'], r = 0.15 * size[0], wide = 0.66 * size[1], holder = tankAt(0, 1.12, -0.88, wide, true, r); add(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 8), C.block, 0, 1.12 + r * 0.75, -0.88 - r * 0.75, holder).rotation.x = -Math.PI / 4; add(new THREE.CylinderGeometry(r, r, wide, 10), C.metal, 0, 1.12, -0.88, holder).rotation.z = Math.PI / 2; for (const x of bands.map(b => b * wide)) add(new THREE.CylinderGeometry(r + 0.01, r + 0.01, 0.05, 10), C.dark, x, 1.12, -0.88, holder).rotation.z = Math.PI / 2;

  // Two panels: the body with the seat, and the front with the steering wheel and the roof
  piece('panel', 0);
  for (const s of [-1, 1]) { slab(C.ochre, [[-1.12, 0.4], [-1.12, 0.86], [-1.02, 0.96], [-0.1, 0.9], [-0.1, 0.4]], 0.18, s * 0.37); box(C.trim, 0.02, 0.06, 0.8, s * 0.46, 0.52, -0.6); }
  box(C.ochre, 0.56, 0.11, 0.98, 0, 0.885, -0.6); box(C.dark, 0.56, 0.36, 0.05, 0, 0.65, -0.4);
  const lid = lidOf(HOODS.forklift); box(C.ochre, 0.54, 0.37, 0.05, 0, 0.662, -1.13, lid); for (const y of [0.55, 0.64, 0.73]) box(C.dark, 0.44, 0.045, 0.03, 0, y, -1.16, lid); hung(lid);
  box(C.dark, 0.5, 0.1, 0.46, 0, 0.93, -0.32); box(C.dark, 0.5, 0.5, 0.1, 0, 1.2, -0.58); for (const s of [-1, 1]) box(C.brake, 0.12, 0.08, 0.03, s * 0.34, 0.78, -1.13);
  piece('wool', 0); box(C.wool, 0.42, 0.4, 0.15, 0, 1.24, -0.57); box(C.wool, 0.44, 0.06, 0.38, 0, 0.99, -0.3);
  piece('panel', 1);
  slab(C.ochre, [[0.3, 0.36], [0.3, 0.98], [0.42, 1.02], [0.6, 0.7], [0.6, 0.36]], 0.92); box(C.dark, 0.9, 0.05, 0.5, 0, 0.46, 0.12);
  box(C.ochre, 1.0, 0.06, 0.1, 0, 2.16, 0.36); box(C.ochre, 1.0, 0.06, 0.1, 0, 2.16, -0.96); for (const s of [-1, 1]) box(C.ochre, 0.07, 0.06, 1.4, s * 0.47, 2.16, -0.3); for (let i = 0; i < 4; i++) box(C.dark, 0.9, 0.03, 0.06, 0, 2.16, -0.76 + i * 0.3);
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), C.lamp, s * 0.38, 0.84, 0.6).rotation.x = Math.PI / 2;
  const wheel = steering(0, 1.24, 0.2, 0.3); electrics({ dash: { y: 0.9, z: 0.243, wide: 0.8 }, boards: [[-0.28, 1.055, 0.36, -0.32]] });

  // Four iron bars: the two tines, and the frame behind them. The mast slides up when they go high.
  const fork = new THREE.Group(), cargo = new THREE.Group(), slides = Array.from({ length: STAGES }, () => new THREE.Group()); fork.add(cargo); body.add(fork, ...slides); cargo.position.z = FACE + 1;
  for (const [i, s] of [[0, 1], [1, -1]]) { piece('iron', i); box(C.metal, 0.12, 0.035, TINES, s * 0.22, 0.068, FACE + TINES / 2, fork); box(C.metal, 0.12, 0.5, 0.05, s * 0.22, 0.3, FACE - 0.01, fork); }
  for (const [i, y] of [[2, 0.16], [3, 0.46]]) { piece('iron', i); box(C.dark, 0.78, 0.09, 0.05, 0, y, FACE - 0.05, fork); if (i === 3) for (const x of [-0.36, 0, 0.36]) box(C.dark, 0.04, 0.72, 0.04, x, 0.68, FACE - 0.04, fork); }
  piece('beam', 1); slides.forEach((slide, i) => { const k = i * 0.004; for (const s of [-1, 1]) box(C.metal, 0.035 - k, 1.9 - k, 0.07 - k * 2, s * 0.25, 1.14, 0.7, slide); box(C.metal, 0.5, 0.06 - k, 0.07 - k * 2, 0, 2.02, 0.7, slide); });      // each fits into the one before

  const wheels = [], tyre = new THREE.CylinderGeometry(TYRE, TYRE, 0.2, 14), hub = new THREE.CylinderGeometry(0.15, 0.15, 0.22, 8); tyre.rotateZ(quarter); hub.rotateZ(quarter);
  [[1, rear], [-1, rear], [1, back], [-1, back]].forEach(([s, z], i) => {
    const steer = new THREE.Group(), spin = new THREE.Group(); steer.position.set(s * 0.46, TYRE, z); steer.add(spin); root.add(steer); piece('wheel', i);
    add(tyre, C.tyre, 0, 0, 0, spin); add(hub, C.hub, 0, 0, 0, spin); box(C.dark, 0.23, 0.05, 0.2, 0, 0, 0, spin); wheels.push({ steer, spin, front: z === back });
  });
  weld(body, wheel, lid, fork, ...slides); weld(fork, cargo); for (const slide of slides) weld(slide);
  return { root, body, wheels, wheel, fork, cargo, slides, lid };
}

/** A pallet that can be lifted: what lies on it is only looked up when it is asked for. */
const liftable = (at, find, take) => { let all; return { ...at, get all() { return all ??= find(); }, take }; };
/** The things that are close enough to a place to touch what is set down there. */
const around = (at, list) => list.filter(o => Math.hypot(o.x - at.x, o.z - at.z) < 3.4), ALONE = 'There is only room for one of the two here';

/** What happens between the fork and everything that pallets stand on. */
export class Forks {
  /** kits: the lists of vehicles with a bed. */
  constructor(scene, items, trucks, kits, halls) {
    Object.assign(this, { items, trucks, kits, halls }); this.box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), GHOST); this.box.visible = false; scene.add(this.box);
  }
  /** Where the middle of the first pallet on the fork is, as a frame, see items.js. */
  tip(t) { return { ...t.point(0, seatOf(t.load)), y: t.pos.y + t.lift, turn: t.heading }; }
  /** How far a place is from there: to the side and ahead. */
  off(t, p, seat = this.seat(t)) { const dx = p.x - t.pos.x, dz = p.z - t.pos.z; return { side: dx * t.cos - dz * t.sin, ahead: dx * t.sin + dz * t.cos - seat }; }
  /** How far ahead of the forklift the middle of what it carries is. */
  seat(t) { return t.bears ? SEAT : seatOf(t.load); }
  /** Whether the fork should already go to the height of a place. */
  ahead(t, p) { const { side, ahead } = this.off(t, p); return Math.abs(side) < 1.1 && ahead > -0.8 && ahead < 2.6; }
  far(t, p) { const { side, ahead } = this.off(t, p); return Math.hypot(side, ahead); }
  /** Whether what is carried is close enough to a place on a bed. From beside a long one it need not be right at the middle, and the fork may reach too far. */
  at(t, p) { const { side, ahead } = this.off(t, p); return Math.hypot(side, ahead) < 0.7 || Math.abs(side) < 1.1 && ahead < 0.55 && ahead > -0.95; }
  /** How far the fork is under a pallet that stands there: how far beside its middle, how far the middle is from the back of the fork, and how far that still is from its closest edge. */
  under(t, p) {
    const dx = p.x - t.pos.x, dz = p.z - t.pos.z, across = Math.abs(Math.sin(p.turn - t.heading)) > 0.7, side = dx * t.cos - dz * t.sin, mid = dx * t.sin + dz * t.cos - FACE; return { across, side, mid, gap: mid - (across ? 0.5 : 1) };
  }
  /** All vehicles near that have a bed, as [kit, vehicle, the frame of the bed]. */
  beds(t) {
    const p = t.point(0, FACE + 1), out = [];
    for (const kit of this.kits) for (const c of kit.list) { const top = kit.topOf(c); if (c === t || !top || top.closed || top.bulk || top.only || !kit.done(c) || Math.hypot(c.x - p.x, c.z - p.z) > top.long + Math.abs(top.mid) + 4) continue; out.push([kit, c, { ...kit.place(c, 0, top.mid), y: c.group.position.y + top.high, turn: kit.along(c) }, top]); }
    return out;
  }
  loose(t) { const p = t.point(0, FACE + 1); return this.items.loose.filter(o => Math.hypot(o.x - p.x, o.z - p.z) < 5 && Math.abs(o.y - t.pos.y) < 12); }

  // ---------- picking up ----------
  /** The pallets that can be lifted here: all: every one near, pile: the ones in the pile the fork is at, from the bottom up, each { x, z, y, turn, all, take }. all: it and what lies on it, in the world. take: takes that away from there. */
  around(t) {
    const all = [], loose = this.loose(t), add = o => { const { side, gap } = this.under(t, o); if (Math.abs(side) < 1.1 && gap > -1.2 && gap < 3.6) all.push(o); };
    for (const p of loose) if (p.kind === 'pallet') add(liftable({ x: p.x, z: p.z, y: p.y, turn: p.turn }, () => stackOn(p, around(p, loose)), list => this.items.lift(list)));
    for (const [kit, c, bed] of this.beds(t)) for (const p of c.load) if (p.kind === 'pallet') {
      const it = outOf(bed, p); add(liftable({ x: it.x, z: it.z, y: it.y, turn: it.turn }, () => stackOn(p, c.load).map(o => outOf(bed, o)), () => { const gone = stackOn(p, c.load); c.load = c.load.filter(o => !gone.includes(o)); kit.sink(c.load); kit.heap(c); }));
    }
    for (const d of this.halls.docks(t.point(0, FACE + 1), 3.5)) {
      const n = d.stock.length === 1 && d.stock[0][0] === 'pallet' ? d.stock[0][1] : 0;
      for (let i = 0; i < n; i++) add(liftable({ ...d.at, y: d.at.y + i * highOf('pallet') }, () => Array.from({ length: n - i }, (_, k) => ({ kind: 'pallet', ...d.at, y: d.at.y + (i + k) * highOf('pallet') })), () => { for (let k = i; k < n; k++) this.halls.take(d); }));
    }
    if (!all.length) return { all, pile: [] }; const far = o => { const { side, gap } = this.under(t, o); return Math.hypot(side, gap); }, best = all.reduce((a, b) => far(b) < far(a) ? b : a);
    return { all, pile: all.filter(o => Math.hypot(o.x - best.x, o.z - best.z) < 0.35).sort((a, b) => a.y - b.y) };
  }
  pile(t) { return this.around(t).pile; }
  /** The pallet right behind one that lies across the fork, side by side with it and as high, when the fork reaches under that one too, or undefined. */
  behind(t, one, all) {
    if (!this.under(t, one).across) return; const s = Math.sin(one.turn), c = Math.cos(one.turn);
    return all.find(o => { const { mid } = this.under(t, o), dx = o.x - one.x, dz = o.z - one.z, wide = Math.abs(dx * c - dz * s); return o !== one && Math.abs(o.y - one.y) < 0.03 && wide > 0.9 && wide < 1.15 && Math.abs(dx * s + dz * c) < 0.25 && Math.abs(Math.sin(o.turn - one.turn)) < 0.1 && mid > this.under(t, one).mid && mid < TINES - 0.12; });
  }
  /** The one of a pile that is chosen until the driver picks another one: the one on top that has something on it, or the lowest when they are all empty. */
  chosen(t, pile) {
    if (!t.aim || Math.hypot(t.aim.x - pile[0].x, t.aim.z - pile[0].z) > 0.4) { const [{ x, z }] = pile, one = pile.find(p => { const known = new Map(); return !p.all.some(o => o.kind === 'pallet' && tiers(o, p.all, known)); }) ?? pile[0]; t.aim = { x, z, y: one.y }; }
    return pile.reduce((a, b) => Math.abs(b.y - t.aim.y) < Math.abs(a.y - t.aim.y) ? b : a);
  }
  /** Goes to the next pallet of the pile, from the bottom up. */
  next(t) {
    if (t.task || t.load.length) return; if (t.now?.head) { const { one, pile } = this.heads(t, !!t.bears); if (one && pile.length > 1) { t.pick.y = pile[(pile.indexOf(one) + 1) % pile.length].y; t.wait = 0; } return; } const pile = this.pile(t); if (pile.length < 2) return; const i = pile.indexOf(this.chosen(t, pile)); t.aim.y = pile[(i + 1) % pile.length].y;
  }

  // ---------- headers of a harvester ----------
  get trailers() { return this.kits[1]; }
  /** The headers here that can be lifted, or, with free, the places for the one that is carried: each { x, z, y, turn, name, kind, take or put(kind, has, where it points) }. x, z: the middle of the header. In a rack a forklift only gets at them from the front. */
  heads(t, free) {
    const out = [], { trailers } = this, turned = (l, way) => l.heading + (way > 0 ? 0 : Math.PI), add = o => { const { side, ahead } = this.off(t, o, SEAT); if (Math.abs(side) < 1.2 && ahead > -1 && ahead < 2.8 && Math.abs(Math.sin(o.turn - t.heading)) < 0.4) out.push(o); };
    for (const l of trailers.list) {
      if (!l.done || l.onto || Math.hypot(l.x - t.pos.x, l.z - t.pos.z) > 6) continue; const { shelves, cradle } = l.model;
      if (l.kind in HEADERS && !free) add({ ...l.point(0, LIFTED.mid), y: l.pos.y, turn: l.heading, name: HEADERS[l.kind].name, kind: l.kind, take: () => trailers.remove(l) });
      else if (shelves && Math.cos(t.heading - l.heading) < -0.9) shelves.forEach((high, i) => {
        const s = l.stack[i]; if (!s !== free) return; const at = { ...l.point(0, 0), y: l.pos.y + high, turn: turned(l, s?.way ?? 1), kind: s?.kind, shelf: i + 1 }, set = v => { l.stack[i] = v; loadRack(l); trailers.settle(); };
        add(free ? { ...at, name: `on shelf ${i + 1} of the rack`, put: (kind, has, to) => set({ kind, has, way: Math.cos(to - l.heading) > 0 ? 1 : -1 }) } : { ...at, name: HEADERS[s.kind].name, take: () => { set(null); return s.has; } });
      });
      else if (cradle && !l.bears === free && Math.abs(l.speed) < 0.1) {
        const { bears } = l, at = { ...l.point(0, 0), y: l.pos.y + CRADLE.high, turn: l.heading + (bears?.way ?? 1) * quarter }, set = v => { l.bears = v; loadHead(l); trailers.settle(); };
        add(free ? { ...at, name: 'on the header trailer', put: (kind, has, to) => set({ kind, has, way: Math.sin(to - l.heading) > 0 ? 1 : -1 }) } : { ...at, name: HEADERS[bears.kind].name, kind: bears.kind, take: () => { set(null); return bears.has; } });
      }
    }
    if (!out.length) return { all: out }; const far = o => { const { side, ahead } = this.off(t, o, SEAT); return Math.hypot(side, ahead); }, best = out.reduce((a, b) => far(b) < far(a) - 0.01 ? b : a);
    const pile = out.filter(o => Math.hypot(o.x - best.x, o.z - best.z) < 0.35).sort((a, b) => a.y - b.y); if (!t.pick || Math.hypot(t.pick.x - best.x, t.pick.z - best.z) > 0.4) t.pick = { x: best.x, z: best.z, y: pile[0].y };
    return { all: out, pile, far: far(best), one: pile.reduce((a, b) => Math.abs(b.y - t.pick.y) < Math.abs(a.y - t.pick.y) ? b : a) };
  }
  /** The place on the ground for the header that is carried. */
  ground(t) {
    const { kind, way } = t.bears, turn = t.heading + (way > 0 ? 0 : Math.PI), p = t.point(0, SEAT), x = p.x - Math.sin(turn) * LIFTED.mid, z = p.z - Math.cos(turn) * LIFTED.mid;
    return { ...p, y: groundAt(x, z), turn: t.heading, name: '', problem: this.trailers.check(x, z, turn, this.loose(t), kind), put: (kind, has) => { this.trailers.lay(x, z, turn, kind); const l = this.trailers.list.at(-1); Object.assign(l.has, has); l.dress(); this.trailers.settle(); } };
  }
  /** Like seek, for headers: null when there is nothing to do with one here. */
  seekHead(t) {
    const free = !!t.bears, { one, pile, far } = this.heads(t, free); if (!one) { t.pick = null; if (!free) return null; const down = this.ground(t); return t.now = { down, head: true, ready: true, problem: down.problem, name: '' }; }
    if (!free) { const pallets = this.around(t).pile; if (pallets.length && far > this.far(t, pallets[0])) return null; }
    const { side, ahead } = this.off(t, one, SEAT), high = one.y - t.pos.y, at = { ...one, to: one.turn, turn: nearest(t.heading, one.turn, Math.PI) }; t.goal = high + (free ? 0.13 : 0);
    return t.now = { [free ? 'down' : 'up']: at, head: true, ready: Math.abs(side) < 0.6 && Math.abs(ahead) < 0.55, problem: null, name: one.name, nth: pile.indexOf(one) + 1, of: pile.length };
  }

  // ---------- setting down ----------
  /** The places here for what is carried, each { x, z, y, turn, name, problem, put }: a frame for the load, what it is on, and put(things in the world). */
  places(t) {
    const { load } = t, tip = t.point(0, seatOf(load)), out = [], loose = this.loose(t), [first] = load, second = secondOf(load), tall = Math.max(...load.map(o => o.y + highOf(o.kind)));
    const world = at => load.map(o => outOf(at, o)), land = list => this.items.land(list), high = (list, near, spot) => this.back(t, spot) ? null : this.items.towers(list, near, t.pos.y);
    // On a vehicle all pallets lie along the bed.
    for (const [kit, c, bed, top] of this.beds(t)) {
      const p = into(bed, { ...tip, kind: 'pallet', y: 0, turn: 0 }), way = nearest(t.heading, bed.turn - first.turn, Math.PI), level = c.load;
      // Whether the second one has a place there too: on the bed, and as high as the first.
      const both = (list, s) => { if (!second) return true; const o = list[load.indexOf(second)], near = around(o, level); return Math.abs(o.x) < Math.max(0, top.wide - 0.5) + 0.05 && Math.abs(o.z) < Math.max(0, top.long - 1) + 0.05 && Math.abs(kit.rest('pallet', o.x, o.z, near) - s.y) < 0.03 && (s.y < 0.01 || borne(o, near) >= 0.6); };
      const on = s => load.map(o => { const it = into(bed, outOf({ ...outOf(bed, { kind: 'pallet', x: s.x, z: s.z, y: s.y, turn: 0 }), turn: way }, o)); if (isPart(o.kind) || isLong(o.kind)) it.turn = Math.abs(Math.sin(it.turn)) < 0.02 ? 0 : it.turn; return it; });
      let best = null, least = Infinity; const from = s => Math.hypot(s.x - p.x, s.z - p.z);
      for (const s of kit.slots('pallet', c.load, top).sort((a, b) => from(a) - from(b))) {
        if (from(s) >= least) break;
        const list = on(s), problem = s.loose ? 'It would tip over here' : !both(list, s) ? ALONE : tooHigh(list, c.load) ? FULL_PILE : (this.back(t, outOf(bed, { kind: 'pallet', ...s })) ? null : towering(list, c.load, () => 'wheels')) ?? (clash(list, around(s, c.load)) ? 'Something is in the way there' : kit.used({ load: [...c.load, ...list] }, top) > top.room + 1e-6 ? `No room on the ${top.name}` : null), d = from(s) + (s.loose ? 2 : problem ? 0.6 : 0); if (d < least) { least = d; best = { s, list, problem }; }
      }
      if (best) { const at = outOf(bed, { kind: 'pallet', x: best.s.x, z: best.s.z, y: best.s.y, turn: 0 }); out.push({ x: at.x, z: at.z, y: at.y, turn: way, name: `on the ${top.name}`, problem: best.problem, rim: top.name === 'truck' || top.name.includes('trailer') ? 0.13 : 0.55, put: () => { for (const it of best.list) kit.put(c, it); } }); }
    }
    // The pads of single machines are like any ground: a pallet keeps its direction there and only goes on the grid. In a factory a spot takes one pile. Pallets alone go to the ones that are stored there, others stand on the floor.
    const docks = this.halls.docks(tip, 3.5); for (const d of docks) {
      if (d.tray || d.feed || this.far(t, d.at) > 1.5) continue; const bare = load.every(o => o.kind === 'pallet') && d.takes.includes('pallet'), stored = d.stock.reduce((n, r) => n + r[1], 0), turn = nearest(t.heading, d.at.turn - first.turn, Math.PI), { at } = d, floor = groundAt(at.x, at.z);
      const same = d.stock.length === 1 && d.stock[0][0] === 'pallet', y = stored ? d.at.y + stored * highOf('pallet') : bare ? d.at.y : floor, spot = { x: at.x, z: at.z, y, turn };
      const next = second && outOf(spot, second), other = next && docks.find(o => o !== d && !o.tray && o.hall === d.hall && Math.hypot(o.at.x - next.x, o.at.z - next.z) < 0.3), pile = second ? load.length / 2 : load.length;      // the spot beside it, for the second one
      const problem = stored && !(bare && same) ? 'This spot is taken' : stored + pile > 8 && bare ? 'There is no room left here' : second && (!other || other.stock.length !== d.stock.length || other.stock.reduce((n, r) => n + (r[0] === 'pallet' ? r[1] : 99), 0) !== stored) ? ALONE : clash(world(spot), around(spot, loose)) ? 'Something is in the way there' : null;
      out.push({ ...spot, name: `in the ${d.name.toLowerCase()}`, problem, bay: true, put: list => { if (bare) for (const o of list) this.halls.put(other && Math.hypot(o.x - other.at.x, o.z - other.at.z) < 0.5 ? other : d, o); else land(list); } });
    }
    // On another pile, turned the way it is.
    for (const p of loose) if (p.kind === 'pallet' && this.ahead(t, p) && !loose.some(o => o.kind === 'pallet' && o.y > p.y + 0.05 && Math.hypot(o.x - p.x, o.z - p.z) < 0.35)) {
      const by = around(p, loose), y = Math.max(...stackOn(p, by).map(o => o.y + highOf(o.kind))), turn = nearest(t.heading, p.turn - first.turn, Math.PI), spot = { x: p.x, z: p.z, y, turn }, foot = outOf(spot, first), next = second && outOf(spot, second);
      out.push({ ...spot, name: 'on the pile', problem: this.far(t, p) > 1.5 ? null : world(spot).map(o => this.items.refuse?.(o)).find(Boolean) ?? (borne(foot, by) < 0.6 ? 'It would tip over here' : next && borne(next, by) < 0.6 ? ALONE : tooHigh(world(spot), by) ? FULL_PILE : high(world(spot), by, spot) ?? (clash(world(spot), by) ? 'Something is in the way there' : null)), put: land });
    }
    for (const o of out) if (!o.problem) o.problem = o.y - t.pos.y > MOST ? 'Too high for the forklift' : !o.bay && o.y + tall > (this.items.ceiling?.(o.x, o.z, o.y) ?? 99) + 0.05 ? 'It would touch the ceiling' : null;
    return out.filter(o => this.ahead(t, o)).sort((a, b) => this.far(t, a) + (a.problem ? 0.6 : 0) - this.far(t, b) - (b.problem ? 0.6 : 0));
  }
  /** Whether what is carried was lifted from that very place: it may always go back there. */
  back(t, { x, z, y }) { const f = t.from; return !!f && Math.hypot(f.x - x, f.z - z) < 0.3 && Math.abs(f.y - y) < 0.06; }
  /** The place on the ground under the fork, on the grid. */
  floor(t) {
    const p = t.point(0, seatOf(t.load)), turn = nearest(t.heading, 0), long = turn + t.load[0].turn, loose = this.loose(t), second = secondOf(t.load), base = second && new Set(stackOn(second, t.load)); let first = null;
    // Whether something stands there: along the middle of a pallet, two metres long.
    const blocked = ({ x, z }, y) => [-0.8, -0.4, 0, 0.4, 0.8].some(d => { const px = x + Math.sin(long) * d, pz = z + Math.cos(long) * d; return Math.abs(Math.max(0, groundAt(px, pz, t.pos.y)) - y) > 0.06 || allNear(px, pz).some(o => !o.log && !o.pile && !o.goods && !(o.low > y + 1.5 || o.top < y + 0.05) && Math.hypot(o.x - px, o.z - pz) < o.r + 0.4); });
    // In the marked places of a warehouse it goes right into them, when it lies the way they do.
    const marked = t.pos.y < 0.5 ? [] : (this.items.marked?.(p) ?? []).filter(m => Math.abs(Math.sin(m.turn - long)) < 0.1), near = m => Math.hypot(m.x - p.x, m.z - p.z), spots = marked.filter(m => near(m) < 1.25 && (!second || (o => marked.some(q => Math.hypot(q.x - o.x, q.z - o.z) < 0.1))(outOf({ x: m.x, z: m.z, y: 0, turn }, second)))).sort((a, b) => near(a) - near(b) + (second ? b.pair - a.pair : 0));
    for (const { x, z } of [...spots, ...berths(p.x, p.z, long, 1)]) {      // the closest one that is free
      const y = Math.max(0, groundAt(x, z, t.pos.y)), at = { x, z, y, turn }, list = t.load.map(o => outOf(at, o)), near = around(at, loose), one = blocked(at, y) || clash(list.filter((_, i) => !base?.has(t.load[i])), near) || !!this.halls.aside(list, null, true).problem, two = second && (blocked(outOf(at, second), y) || clash(list, near));
      const place = { ...at, name: '', problem: one ? 'Something is in the way' : two ? ALONE : list.map(o => this.items.refuse?.(o)).find(Boolean) ?? (this.back(t, at) ? null : this.items.towers(list, near, t.pos.y)), put: l => { this.halls.aside(l, null); return this.items.land(l); } }; if (!place.problem) return place; first ??= place;
    }
    return first;
  }

  /** What the key does now: { up or down, ready, problem, name, nth, of }, or null. Also says how high the fork should be. */
  seek(t) {
    t.goal = t.load.length || t.bears ? CARRY : 0; t.now = null; if (t.task) return null; if (!t.load.length) { const head = this.seekHead(t); if (head) return head; }
    if (!t.load.length) {
      const { all, pile } = this.around(t); if (!pile.length) { t.aim = null; return null; }
      const one = this.chosen(t, pile), two = this.behind(t, one, all), high = one.y - t.pos.y, { across, side, mid, gap } = this.under(t, one); t.goal = Math.min(MOST, high);
      return t.now = { up: one, two, ready: Math.abs(side) < (across ? 0.8 : 0.55) && gap > -0.6 && mid < (across ? 1.45 : 1.75), problem: high > MOST ? 'Too high for the forklift' : null, nth: pile.indexOf(one) + 1, of: pile.length };
    }
    const all = this.places(t), [best] = all, close = best && (best.rim ? this.at(t, best) : this.far(t, best) < (best.bay ? 0.72 : 0.62)); if (best && !best.bay) t.goal = Math.min(MOST + 0.55, Math.max(CARRY, best.y - t.pos.y + (best.rim ?? 0.13)));
    const down = close ? best : best && !best.bay && best.rim ? null : this.floor(t); return t.now = down ? { down, ready: true, problem: down.problem, name: down.name } : { ready: false };
  }
  /** Lifts or sets down. */
  act(t) {
    if (!t.task) this.seek(t); const { now } = t; if (t.task || !now?.ready || now.problem) return false; t.stopping = false;
    t.task = now.head ? { head: true, up: now.up, down: now.down, k: 0 } : now.up ? { up: now.up, two: now.two } : { down: now.down, k: 0 }; return true;
  }
  /** The load was changed: what the player bumps into goes along. */
  changed(t) { this.trucks.heap(t); t.bulk(); }
  update(dt) {
    for (const t of this.trucks.list) {
      if (!t.model.fork || !t.done) continue; const { task, cargo } = t;
      if (t.driver && !task) { if ((t.wait = (t.wait ?? 0) - dt) <= 0) { t.wait = 0.08; this.seek(t); } } else if (!task) t.now = null; else t.wait = 0;      // it looks around twelve times a second
      if (task?.up) {
        t.goal = task.up.y - t.pos.y;
        if (Math.abs(t.lift - t.goal) < 0.01 && task.head) {
          const { up } = task, { side, ahead } = this.off(t, up, SEAT), way = Math.cos(up.to - t.heading) < 0 ? -1 : 1, has = up.take(); t.bears = { kind: up.kind, has: { ...has }, way }; t.slip = { x: side, z: ahead, turn: round(up.turn - t.heading), k: 1 }; t.task = t.pick = t.now = null; t.wear();
        } else if (Math.abs(t.lift - t.goal) < 0.01) {      // the fork is under it: it comes along from here
          const { two } = task, all = [...task.up.all, ...(two?.all ?? [])], frame = { x: task.up.x, z: task.up.z, y: task.up.y, turn: nearest(t.heading, task.up.turn) }; task.up.take(task.up.all); two?.take(two.all); t.from = { x: frame.x, z: frame.z, y: frame.y };
          t.load = all.map(o => { const { id, ...it } = into(frame, o); return it; }); for (const o of t.load) if (isPart(o.kind) || isLong(o.kind)) { o.turn = round(o.turn); if (Math.abs(Math.abs(o.turn) - Math.PI) < 0.02) o.turn = 0; }
          const { side, ahead } = this.off(t, frame); t.slip = { x: side, z: ahead, turn: round(frame.turn - t.heading), k: 1 }; t.task = null; t.aim = null; this.changed(t);
        }
      } else if (task?.down) {
        const { down } = task; task.k = Math.min(1, task.k + dt / 0.5); const high = down.y - t.pos.y; t.goal = task.k < 1 ? Math.max(t.lift, high + 0.06) : high;
        if (task.k === 1 && Math.abs(t.lift - high) < 0.01 && task.head) {
          const { kind, has, way } = t.bears; t.bears = t.task = t.slip = t.pick = t.now = null; t.wear(); down.put(kind, has, down.turn + (way > 0 ? 0 : Math.PI));
        } else if (task.k === 1 && Math.abs(t.lift - high) < 0.01) {
          const list = t.load.map(o => outOf(down, o)); t.load = []; t.task = null; t.slip = null; this.changed(t); down.put(list); t.aim = { x: down.x, z: down.z, y: down.y };
        }
      }
      if (t.driver || t.task) { const was = t.lift, step = RAISE * dt * (1 + Math.max(0, Math.abs((t.goal ?? 0) - t.lift) - 1) * 0.5); t.lift += Math.max(-step, Math.min(step, (t.goal ?? 0) - t.lift)); if (t.lift !== was && (t.load.length || t.bears)) t.bulk(); }
      t.fork.position.y = t.lift; { const out = Math.max(0, t.lift - 1.05); t.slides.forEach((s, i) => { s.position.y = out * (i + 1) / STAGES; s.visible = out > 0 || !i; }); }
      if (t.task?.down) { const { side, ahead } = this.off(t, t.task.down), k = smooth(t.task.k); cargo.position.set(side * k, 0, this.seat(t) + ahead * k); cargo.rotation.y = round(t.task.down.turn - t.heading) * k; }
      else if (t.slip) { t.slip.k = Math.max(0, t.slip.k - dt / 0.4); const { x, z, turn } = t.slip, k = smooth(t.slip.k); cargo.position.set(x * k, 0, this.seat(t) + z * k); cargo.rotation.y = turn * k; if (!k) t.slip = null; }
      else { cargo.position.set(0, 0, this.seat(t)); cargo.rotation.y = 0; }
    }
    this.show(this.trucks.list.find(t => t.driver && t.model.fork));
  }
  /** A see-through block shows what would be lifted, or where the load would stand. */
  show(t) {
    const now = t?.now, on = !!now?.ready && Math.abs(t.speed) < 2; this.box.visible = on; if (!on) return;
    if (now.head) { const at = now.up ?? now.down; this.box.position.set(at.x, at.y + LIFTED.high / 2 + 0.02, at.z); this.box.rotation.y = at.turn; this.box.scale.set(4.05, LIFTED.high + 0.05, 1.36); this.box.material = now.problem ? BLOCKED : GHOST; return; }
    const list = now.up ? [...now.up.all, ...(now.two?.all ?? [])].map(o => into({ ...now.up }, o)) : t.load, at = now.up ?? now.down; let x0 = 0, x1 = 0, z0 = 0, z1 = 0, top = 0;
    for (const o of list) { top = Math.max(top, o.y + highOf(o.kind)); if (o.kind !== 'pallet' && !isLong(o.kind)) continue; const [w, l] = footOf(o.kind), sin = Math.abs(Math.sin(o.turn)), cos = Math.abs(Math.cos(o.turn)), a = w * cos + l * sin, b = w * sin + l * cos; x0 = Math.min(x0, o.x - a); x1 = Math.max(x1, o.x + a); z0 = Math.min(z0, o.z - b); z1 = Math.max(z1, o.z + b); }
    const mid = outOf(at, { kind: 'pallet', x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: top / 2, turn: 0 }); this.box.position.set(mid.x, mid.y + 0.01, mid.z); this.box.rotation.y = mid.turn; this.box.scale.set(x1 - x0 + 0.05, top + 0.03, z1 - z0 + 0.05); this.box.material = now.problem ? BLOCKED : GHOST;
  }
}
