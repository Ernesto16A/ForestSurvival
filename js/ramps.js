// Semi-trailers with a ramp, which carry other vehicles. A vehicle that is driven up, or pushed up by its truck, keeps to the floor
// of the trailer (v.onto), stands wherever it is left there and goes along when the trailer is pulled away.
import * as THREE from 'three';
import { groundAt, obstaclesNear } from './world.js';

const SLOW = 2.5, OFF = 0.65, ASKEW = 0.42;      // SLOW: top speed up there. OFF, ASKEW: how far beside the middle and how crooked a vehicle can start up the ramp
/** All trucks and all trailers there are, filled in by trailers.js. */
export const fleet = { trucks: () => [], trailers: () => [] };
const everyone = () => [...fleet.trucks(), ...fleet.trailers()], wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, m) => Math.min(m, Math.max(-m, v));
/** The first of the row it hangs in, a truck or not, or itself. */
const head = v => { while (v.front) v = v.front; return v.truck ?? v; };

/** The ramp at the back, in two halves that fold against each other when it is up. at: the gate in the model. bench: the tools of the builder, see truck.js. first: the number of its first panel. */
export function rampOf({ piece, box, body }, C, { z, y, long, wide }, first) {
  const half = Math.hypot(long, y) / 2, gate = new THREE.Group(), leaf = new THREE.Group(); gate.position.set(0, y, z); body.add(gate); gate.add(leaf); gate.leaf = leaf; gate.half = half;
  for (const [i, to] of [[0, gate], [1, leaf]]) {
    piece('panel', first + i); box(C.dark, wide - 0.24, half - 0.04, 0.03, 0, half / 2, -0.045, to); for (const s of [-1, 1]) box(C.red, 0.1, half - 0.01, 0.07, s * (wide / 2 - 0.05), half / 2, -0.035, to);
    for (let k = 0; k < 6; k++) box(C.metal, wide - 0.22, 0.05, 0.03, 0, half * (k + 0.5) / 6, -0.018, to);
  }
  return gate;
}
/** Puts the ramp where it is on its way. c.ajar: 0 when it is up, 1 when it is down. */
export function foldRamp(c) {
  const { gate } = c, { y, long } = c.model.gate, over = (1 - c.ajar) * Math.PI; gate.rotation.x = -c.ajar * (Math.PI / 2 + Math.atan2(y, long)); gate.leaf.rotation.x = -over; gate.leaf.position.set(0, gate.half, -0.145 * over / Math.PI);
}
/** What the player bumps into beside a ramp that is down: slices, each as high as the ramp is there. */
export const slices = ({ z, y, long, wide }) => Array.from({ length: 14 }, (_, i) => ({ z: z - (i + 0.5) * long / 14, hl: long / 28, hw: wide / 2, top: y * (1 - (i + 0.5) / 14) }));

/** Where a place is on it. */
export const own = (c, { x, z }) => { const dx = x - c.pos.x, dz = z - c.pos.z; return { side: dx * c.cos - dz * c.sin, along: dx * c.sin + dz * c.cos }; };
/** How high its floor or its ramp is at a place. Only the way along it counts, so that no wheel drops off the side. */
export function floorOf(c, x, z) {
  const { along } = own(c, { x, z }), { z: end, y, long } = c.model.gate; if (along >= end) return c.heightAt(along) + y;
  const low = groundAt(x, z, Math.max(0, c.pos.y)), t = Math.min(1, (end - along) / long); return low + (c.heightAt(end) + y - low) * (1 - t);
}
/** How high the ramp is under someone on foot, who also ends up on top of one that comes down on them, or -Infinity when they are not on it. */
export function rampUnder(c, pos) {
  const g = c.model?.gate; if (!g?.ramp || !c.open || c.ajar < 0.9) return -Infinity; const { side, along } = own(c, pos); if (Math.abs(side) > g.wide / 2 || along > g.z || along < g.z - g.long) return -Infinity;
  const y = floorOf(c, pos.x, pos.z); return y < pos.y + 1.2 ? y : -Infinity;
}
/** The two ends of a vehicle, the drawbar and a ramp that is up included, as places along the trailer: [the lower one, the higher one]. */
const ends = v => { const { mid, hl, bar = 0, gate } = v.model; return [mid - hl - (gate?.ramp ? 0.2 : 0), Math.max(mid + hl, bar, v.tool ? 3.5 : 0)]; };
const span = (c, v) => ends(v).map(z => own(c, v.point(0, z)).along).sort((a, b) => a - b);
const lengthOf = v => { const [a, b] = ends(v); return b - a; };
/** The floor, from the ramp to the board at the front. */
const floor = c => { const { mid, hl } = c.model; return [c.model.gate.z, mid + hl - 0.06]; };
/** Whether a vehicle is on the floor with all of its length. */
export const holds = (c, v) => span(c, v)[0] >= floor(c)[0] - 0.1;
/** What stands on it, or on its ramp. */
export const ridersOf = c => c.model?.gate?.ramp ? everyone().filter(v => v.onto === c) : [];
/** Whether it is on the way with a truck that is being driven, on a trailer. */
export const carried = v => { for (let c = v.onto; c; c = c.onto) if (c.truck?.driver) return true; return false; };
/** Whether it is a dolly that stands below the floor of a trailer, hitched or not. */
const under = (c, o) => { if (o.kind !== 'dolly') return false; const { side, along } = own(c, o.pos), [from, to] = floor(c); return Math.abs(side) < 1.6 && along > from && along < to + 1; };
/** Whether two vehicles can't touch, because one of them is up on a trailer and the other one isn't. */
export const apart = (v, o) => !!(o.onto && o.onto !== v.onto && holds(o.onto, o)) || !!v.onto && (o === v.onto || head(o) === head(v.onto) || under(v.onto, o));

