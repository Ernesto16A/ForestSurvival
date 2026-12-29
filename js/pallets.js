// Logs and planks were 1.4 metres long once, pallets 0.8 by 1.4 and crates 0.78 by 0.45. Now everything is as big as the grid, see items.js.
// A game from before that is put in order once: whatever lies around or on something finds a place in its new size, and what no longer fits
// on a vehicle or a pallet lies on the ground beside it.
import { allNear, groundAt } from './world.js';
import { baseOf, berths, borne, clash, bearing, footOf, isLong, isPart, isSnap, into, layersOf, outOf, quarters, stacked, stackOn, tooHigh } from './items.js';
import { OUTS } from './halls.js';

const isPallet = o => o.kind === 'pallet', isCrate = o => baseOf(o.kind) === 'crate', LONGEST = 2.4;
/** Whether something lay on a pallet of the old size. */
const lay = (p, o) => { const q = into(p, o); return o !== p && q.y > 0.1 && Math.abs(q.x) < 0.42 && Math.abs(q.z) < 0.72; };
const lies = (p, o) => { const q = into(p, o); return q.y > 0.1 && q.y < 1.6 && Math.abs(q.x) < 0.5 && Math.abs(q.z) < 0.5; };
/** What lay on each pallet, not counting what was on another one higher up: a list of [pallet, things], from the ground up. Those things are taken out of the list. */
function loads(list) {
  const pallets = list.filter(isPallet).sort((a, b) => a.y - b.y), out = pallets.map(p => [p, []]);
  for (const o of list) if (isLong(o.kind) || isPart(o.kind) && !isPallet(o)) out.filter(([p]) => lay(p, o)).at(-1)?.[1].push(o);
  for (const [, on] of out) on.sort((a, b) => a.y - b.y); return out;
}
/** Puts things on a pallet that has found its place, among all that lies there. Gives what doesn't fit. */
function reload(p, things, all) {
  const left = [];
  for (const o of things) {
    if (isLong(o.kind)) { const { it, problem } = stacked(o.kind, p, all, p); if (problem) { left.push(o); continue; } Object.assign(o, it); all.push(o); continue; }
    const near = all.filter(a => Math.hypot(a.x - p.x, a.z - p.z) < LONGEST), at = (isCrate(o) ? quarters(p) : [{ x: p.x, z: p.z, turn: p.turn }]).map(s => ({ kind: o.kind, ...s, y: p.y + 0.14 })).flatMap(s => [0, 0.4, 0.8].map(d => ({ ...s, y: s.y + d }))).filter(s => borne(s, near) >= 0.6 && !clash([s], near) && !tooHigh([s], near)).sort((a, b) => a.y - b.y)[0];
    if (at) { Object.assign(o, at); all.push(o); } else left.push(o);
  }
  return left;
}

/** Logs that were half a metre thick lie closer together: anew on every vehicle, table and pallet. Those on the ground sink by themselves. */
function thinner(items, kits) {
  items.thick = false; const { loose } = items, isLog = o => o.kind === 'log';
  for (const kit of kits) for (const c of kit.list) {
    const top = kit.topOf(c); if (!top || top.bulk || !c.load?.some(isLog)) continue; const logs = c.load.filter(isLog), first = c.load.find(isPallet); c.load = c.load.filter(o => !isLog(o)); if (!top.closed) kit.sink(c.load);
    for (const o of logs) if (!top.closed || !first) c.load.push({ ...o, ...kit.stow(c, 'log') }); else { const p = c.load.filter(q => isPallet(q)).sort((a, b) => b.y - a.y).find(q => !stacked('log', q, c.load, q).problem) ?? first; Object.assign(o, stacked('log', p, c.load, p).it); c.load.push(o); }
    kit.heap(c); c.bulk?.();
  }
  for (const p of loose.filter(isPallet)) { const on = loose.filter(o => isLog(o) && lies(p, o)).sort((a, b) => a.y - b.y); if (!on.length) continue; for (const o of on) loose.splice(loose.indexOf(o), 1); for (const o of on) { Object.assign(o, stacked('log', p, loose, p).it); loose.push(o); } }
  items.settle(); items.stale = true;
}

