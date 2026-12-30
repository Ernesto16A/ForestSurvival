// The log claw of a tractor at work. It takes up to nine logs, three beside each other and three high, from the ground, from a pallet or from
// a vehicle, and puts them down on a pallet, a vehicle, the input of a saw or the ground. The driver only has to stop near enough: the arms find the height
// and the length by themselves, and the claw turns to the way the logs lie. Its shapes are in tractor.js.
import * as THREE from 'three';
import { allNear, groundAt } from './world.js';
import { highOf, outOf, pitchOf, stacked } from './items.js';
import { BLOCKED, GHOST } from './fires.js';
import { bundle, HANG, HOLD } from './tractor.js';

const SIDE = 0.8, FAR = 4, NEAR = 2.4, ALONG = 2.95, OVER = 0.14, MOST = 3.1, THICK = highOf('log') + 0.01, quarter = Math.PI / 2;      // where the claw reaches, from the tractor: SIDE: how far beside the middle, NEAR and FAR: ahead, ALONG: the same for logs that point at the tractor. OVER: how far above everything it passes. MOST: how high it puts logs
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), toward = (a, b, step) => a + Math.max(-step, Math.min(step, b - a));
/** The same line as b, turned the way that is closest to a. */
const line = (a, b) => a + wrap((b - a) * 2) / 2;
const same = (a, b) => Math.abs(wrap((a - b) * 2)) / 2;