/** Called after a vehicle has moved: whether it starts up a ramp, or has left one. */
export function board(v) {
  v.denied = null; if (v.onto) { const c = v.onto; if (span(c, v)[1] < c.model.gate.z - c.model.gate.long - 0.7) v.onto = null; return; }
  for (const c of new Set(obstaclesNear(v.pos.x, v.pos.z).map(o => o.truck))) {
    const g = c?.model.gate; if (!g?.ramp || c === v || !c.open || c.ajar < 1 || head(c) === head(v)) continue;
    const foot = g.z - g.long, [, high] = span(c, v), nose = ends(v).map(z => own(c, v.point(0, z))).sort((a, b) => b.along - a.along)[0], a = Math.abs(wrap(v.heading - c.heading));
    if (high < foot - 0.45 || high > foot + 1.4 || Math.abs(nose.side) > OFF || Math.min(a, Math.PI - a) > ASKEW) continue;
    if (v.tool?.header || lengthOf(v) > floor(c)[1] - floor(c)[0]) { v.denied = c; continue; } v.onto = c; return;
  }
}
/** The edges of the ramp and the floor lead the wheels: whatever is too far to one side moves over a little for every metre it rolls. */
export function guide(v, rolled) {
  const c = v.onto; if (!c) return; const { rear, base, bar, hw } = v.model, most = Math.max(0.04, Math.min(0.25, c.model.gate.wide / 2 - hw)), step = Math.abs(rolled) * 0.45, foot = c.model.gate.z - c.model.gate.long;
  const off = z => { const o = own(c, v.point(0, z)), over = Math.abs(o.side) - most; return o.along < foot - 0.3 || over <= 0 ? 0 : -Math.sign(o.side) * Math.min(over, step); }, lean = () => { const k = Math.cos(v.heading - c.heading); return Math.sign(k) * Math.max(0.5, Math.abs(k)); };
  if (base === undefined) { const by = off(0); if (by) { const p = v.tongue; v.heading -= by / (bar * lean()); v.alignTo(p); } return; }
  const by = off(rear); v.pos.x += by * c.cos; v.pos.z -= by * c.sin;
  const turn = off(rear + base) / (base * lean()); if (turn) { const p = v.point(0, rear); v.heading += turn; v.pos.x = p.x - v.sin * rear; v.pos.z = p.z - v.cos * rear; }
}
/** Nothing goes through the board at the front: the whole row goes back that far and stands. */
export function stopAtBoard(truck, train) {
  for (const v of [truck, ...train]) {
    const c = v.onto, over = c ? span(c, v)[1] - floor(c)[1] : 0; if (over <= 0) continue;
    for (const t of [truck, ...train]) { t.pos.x -= c.sin * over; t.pos.z -= c.cos * over; } truck.speed = 0;
  }
}
/** The speed for a row of which something is on a ramp. */
export const slowed = (row, v) => row.some(t => t.onto) ? clamp(v, SLOW) : v;
const the = v => `the ${v.model.name}`;
/** Before a row moves: gives why it can't, because of what is on its trailers, or null. */
export function stuck(haul) {
  for (const c of haul) for (const v of ridersOf(c)) {
    const other = v.trailer ?? (v.front ? v : null); if (other) return `Unhitch ${the(other)} on ${the(c)} first`;
    if (!holds(c, v)) return `The ${v.model.name} is not all the way on ${the(c)}`;
  }
  return null;
}
/** Remembers how everything stands on a trailer, and puts it there again after the trailer has moved. */
export const grab = c => ridersOf(c).map(v => ({ v, ...own(c, v.pos), turn: v.heading - c.heading, held: grab(v) }));
export function put(c, held) { for (const { v, side, along, turn, held: more } of held) { const p = c.point(side, along); v.pos.x = p.x; v.pos.z = p.z; v.heading = c.heading + turn; v.place(0); put(v, more); } }
/** After loading: everything stands on what it stood on. */
export function seatAll() { for (const c of fleet.trailers()) if (!c.onto) put(c, grab(c)); }