/** Beams were a bit longer once and lay on pallets and vehicles just as they were put: those come to lie in rows. A pallet with something else on it too stays as it is. */
function beamed(items, kits) {
  items.crooked = false; const { loose } = items, isBeam = o => o.kind === 'beam';
  const straighten = list => {      // gives those that find no place in rows
    const pallets = list.filter(isPallet), left = [];
    for (const p of pallets) {
      const on = list.filter(o => !isPallet(o) && bearing(o, pallets) === p); if (!on.length || !on.every(isBeam)) continue; for (const o of on) list.splice(list.indexOf(o), 1);
      for (const o of on.sort((a, b) => a.y - b.y)) { const { it, problem } = stacked('beam', p, list, p); if (problem) left.push([o, p]); else { list.push(Object.assign(o, it)); } }
    }
    return left;
  };
  for (const kit of kits) for (const c of kit.list) {
    const top = kit.topOf(c); if (!top || top.bulk || !c.load?.some(isBeam)) continue; const left = straighten(c.load).map(([o]) => o), pallets = c.load.filter(isPallet);
    if (!top.closed) { const free = c.load.filter(o => isBeam(o) && !bearing(o, pallets)); c.load = c.load.filter(o => !free.includes(o)); left.push(...free); kit.sink(c.load); }
    for (const o of left) if (!top.closed && kit.fits(c, 'beam')) c.load.push(Object.assign(o, kit.stow(c, 'beam'))); else items.put({ kind: 'beam', ...kit.place(c, top.wide + 0.8, top.mid), turn: 0 });
    kit.heap(c); c.bulk?.();
  }
  for (const [o, p] of straighten(loose)) items.put({ ...o, x: p.x + Math.cos(p.turn) * 1.2, z: p.z - Math.sin(p.turn) * 1.2, turn: p.turn });
  items.settle(); items.stale = true;
}