export class Claws {
  /** kits: the lists of vehicles with a bed. */
  constructor(scene, items, trucks, kits, halls) { Object.assign(this, { items, trucks, kits, halls }); this.box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), GHOST); this.box.visible = false; scene.add(this.box); }
  off(t, p) { const dx = p.x - t.pos.x, dz = p.z - t.pos.z; return { side: dx * t.cos - dz * t.sin, ahead: dx * t.sin + dz * t.cos }; }
  /** Whether the claw reaches a place where logs point that way. */
  reaches(t, p) { const { side, ahead } = this.off(t, p); return Math.abs(side) <= SIDE && ahead <= FAR && ahead >= (same(p.turn, t.heading) < quarter / 2 ? ALONG : NEAR); }
  far(t, p) { const { side, ahead } = this.off(t, p); return Math.hypot(side, ahead - HANG.z); }
  /** All vehicles near that have a bed for logs, as [kit, vehicle, the frame of the bed, the top]. */
  beds(t) {
    const p = t.point(0, HANG.z), out = [];
    for (const kit of this.kits) for (const c of kit.list) { const top = kit.topOf(c); if (c === t || !top || top.closed || top.bulk || top.one || !kit.done(c) || Math.hypot(c.x - p.x, c.z - p.z) > top.long + Math.abs(top.mid) + 3) continue; out.push([kit, c, { ...kit.place(c, 0, top.mid), y: c.group.position.y + top.high, turn: kit.along(c) }, top]); }
    return out;
  }
  loose(t, far = 5) { const p = t.point(0, HANG.z); return this.items.loose.filter(o => Math.hypot(o.x - p.x, o.z - p.z) < far && Math.abs(o.y - t.pos.y) < 4 && o !== this.items.falling?.it); }

  // ---------- taking logs ----------
  /** The logs it would take here: { x, z, y, turn, logs: n, over, take }, or null. */
  grab(t, beds, loose) {
    const room = HOLD - t.tool.n, logs = loose.filter(o => o.kind === 'log').map(o => ({ o, x: o.x, z: o.z, y: o.y, turn: -o.turn })); let best = null, most = -Infinity;
    for (const [kit, c, bed, top] of beds) for (const o of c.load) if (o.kind === 'log') { const w = outOf(bed, o); logs.push({ o, kit, c, top, x: w.x, z: w.z, y: w.y, turn: -w.turn, floor: bed.y }); }
    const close = logs.filter(l => { const { side, ahead } = this.off(t, l); return Math.abs(side) < SIDE + 1.1 && ahead > NEAR - 1.1 && ahead < FAR + 1.1; });
    for (const l of close) {
      if (!this.reaches(t, l)) continue; const sin = Math.sin(l.turn), cos = Math.cos(l.turn), all = [];
      for (const k of close) { if (k.c !== l.c || same(k.turn, l.turn) > 0.5) continue; const dx = k.x - l.x, dz = k.z - l.z, side = Math.abs(dx * cos - dz * sin); if (side < pitchOf('log') * 1.5 && Math.abs(dx * sin + dz * cos) < (l.c ? 0.4 : 0.8)) all.push(k); }
      const n = Math.min(room, all.length), score = n - this.far(t, l) * 1.2; if (score > most + 1e-6) { most = score; best = { l, all }; }
    }
    if (!best) return null; const { l } = best, list = best.all.sort((a, b) => b.y - a.y || Math.hypot(a.x - l.x, a.z - l.z) - Math.hypot(b.x - l.x, b.z - l.z)).slice(0, room), mid = k => list.reduce((n, o) => n + o[k], 0) / list.length, { kit, c, top } = l;
    return { x: mid('x'), z: mid('z'), y: Math.min(...list.map(o => o.y)), turn: line(t.heading + t.claw.turn, l.turn), n: list.length, high: Math.max(...list.map(o => o.y)) + THICK, over: Math.max(...list.map(o => o.y)) + THICK, posts: c ? l.floor + (top.posts ?? 0) : 0, ground: !c && !loose.some(p => p.kind === 'pallet' && l.y > p.y + 0.1 && Math.hypot(p.x - l.x, p.z - l.z) < 0.7), from: c ? `the ${kit.nameOf(c)}` : null,
      take: () => {
        const there = list.map(k => k.o).filter(o => (c ? c.load : this.items.loose).includes(o)); if (!there.length || c && !kit.list.includes(c)) return 0;
        if (c) { c.load = c.load.filter(o => !there.includes(o)); kit.sink(c.load); kit.heap(c); } else this.items.lift(there); return there.length;
      } };
  }

  // ---------- putting logs down ----------
  /** Lays n logs one by one: next(those that lie there by now) gives the place of the next one, or null when there is none. */
  fill(n, next) { const list = []; while (list.length < n) { const it = next(list); if (!it) break; list.push(it); } return list; }
  /** The places with something under them, the closest one first: { x, z, y, turn, name, n: how many go there, problem, put }. */
  places(t, beds, loose) {
    const { n } = t.tool, out = [], now = t.heading + t.claw.turn;
    for (const [kit, c, bed, top] of beds) {
      const across = top.logs ?? 1, lanes = across >= 6 ? [-0.5, 0.5] : [0];
      for (const z of top.ends ?? [0]) for (const x of lanes) {
        const at = { ...outOf(bed, { kind: 'pallet', x, z, y: 0, turn: 0 }), turn: line(now, bed.turn) }; if (!this.reaches(t, at)) continue;
        const put = () => this.fill(t.tool.n, list => {
          const all = [...c.load, ...list]; if (kit.fits(c, 'log') === false || kit.used({ load: all }, top) + kit.size('log', top) > top.room + 1e-6) return null;
          const rows = kit.rows('log', all, top, { x, z }).filter(o => !o.problem && Math.abs(o.z - z) < 0.6 && Math.abs(o.x - x) < 0.6); return rows.length ? (({ problem, ...o }) => o)(rows.reduce((a, b) => b.y < a.y - 0.01 || b.y < a.y + 0.01 && Math.abs(b.x - x) < Math.abs(a.x - x) - 1e-6 ? b : a)) : null;
        });
        const list = put(), y = list.length ? bed.y + Math.min(...list.map(o => o.y)) : bed.y + 0.5; out.push({ ...at, y, n: list.length, name: `on the ${kit.nameOf(c)}`, problem: list.length ? null : kit.refusal(c, 'log').startsWith('No room') ? `The ${kit.nameOf(c)} is full here` : kit.refusal(c, 'log'), posts: bed.y + (top.posts ?? 0), over: bed.y + Math.max(0, ...c.load.filter(o => Math.abs(o.z - z) < 2).map(o => o.y + highOf(o.kind))),
          put: () => { if (!kit.list.includes(c)) return 0; const list = put(); for (const it of list) kit.put(c, it); return list.length; } });
      }
    }
    for (const p of loose) if (p.kind === 'pallet') {
      const at = { x: p.x, z: p.z, y: p.y, turn: line(now, p.turn) }; if (!this.reaches(t, at)) continue; const near = loose.filter(o => Math.hypot(o.x - p.x, o.z - p.z) < 3.4); if (near.some(o => o.kind === 'pallet' && o.y > p.y + 0.05 && Math.hypot(o.x - p.x, o.z - p.z) < 0.35)) continue;
      let why = null; const put = others => this.fill(t.tool.n, list => { const { it, problem } = stacked('log', p, [...others, ...list], p); why = problem; return problem ? null : it; }), list = put(near), on = near.filter(o => o !== p && Math.hypot(o.x - p.x, o.z - p.z) < 1 && o.y > p.y);
      out.push({ ...at, y: list.length ? Math.min(...list.map(o => o.y)) : p.y + 0.2, n: list.length, name: 'on the pallet', problem: list.length ? null : why, over: Math.max(p.y, ...on.map(o => o.y + highOf(o.kind))), put: () => { if (!this.items.loose.includes(p)) return 0; const list = put(this.loose(t, 9).filter(o => Math.hypot(o.x - p.x, o.z - p.z) < 3.4)); this.items.land(list); return list.length; } });
    }
    for (const h of this.halls.list) {
      if (!h.plan.unit || !this.halls.done(h) || !h.plan.machines[0].outs || Math.hypot(h.x - t.pos.x, h.z - t.pos.z) > 9) continue; const logs = h.plan.tables(0).filter(i => this.halls.about(h, i).feed && this.halls.about(h, i).takes.includes('log')); for (const rows of [logs.filter(i => this.halls.about(h, i).z > -1), logs.filter(i => this.halls.about(h, i).z < -1)]) { if (!rows.length) continue;
      const all = rows.map(i => this.halls.row(h, i)), mid = k => all.reduce((s, r) => s + r[k], 0) / all.length, at = { x: mid('x'), z: mid('z'), y: all[0].y, turn: line(now, -all[0].turn) }; if (!this.reaches(t, at)) continue;
      const room = () => rows.reduce((s, i) => s + (this.halls.refuses(h, i, 'log', () => '') ? 0 : this.halls.most(h, i, 'log') - this.halls.count(h, i, 'log')), 0), k = Math.min(n, room());
      out.push({ ...at, n: k, name: `on the input of the ${h.plan.machines[0].name}`, problem: k ? null : 'There is no room left on the input', over: at.y + 1.3, put: () => { if (!this.halls.list.includes(h)) return 0; const k = Math.min(t.tool.n, room()); for (let i = 0; i < k; i++) this.halls.put({ hall: h, store: this.halls.into(h, rows[0], 'log') }, { kind: 'log' }); return k; } }); }
    }
    for (const o of out) if (!o.problem && o.y - t.pos.y > MOST) o.problem = 'Too high for the claw';
    return out.sort((a, b) => this.far(t, a) + (a.problem ? 0.5 : 0) - this.far(t, b) - (b.problem ? 0.5 : 0));
  }
  /** The place on the ground in front of it, in line with logs that lie there already. */
  floor(t, loose) {
    let first = null; const logs = loose.filter(o => o.kind === 'log' && o.y < t.pos.y + 1.5 && !loose.some(p => p.kind === 'pallet' && o.y > p.y + 0.1 && Math.hypot(p.x - o.x, p.z - o.z) < 0.7));
    for (const z of [HANG.z, 3.2, 3.55, 3.9]) {
      const p = t.point(0, z), at = { ...p, turn: t.heading + quarter }, by = logs.filter(o => Math.hypot(o.x - p.x, o.z - p.z) < 1.25 && same(-o.turn, at.turn) < 0.5).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      if (by) { at.turn = line(at.turn, -by.turn); const sin = Math.sin(at.turn), cos = Math.cos(at.turn), d = (p.x - by.x) * cos - (p.z - by.z) * sin, k = Math.round(d / pitchOf('log')) * pitchOf('log'); at.x = by.x + cos * k; at.z = by.z - sin * k; if (!this.reaches(t, at)) continue; }
      at.y = Math.max(0, groundAt(at.x, at.z, t.pos.y)); const sin = Math.sin(at.turn), cos = Math.cos(at.turn), others = () => this.items.long.filter(o => Math.hypot(o.x - at.x, o.z - at.z) < 4);
      const put = near => this.fill(t.tool.n, list => [0, -1, 1].map(i => { const x = at.x + cos * i * pitchOf('log'), z = at.z - sin * i * pitchOf('log'); return { kind: 'log', x, z, turn: -at.turn, y: Math.max(0, this.items.rest('log', x, z, -at.turn, [...near, ...list], t.pos.y)) }; }).reduce((a, b) => b.y < a.y - 0.01 ? b : a)), list = put(others());
      const blocked = [-0.9, -0.45, 0, 0.45, 0.9].some(d => [-0.33, 0, 0.33].some(e => { const x = at.x + sin * d + cos * e, z = at.z + cos * d - sin * e; return Math.abs(Math.max(0, groundAt(x, z, t.pos.y)) - at.y) > 0.06 || allNear(x, z).some(o => !o.log && !(o.low > at.y + 1.5 || o.top < at.y + 0.05) && Math.hypot(o.x - x, o.z - z) < o.r + 0.14); })) || loose.some(o => o.kind === 'pallet' && Math.hypot(o.x - at.x, o.z - at.z) < 1.2);
      const place = { ...at, y: Math.min(...list.map(o => o.y)), n: list.length, name: by ? 'on the pile' : 'on the ground', over: Math.max(...list.map(o => o.y)), problem: blocked ? 'Something is in the way' : list.some(o => o.y > at.y + 1.75) ? 'This pile is high enough' : list.map(o => this.items.refuse?.(o)).find(Boolean) ?? null, put: () => { const list = put(others()); this.items.land(list); return list.length; } };
      if (!place.problem) return place; first ??= place;
    }
    return first;
  }
  /** How high the claw has to be so that it passes over what is in front of the tractor. */
  clear(t, beds, loose) {
    let high = HANG.y; const p = t.point(0, HANG.z);
    for (const [kit, c, bed, top] of beds) { const dx = p.x - bed.x, dz = p.z - bed.z, sin = Math.sin(bed.turn), cos = Math.cos(bed.turn); if (Math.hypot(Math.max(0, Math.abs(dx * cos - dz * sin) - top.wide), Math.max(0, Math.abs(dx * sin + dz * cos) - top.long)) < 1.7) high = Math.max(high, bed.y - t.pos.y + Math.max(top.posts ?? 0, ...c.load.map(o => o.y + highOf(o.kind))) + OVER); }
    for (const o of loose) if ((o.kind === 'log' || o.kind === 'pallet') && Math.hypot(o.x - p.x, o.z - p.z) < 2 && this.off(t, o).ahead > 1.6) high = Math.max(high, o.y - t.pos.y + highOf(o.kind) + OVER);
    return high;
  }

  /** What the key does now: { up or down: a place, problem }, { near: words }, or null. */
  seek(t) {
    t.now = null; if (t.task || t.onto) return null; const beds = this.beds(t), loose = this.loose(t); t.above = this.clear(t, beds, loose); const { n } = t.tool;
    if (n) {
      const [on] = this.places(t, beds, loose); if (on) return t.now = { down: on, problem: on.problem };
      if (n < HOLD) { const more = this.grab(t, [], loose); if (more?.ground) return t.now = { up: more, problem: null }; }
      const spot = t.point(0, HANG.z), by = beds.find(([, , bed, top]) => { const dx = spot.x - bed.x, dz = spot.z - bed.z, sin = Math.sin(bed.turn), cos = Math.cos(bed.turn); return Math.abs(dx * cos - dz * sin) < top.wide + 1.5 && Math.abs(dx * sin + dz * cos) < top.long + 1.5; }); if (by) return t.now = { near: by[0].nameOf(by[1]) };
      const down = this.floor(t, loose); return t.now = down ? { down, problem: down.problem } : null;
    }
    const up = this.grab(t, beds, loose); return t.now = up ? { up, problem: up.y - t.pos.y > MOST ? 'Too high for the claw' : null } : null;
  }
  /** Starts taking or putting down. */
  act(t) {
    if (!t.task) this.seek(t); const { now } = t; if (t.task || !now || now.near || now.problem) return false; t.stopping = false; const at = now.up ?? now.down;
    const top = (this.items.ceiling?.(at.x, at.z, at.y) ?? 99) < at.y + 2.4; if (top) { now.problem = 'There is no room for the claw above it'; return false; }
    t.task = { claw: true, ...(now.up ? { up: now.up } : { down: now.down }), step: 0, high: Math.max(t.above, (Math.max(at.over, at.posts ?? 0) - t.pos.y) + OVER, t.claw.y) }; return true;
  }
  update(dt) {
    let shown = null;
    for (const t of this.trucks.list) {
      if (!t.tool?.claw || !t.done) continue; const { claw, task } = t, was = `${claw.y},${claw.z},${claw.side},${claw.turn},${claw.open}`; let goal;
      if (t.driver && !task) { if ((t.wait = (t.wait ?? 0) - dt) <= 0) { t.wait = 0.08; this.seek(t); } shown = t; } else if (!task) t.now = null; else t.wait = 0;
      if (task) {
        const at = task.up ?? task.down, { side, ahead } = this.off(t, at), turn = line(claw.turn, at.turn - t.heading), low = at.y - t.pos.y, wide = task.up ? 1 : 0;
        goal = [{ y: task.high }, { y: task.high, side, z: ahead, turn, open: wide }, { y: low, side, z: ahead, turn, open: wide }, { y: low, side, z: ahead, turn, open: task.up ? 0 : 1 }, { y: task.high, side, z: ahead, turn, open: task.up ? 0 : 1 }][task.step];
      } else goal = t.driver ? { ...HANG, y: Math.max(HANG.y, t.above ?? 0) } : { ...HANG, y: claw.y, turn: line(claw.turn, HANG.turn) };
      if (!task) goal.turn = line(claw.turn, HANG.turn);
      for (const [k, rate] of [['y', 1.9], ['z', 1.7], ['side', 1.4], ['turn', 2.6], ['open', 3.5]]) if (k in goal) claw[k] = toward(claw[k], goal[k], rate * dt);
      if (task && Object.keys(goal).every(k => Math.abs(claw[k] - goal[k]) < 1e-4)) {
        task.step++;
        // The fingers are closed, or open: from here the logs are in the claw, or where they belong.
        if (task.step === 3 && task.down) { t.tool.n -= task.down.put(); if (!t.tool.n) t.tool.kind = null; t.gear.fill('log', t.tool.n); } else if (task.step === 4 && task.up) { t.tool.n += task.up.take(); t.tool.kind = t.tool.n ? 'log' : null; t.gear.fill('log', t.tool.n); }
        if (task.step === 5) { t.task = null; t.wait = 0; t.bulk(); this.trucks.settle(); }
      }
      if (was !== `${claw.y},${claw.z},${claw.side},${claw.turn},${claw.open}`) { t.gear.pose(claw); t.bulk(); }
    }
    this.show(shown);
  }
  /** A see-through block shows which logs it would take, or where they would go. */
  show(t) {
    const now = t?.now, at = now?.up ?? now?.down, on = !!at && Math.abs(t.speed) < 2; this.box.visible = on; if (!on) return; const high = now.up ? now.up.high - at.y : Math.ceil(Math.max(1, at.n) / 3) * THICK;
    this.box.position.set(at.x, at.y + high / 2 + 0.01, at.z); this.box.rotation.y = at.turn; this.box.scale.set(1.04, high + 0.04, 2.04); this.box.material = now.problem ? BLOCKED : GHOST;
  }
}