/** Puts a game from before the grid, or from before one of its changes, in order. */
export function regrid(items, halls, kits, tops) { gridded(items, halls, kits, tops); for (const kit of kits) for (const t of kit.list) if (t.shrunk) unload(items, halls, kit, t); if (items.crooked) beamed(items, kits); for (const h of halls.list) if (h.crowded) { delete h.crowded; aside(items, halls, h); } }
/** What lay on the back half of a small trailer, which is gone, goes on the ground close by, as it lay there: on the grid, with every pallet under its load. */
function unload(items, halls, kit, t) {
  const block = kit.halve(t); items.stale = true; if (!block.length) return; const turn = Math.round(t.turn / (Math.PI / 2)) * Math.PI / 2, cells = []; for (let i = -14; i <= 14; i++) for (let k = -14; k <= 14; k++) cells.push({ x: Math.round(t.x) + i, z: Math.round(t.z) + k });
  const off = c => Math.hypot(c.x - t.x, c.z - t.z), at = c => ({ ...c, y: Math.max(0, groundAt(c.x, c.z, t.pos.y + 0.2)), turn }), open = c => { const { y } = at(c), rest = [-1.1, 0, 1.1].flatMap(a => [-1.1, 0, 1.1].map(b => [c.x + a, c.z + b])); return Math.abs(y - t.pos.y) < 0.4 && rest.every(([x, z]) => Math.abs(Math.max(0, groundAt(x, z, y + 0.2)) - y) < 0.06 && !allNear(x, z).some(o => !o.log && !(o.low > y + 1.8) && !(o.top < y + 0.05) && Math.hypot(o.x - x, o.z - z) < o.r + 0.35)) && !items.loose.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 2.3) && !halls.docks(at(c), 1.6).length; };
  const spot = cells.filter(c => off(c) > 2.9).sort((a, b) => off(a) - off(b)).find(open) ?? { x: t.x + 3 * t.cos, z: t.z - 3 * t.sin }; items.loose.push(...block.map(o => ({ ...o, ...outOf(at(spot), o) }))); items.settle();
}
/** What stood where a refinery got its tanks for fuel, bitumen and sulfur goes to the closest free place beside them, with all that lies on it. */
function aside(items, halls, h) {
  const { loose } = items; if (!halls.done(h)) return;
  const sin = Math.sin(h.turn), cos = Math.cos(h.turn), tanks = OUTS.map(o => ({ x: h.x + o.x * cos + o.z * sin, z: h.z - o.x * sin + o.z * cos, r: o.r })), wide = o => footOf(o.kind)?.[1] ?? 0.2, inside = o => tanks.some(t => { const [w, l] = footOf(o.kind) ?? [0.15, 0.15], dx = t.x - o.x, dz = t.z - o.z, s = Math.sin(o.turn), c = Math.cos(o.turn); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - w), Math.max(0, Math.abs(dx * s + dz * c) - l)) < t.r; });
  for (const o of loose.filter(o => o.y < 2 && inside(o)).sort((a, b) => a.y - b.y)) {
    if (!inside(o)) continue; const all = stackOn(o, loose), rest = loose.filter(a => !all.includes(a)), ways = []; for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) ways.push([a / 2, b / 2]);
    const way = ways.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)).find(([a, b]) => { const list = all.map(o => ({ ...o, x: o.x + a, z: o.z + b })), [{ x, z }] = list, low = Math.max(0, groundAt(x, z, o.y + 0.2)); return !list.some(inside) && Math.abs(low - o.y) < 0.4 && !allNear(x, z).some(p => !p.log && !p.pile && p.top > o.y + 0.05 && !(p.low > o.y + 1.5) && Math.hypot(p.x - x, p.z - z) < p.r + wide(o)) && !clash(list, rest) && !halls.meets(list[0]) && !rest.some(p => Math.hypot(p.x - x, p.z - z) < 0.3); });
    if (way) for (const a of all) { a.x += way[0]; a.z += way[1]; }
  }
  items.settle(); items.stale = true;
}
function gridded(items, halls, kits, tops) {
  if (items.thick) thinner(items, [...kits, ...tops]); if (!items.small) return; items.small = false; const { loose } = items, over = [];      // over: what needs a place on the ground, as [thing, where it was]
  // On vehicles and tables, the pallets first.
  for (const kit of [...kits, ...tops]) for (const c of kit.list) {
    const top = kit.topOf(c); if (!c.load?.length || !top || top.bulk) continue; const old = c.load, spill = o => over.push([{ ...o, x: c.x, z: c.z, y: Math.max(0, groundAt(c.x, c.z)), turn: 0 }, Math.max(1.6, top.long * 0.5 + 1)]);
    if (top.closed) {      // on the fork
      const [first, ...rest] = old; if (!first || !isPallet(first)) continue; c.load = [first]; Object.assign(first, { x: 0, z: 0, y: 0, turn: Math.round(first.turn / (Math.PI / 2)) * Math.PI / 2 }); let y = 0.14;
      for (const o of rest.filter(isPallet)) { Object.assign(o, { x: 0, z: 0, y, turn: first.turn }); y += 0.14; c.load.push(o); } const last = c.load.at(-1); for (const o of reload(last, rest.filter(o => !isPallet(o)), c.load)) spill(o);
      kit.heap(c); c.bulk?.(); continue;
    }
    const moves = o => isLong(o.kind) || kit.snaps && isSnap(o.kind); if (!old.some(moves)) continue;
    const rank = o => isPallet(o) ? 0 : isCrate(o) ? 1 : o.kind === 'log' ? 2 : 3; c.load = old.filter(o => !moves(o)); kit.sink(c.load);
    for (const o of old.filter(moves).sort((a, b) => rank(a) - rank(b) || a.y - b.y)) { const { kind, ...more } = o; if (kit.fits(c, kind)) c.load.push({ ...more, ...kit.stow(c, kind) }); else spill(o); } kit.heap(c);
  }
  // On the ground: every pallet with its load, then crates that stand by themselves, then loose logs and planks.
  const all = loads(loose), on = new Set(all.flatMap(([p, things]) => [p, ...things])), rest = loose.filter(o => !on.has(o)), moved = rest.filter(o => isCrate(o) || isLong(o.kind)), taken = new Set(); loose.length = 0; loose.push(...rest.filter(o => !moved.includes(o)));
  /** Whether nothing stands along a place, and the ground is level there. */
  const open = (x, z, turn, y, half) => [-1, -0.5, 0, 0.5, 1].every(k => { const px = x + Math.sin(turn) * k * half, pz = z + Math.cos(turn) * k * half; return Math.abs(Math.max(0, groundAt(px, pz, y + 0.2)) - y) < 0.06 && !allNear(px, pz).some(o => !o.log && !o.pile && !(o.low > y + 1.5 || o.top < y + 0.05) && Math.hypot(o.x - px, o.z - pz) < o.r + 0.35); });
  const near = at => loose.filter(o => Math.hypot(o.x - at.x, o.z - at.z) < LONGEST + 0.6), quarter = turn => Math.round(turn / (Math.PI / 2)) * Math.PI / 2;
  /** The closest free place on the grid for a pallet, or a stack as long as one.  far: how far away it has to be at least. */
  const place = (x, z, y, turn, far = 0) => {
    turn = quarter(turn); const cells = []; for (let i = -9; i <= 9; i++) for (let k = -9; k <= 9; k++) { const [c] = berths(x + i, z + k, turn, 0); cells.push({ x: c.x, z: c.z, off: Math.hypot(c.x - x, c.z - z) }); }
    for (const c of cells.filter(c => c.off >= far).sort((a, b) => a.off - b.off)) { const floor = Math.max(0, groundAt(c.x, c.z, y + 0.2)), at = { x: c.x, z: c.z, y: floor, turn }; if (Math.abs(floor - y) < 0.4 && open(c.x, c.z, turn, floor, 0.8) && !clash([{ kind: 'pallet', ...at }, { kind: 'pallet', ...at, y: floor + 0.3 }], near(at)) && !halls.docks(at, 1.1).some(d => d.tray || d.stock.length)) return at; }
    return null;
  };
  const done = [];
  for (const [p, things] of all) {
    const was = { x: p.x, z: p.z }, under = done.find(o => Math.hypot(o.was.x - p.x, o.was.z - p.z) < 0.35 && o.was.y < p.y - 0.05); done.unshift({ p, was: { ...was, y: p.y } }); let at = null;
    if (under) { const y = Math.max(...near(under.p).filter(o => Math.hypot(o.x - under.p.x, o.z - under.p.z) < 1.02 && (isLong(o.kind) || isPart(o.kind))).map(o => o.y + (isPallet(o) ? 0.14 : isCrate(o) ? 0.4 : o.kind === 'log' ? 0.31 : isLong(o.kind) ? 0.05 : 0.3))), spot = { x: under.p.x, z: under.p.z, y, turn: under.p.turn }; if (borne({ kind: 'pallet', ...spot }, near(spot)) >= 0.6) at = spot; }
    if (!at) { const bay = halls.docks(p, 1.1).filter(d => !d.tray && !d.stock.length && !taken.has(d.stock)).sort((a, b) => Math.hypot(a.at.x - p.x, a.at.z - p.z) - Math.hypot(b.at.x - p.x, b.at.z - p.z))[0]; if (bay) { const spot = { ...bay.at, y: Math.max(0, groundAt(bay.at.x, bay.at.z, p.y + 0.2)) }; if (!clash([{ kind: 'pallet', ...spot }], near(spot))) { taken.add(bay.stock); at = spot; } } }
    at ??= place(p.x, p.z, p.y, p.turn) ?? { x: p.x, z: p.z, y: p.y, turn: p.turn }; Object.assign(p, at); loose.push(p); for (const o of reload(p, things, loose)) over.push([{ ...o, ...was, y: p.y, turn: 0 }, 1]);
  }
  for (const o of moved.filter(isCrate).sort((a, b) => a.y - b.y)) {
    const turn = quarter(o.turn), cells = []; for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) { const x = Math.floor(o.x) + 0.5 + i, z = Math.floor(o.z) + 0.5 + k; for (const d of [-0.25, 0.25]) cells.push({ x: x + Math.sin(turn) * d, z: z + Math.cos(turn) * d }); }
    const off = c => Math.hypot(c.x - o.x, c.z - o.z); let best = null;
    for (const c of cells.sort((a, b) => off(a) - off(b))) { const it = { kind: o.kind, ...c, turn, y: 0 }, by = near(it); it.y = items.level(it, o.y, by); const floor = Math.max(0, groundAt(c.x, c.z, o.y + 0.2)); if (it.y > floor + 0.02 && borne(it, by) < 0.6 || tooHigh([it], by) || !open(c.x, c.z, turn, floor, 0.2)) continue; best = it; break; }
    Object.assign(o, best ?? {}); loose.push(o);
  }
  for (const o of moved.filter(o => isLong(o.kind)).sort((a, b) => a.y - b.y)) { Object.assign(o, items.pile(o.kind, o.x, o.z, o.turn, loose.filter(a => isLong(a.kind)), o.y)); loose.push(o); }
  // What is left over: logs and planks in stacks as high as on a pallet, crates beside each other.
  const stacks = new Map();
  for (const [o, far] of over) {
    const { kind } = o, key = `${kind},${Math.round(o.x)},${Math.round(o.z)}`, high = kind === 'log' ? 0.32 : 0.05; if (!isLong(kind)) { loose.push({ ...o, ...(place(o.x, o.z, o.y, 0, far) ?? {}) }); continue; }
    let s = stacks.get(key); if (!s || s.n >= layersOf(kind) * 2) { const at = place(o.x, o.z, o.y, 0, far) ?? { x: o.x + far, z: o.z, y: o.y, turn: 0 }; stacks.set(key, s = { ...at, n: 0 }); }
    loose.push({ ...o, x: s.x + (s.n & 1 ? 0.25 : -0.25), z: s.z, y: s.y + Math.floor(s.n / 2) * high, turn: 0 }); s.n++;
  }
  items.sinking.clear(); items.settle(); items.stale = true;
}
