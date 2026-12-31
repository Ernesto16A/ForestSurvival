// The work outside the factories: felling trees, mining, planting, sawing, tending a furnace, bringing materials to blueprints and picking up
// what lies around. Whoever needs a tool takes one from a rack at their home and hangs it back in the evening. It wears out as it does for the player.
import { groundAt, itemsOf, obstaclesAt, SQUARE, woods } from './world.js';
import { baseOf, bearing, footOf, inCrate, isBoth, isEngine, isTank, isLong, isMass, isRowed, isTool, KINDS as ITEMS, leftOf, nameOf, packed, PLANKS, stacked, unpacked } from './items.js';
import { CROPS, cropOf } from './fields.js';
import { KINDS as MINES, mineTool, rockOf } from './mines.js';
import { DEPTH, SEEDS } from './planting.js';
import { MELTS, MOST, ROOM } from './furnaces.js';
import { MEAL } from './workers.js';
import { OF, PLATES, RAW } from './diners.js';
import { LITRES, SMELLS } from './care.js';
import { LITRES_IN, PAIL } from './troughs.js';

/** What someone can be told to do outside, by the words it is saved with. name: in the menu, does: in a sentence, tool: what it takes. mine: which kind of mine. */
export const JOBS = {
  wood: { name: 'Fell trees', does: 'fells trees and cuts them into logs', tool: 'axe' },
  stone: { name: 'Mine stone', does: 'mines stone', tool: 'pickaxe', mine: 'stone' }, iron: { name: 'Mine iron ore', does: 'mines iron ore', tool: 'pickaxe', mine: 'iron' }, coal: { name: 'Mine coal', does: 'mines coal', tool: 'pickaxe', mine: 'coal' }, copper: { name: 'Mine copper ore', does: 'mines copper ore', tool: 'pickaxe', mine: 'copper' }, zinc: { name: 'Mine zinc ore', does: 'mines zinc ore', tool: 'pickaxe', mine: 'zinc' }, sand: { name: 'Dig sand', does: 'digs sand', tool: 'shovel', mine: 'sand' }, any: { name: 'Mine anything', does: 'mines anything', tool: 'pickaxe', mine: 'any' },
  // Not on the contract for now. Whoever has this job from before goes on with it.
  plant: { name: 'Plant saplings', does: 'plants saplings', tool: 'shovel' },
  stock: { name: 'Livestock', does: 'looks after the animals', needs: 'bucket, shears' },      // both are fetched when they are needed
  farm: { name: 'Farming', does: 'farms the fields', tool: 'hoe' },
  saw: { name: 'Saw logs', does: 'saws logs' }, melt: { name: 'Run the furnace', does: 'runs the furnace' },
  run: { name: 'Run a machine', does: 'runs a machine' },      // which one is in `unit`
  build: { name: 'Build blueprints', does: 'brings materials to blueprints' }, gather: { name: 'Gather things', does: 'gathers what lies around' },
  cook: { name: 'Cook', does: 'cooks in the restaurant' },
  supply: { name: 'Supplier', does: 'supplies coal and food' },      // only one of them when it is in `supplies`
};
/** What someone does, in a sentence. */
export const doesOf = w => w.job === 'run' && w.unit ? `runs the ${w.unit.plan.machines[0].name}` : w.job === 'supply' && w.supplies ? `supplies ${w.supplies}` : JOBS[w.job].does;
/** What a supplier can bring, and where to. DAYS: for how many days food is brought to a house, HEAP: how much coal a machine that needs some gets. */
export const SUPPLIES = { coal: { name: 'Coal', to: 'generators, furnaces' }, food: { name: 'Food', to: 'homes, restaurants' } }; const DAYS = 5, HEAP = 12;
/** What can be gathered. Someone picks up all of it, or only the kinds in their `items`. ALONG: what goes along with a kind, since the menu is full, and what they are called together. */
export const GATHER = ['log', 'stick', 'stone', 'ore', 'coal', 'iron', 'berries', 'wheat', 'wool', 'meat', 'egg', 'feather', 'bone'];      // berries: also from the bushes
export const DROPS = ['wool', 'meat', 'egg', 'feather', 'bone'];      // what comes from animals, in a menu of its own
export const ALONG = { log: { name: 'logs and planks', kinds: ['plank'] }, stick: { name: 'sticks and arrows', kinds: ['arrow'] }, stone: { name: 'stone, sand and glass', kinds: ['sand', 'glass'] }, ore: { name: 'ore', kinds: ['copperore', 'zincore'] }, iron: { name: 'metal, cable, screens', kinds: ['steel', 'copper', 'zinc', 'brass', 'wire', 'cable', 'circuit', 'screen', 'laptop', 'smartphone', 'turbo'] }, wheat: { name: 'crops', kinds: ['corn', 'carrot', 'potato'] }, berries: { name: 'food and medicine', kinds: ['cooked', 'friedegg', 'baked', 'mushroom', 'medicine'] }, coal: { name: 'coal, rubber, powder etc.', kinds: ['rubber', 'plastic', 'bottle', 'waterbottle', 'gunpowder', 'pistolmag', 'riflemag'] } };
const REACH = 40, SQUARES = 12, BUSHES = 5, BUSY = 3, BLOW = 0.72, LANDS = 0.36;      // REACH: how far trees are looked for, in steps of 32 metres, which is more than someone can walk in a day. SQUARES: the same for wild sticks and stones, in squares. BUSHES: the same for berries. BUSY: for how many milliseconds a frame. BLOW: seconds for one blow, LANDS: when it lands
const LYING = 24, LOGS = 200, NEXT = 12, WAIT = 40, TRIP = { log: 1, plank: PLANKS }, SMALL = ['stone', 'stick', 'ore', 'copperore', 'zincore', 'sand', 'coal', 'iron', 'copper', 'zinc', 'brass', 'wire', 'cable', 'circuit', 'screen', 'laptop', 'smartphone', 'turbo', 'steel', 'wool', 'wheat', 'corn', 'carrot', 'potato', 'berries', 'baked', 'meat', 'cooked', 'egg', 'friedegg', 'feather', 'bone', 'mushroom', 'medicine', 'arrow', 'rubber', 'plastic', 'bottle', 'waterbottle', 'glass', 'gunpowder', 'pistolmag', 'riflemag'];      // LYING: how many things may lie around before someone waits for room. LOGS: the same for the logs of someone who fells trees and carries nothing. NEXT: how close a stump has to be to be cut away too, in metres. WAIT: how close a vehicle that drives has to be to wait for it. TRIP: how many are carried at once, 2 if left out
export const NEEDS = ['log', 'plank', 'stick', 'stone', 'iron', 'beam', 'wheel', 'engine', 'engine2', 'engine3', 'panel', 'tank', 'minitank', 'bigtank', 'hitch', 'wool', 'wire', 'steel', 'cable', 'circuit', 'screen', 'glass', 'copper', 'brass', 'turbo', 'rubber', 'plastic', 'gunpowder', 'hose'];      // what blueprints are made of
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), trip = kind => TRIP[kind] ?? (isBoth(kind) ? 1 : 2), many = kind => ITEMS[kind]?.names ?? nameOf(kind) + (isMass(kind) ? '' : kind === 'hitch' ? 'es' : 's');
/** What someone gathers when a kind is chosen, in words. */
export const gathered = kind => ALONG[kind]?.name ?? many(kind);
const world = (h, x, z) => ({ x: h.x + Math.cos(h.turn) * x + Math.sin(h.turn) * z, z: h.z - Math.sin(h.turn) * x + Math.cos(h.turn) * z });
const own = (h, p) => { const dx = p.x - h.x, dz = p.z - h.z; return { x: dx * Math.cos(h.turn) - dz * Math.sin(h.turn), z: dx * Math.sin(h.turn) + dz * Math.cos(h.turn) }; };
const closest = (all, p) => all.reduce((a, b) => !a || apart(b, p) < apart(a, p) ? b : a, null);

/** Looking after animals. isPail: a bucket, empty or full. RATION: how much of each of MIXED lies in a feeding trough when it is filled. */
const isPail = kind => kind === 'bucket' || kind === 'waterbucket', MIXED = ['wheat', 'corn', 'potato'], RATION = 10;

export class Jobs {
  /** kit: the parts of the game it works with. beds: vehicles whose load can be used. sites: everything that is built from blueprints. holeAt(at): see find in planting.js. finished(kit, it): the last piece was brought. */
  constructor(workers, kit) { Object.assign(this, kit); this.workers = workers; this.turning = new Set(); }

  // ---------- places ----------
  /** Where someone can stand outside to reach a place: as close as r metres, on their own side if they can. */
  near(w, t, r = 0.75, fars = [r, r + 0.35, r + 0.8, r + 1.3], same = !!this.houses.penned?.(t.x, t.z)) {      // same: only in the room where it is, with no wall in between, as in a barn
    const all = obstaclesAt(t.x, t.z).filter(o => !o.cart && (o.low ?? 0) < 1.6 && (o.top ?? 9) > 0.35), a0 = Math.atan2(w.body.pos.x - t.x, w.body.pos.z - t.z);
    for (const far of fars) for (let i = 0; i < 16; i++) {
      const a = a0 + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, x = t.x + Math.sin(a) * far, z = t.z + Math.cos(a) * far;
      if (!all.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 0.4) && !this.shut(x, z) && !(same && this.houses.crosses({ x, z }, t))) return { x, z };
    }
    return null;
  }
  /** Where someone stands to bring something to a blueprint, and the part of it that they face, or null: an arm's length from the side that is closest to them, or as close as walls and trees let them. fars: how far away that may be. */
  at(w, { kit, it }, fars = [0.75, 1.1, 1.5, 2, 2.6, 3.4]) {
    const { pos } = w.body, seen = new Set(), all = kit.points(it, pos).filter(p => { const key = Math.round(p.x * 4) + ',' + Math.round(p.z * 4); return !seen.has(key) && seen.add(key); }).sort((a, b) => apart(a, pos) - apart(b, pos));
    for (const far of fars) for (const p of all) { const spot = this.near(w, p, far, [far]); if (spot) return { spot, at: p }; }
    return null;
  }
  /** Whether a place is in a house with walls all around, where nobody comes in without a door. */
  shut(x, z) { const home = this.houses.homeAt(x, z); return !!home && !home.open; }
  /** Steps to a place outside, and what is done there. */
  go(w, spot, t, then, wait = 0.35) { return [...(apart(spot, w.body.pos) < 0.3 ? [] : [{ goal: spot }, { x: spot.x, z: spot.z }]), { face: { x: t.x, z: t.z }, wait, then }]; }
  /** Into a factory to one of its stores, and out again. */
  visit(w, h, i, then) {
    const { workers } = this, [edge, walk] = workers.gate(h, w.body.pos), s = workers.stand(h, i), at = this.halls.about(h, i), into = own(h, walk);
    return [{ goal: edge }, edge, walk, ...workers.inside(h, into, s), world(h, s.x, s.z), { face: world(h, at.x, at.z), wait: 0.35, then }, ...workers.inside(h, s, into), walk, edge].map(p => ({ ...p }));
  }

  // ---------- tools ----------
  /** The racks at a home: in it, on its walls or right beside it. */
  racksOf(bed) {
    const t = bed.trailer; if (t) return this.racks.list.filter(r => !r.hose && !r.fuel && this.racks.done(r) && (r.cart ? r.cart === t : r.y < 2 && t.distance(r) < 3));
    const room = this.houses.homeAt(bed.x, bed.z); if (!room) return [];
    return this.racks.list.filter(r => !r.cart && !r.hose && !r.spare && this.racks.done(r) && r.y < 2 && room.tiles.some(t => Math.abs(t.x - r.x) < 4 && Math.abs(t.z - r.z) < 4));
  }
  /** The best tool of a kind at someone's home, steel before iron before stone and then the one that lasts longest: { r, it }, or null. */
  toolAt(bed, kind) {
    const good = ({ it }) => (ITEMS[it.kind].power ?? 1) * 10 + leftOf(it.kind, it.wear);
    return this.racksOf(bed).flatMap(r => r.load.filter(it => baseOf(it.kind) === kind).map(it => ({ r, it }))).sort((a, b) => good(b) - good(a))[0] ?? null;
  }
  /** Steps to a rack, and out of the house again when it hangs inside. */
  toRack(w, r, then) {
    const f = this.racks.frame(r), s = { x: f.x + Math.sin(f.turn) * 0.75, z: f.z + Math.cos(f.turn) * 0.75 }, room = this.houses.homeAt(s.x, s.z), act = { face: f, wait: 0.5, then };
    if (!room) return [{ goal: s }, s, act];
    const out = this.workers.outOfHome(w.bed, s), doors = out.findLast(p => p.shut), into = out.filter(p => !p.shut).reverse().map(p => ({ ...p }));
    return [{ goal: into.find(p => p.x !== undefined) }, ...into, ...(doors ? [{ ...doors }] : []), act, ...out];
  }
  fetch(w, { r }, { tool } = JOBS[w.job]) {
    w.say = `gets ${tool === 'axe' ? 'an ' : tool === 'shears' ? '' : 'a '}${tool} from the rack`;
    return this.toRack(w, r, () => { const best = r.load.filter(it => baseOf(it.kind) === tool).sort((a, b) => (ITEMS[b.kind].power ?? 1) - (ITEMS[a.kind].power ?? 1) || (a.wear ?? 0) - (b.wear ?? 0))[0]; if (!best || !this.racks.list.includes(r)) return; w.tool = { kind: best.kind, wear: best.wear ?? 0 }; this.racks.off(r, best); this.workers.grip(w); });
  }
  /** Hangs the tool back, or gives null when there is no free peg. */
  hang(w) {
    const r = this.racksOf(w.bed).find(r => this.racks.free(r).length); if (!r) return null; w.say = `brings the ${nameOf(w.tool.kind)} back`;
    return this.toRack(w, r, () => { if (!w.tool || !this.racks.list.includes(r) || !this.racks.free(r).length) return; const { kind, wear } = w.tool; this.racks.hang(r, { kind, ...(wear && { wear }) }); w.tool = null; this.workers.grip(w); });
  }
  /** Blows with the tool, as long as hit() gives true. */
  blows(t, hit) { return { face: { x: t.x, z: t.z }, blow: hit }; }
  /** One frame of a blow. Gives whether it goes on. */
  swing(w, s, dt) {
    if (!w.tool) return false;
    if (s.t === undefined) { s.t = 0; s.landed = false; w.body.swing(w.tool.kind); }
    s.t += dt;
    if (!s.landed && s.t >= LANDS) {
      s.landed = true; s.more = s.blow(); const { tool } = w;
      if (++tool.wear >= ITEMS[tool.kind].life) { const again = this.toolAt(w.bed, baseOf(tool.kind)); if (again || !this.workers.texts(w)) this.news(`${w.name}'s ${nameOf(tool.kind)} broke. ${again ? 'There is another one on the rack' : 'There is no other one on the rack'}`); w.tool = null; if (w.job !== 'farm') w.steps = []; this.workers.grip(w); return true; }      // a farmer still plants the square that was just loosened, but cuts nothing more
    }
    if (s.t < BLOW) return true; delete s.t; return s.more;
  }
  power(w) { return ITEMS[w.tool.kind].power ?? 1; }

  // ---------- where things come from and go to ----------
  /** What the others are busy with. */
  taken(w) { return new Set(this.workers.list.filter(o => o !== w && o.where === 'field').flatMap(o => o.claim ?? [])); }
  /** Vehicles with something to put things on, each with its kind of vehicle. */
  *beds() { for (const kit of this.loads) for (const c of kit.list) if (kit.done(c) && kit.topOf(c) && !kit.topOf(c).closed) yield [kit, c]; }
  /** Whether the player drives or pulls one, or the truck it is hitched to. */
  driven(kit, c) { return !!c.driver || !!c.truck?.driver || c === kit.pulled; }
  moves(kit, c) { return this.driven(kit, c) && Math.abs(c.truck?.speed ?? c.speed ?? c.v ?? 0) > 0.15; }
  /** The ones that stand still, also with the player in the cab or at the shafts. These can be loaded and unloaded. */
  *standing() { for (const [kit, c] of this.beds()) if (!this.moves(kit, c)) yield [kit, c]; }
  /** A vehicle close by that has room, but that the player is moving: worth a wait when there is no other place. */
  awaited(w, kind) { for (const [kit, c] of this.beds()) if (this.moves(kit, c) && apart(c.pos ?? c, w.body.pos) < WAIT && (kit.fits(c, kind) || c.load.some(o => packed(o.kind, kind)))) return kit.nameOf(c); return null; }
  /** The closest place that takes a thing: a crate, a machine, a storage bay, a pallet or a vehicle. { x, z, d, r, put() } or with hall and i. put gives whether it went in. */
  dest(w, kind) {
    const { pos } = w.body, out = [], add = (t, more) => { out.push({ x: t.x, z: t.z, d: apart(t, pos), ...more }); }, { loose } = this.items;
    if (SMALL.includes(kind)) {
      const spare = o => MEAL[kind] || inCrate(o.kind).n;      // an empty crate at a home waits for food
      for (const o of loose) if (packed(o.kind, kind) && (spare(o) || !this.workers.pantry(o)) && Math.abs(o.y - groundAt(o.x, o.z)) < 1.3 && this.halls.allows(o, kind)) add(o, { r: 0.8, name: 'a crate', put: () => { const full = this.items.loose.includes(o) ? packed(o.kind, kind) : null; if (!full) return false; o.kind = full; this.items.stale = true; return true; } });
      for (const [kit, c] of this.standing()) for (const o of c.load) if (packed(o.kind, kind) && (spare(o) || !c.berth)) { const p = kit.place(c, o.x, o.z + kit.topOf(c).mid); add(p, { r: 1.2, name: 'a crate', put: () => { const full = c.load.includes(o) && !this.moves(kit, c) && apart(kit.place(c, o.x, o.z + kit.topOf(c).mid), p) < 0.5 ? packed(o.kind, kind) : null; if (!full) return false; kit.turnInto(c, o, full); return true; } }); }
      for (const f of this.furnaces.list) if (this.furnaces.done(f) && this.furnaces.takes(f, kind)) add(f, { r: 1.45, name: 'the furnace', put: () => { if (!this.furnaces.list.includes(f) || !this.furnaces.takes(f, kind)) return false; this.furnaces.add(f, kind); return true; } });
    }
    for (const g of this.grid.list) if (this.grid.done(g) && this.grid.takes(g, kind)) add(g, this.fuelling(g, kind));
    for (const [kit, c] of this.standing()) {      // on the bed of a vehicle. A crate there comes first
      if (!kit.fits(c, kind) || c.load.some(o => packed(o.kind, kind))) continue; const { mid } = kit.topOf(c), a = kit.along(c), at = Math.sin(a) * (pos.x - c.x) + Math.cos(a) * (pos.z - c.z) - mid, spot = this.beside(w, kit, c, at); if (!spot) continue;
      const to = { ...kit.place(c, 0, at + mid), d: apart(spot, pos), spot, name: `the ${kit.nameOf(c)}`,
        aim: () => { const it = kit.stow(c, kind), p = kit.place(c, it.x, it.z + mid), by = this.beside(w, kit, c, it.z); if (by) Object.assign(to, { x: p.x, z: p.z, spot: by }); },
        put: () => { if (!kit.list.includes(c) || this.moves(kit, c) || Math.hypot(to.x - w.body.pos.x, to.z - w.body.pos.z) > 3 || apart(kit.place(c, 0, 0), from) > 0.5 || !kit.fits(c, kind)) return false; kit.put(c, kit.stow(c, kind)); return true; } }, from = kit.place(c, 0, 0);
      out.push(to);
    }
    for (const b of this.bunkers.list) if (!b.pile && this.bunkers.fits(b, kind)) add(b, { r: 1.6, spot: this.front(w, b), name: 'the bunker', put: () => { if (!this.bunkers.list.includes(b) || !this.bunkers.fits(b, kind)) return false; this.bunkers.put(b, kind); return true; } });
    if (kind === 'log') for (const s of this.sawmills.list) if (this.sawmills.done(s) && !s.load.length && !s.job) add(s, { r: 1.2, name: 'the sawmill', put: () => { if (!this.sawmills.list.includes(s) || s.load.length) return false; this.sawmills.put(s, this.sawmills.settleAt('log')); return true; } });
    if (isRowed(kind)) for (const p of loose) if (p.kind === 'pallet' && this.space(kind, p) && this.halls.allows(p, kind)) add(p, { r: 1.1, name: 'a pallet', put: () => { const it = this.items.loose.includes(p) && this.space(kind, p); if (!it) return false; this.items.put(it); return true; } });
    for (const h of this.halls.list) if (h.plan.high && this.halls.done(h)) h.plan.STORES.forEach((s, i) => { if (!this.halls.refuses(h, i, kind, () => '')) out.push({ hall: h, i, name: `the ${h.plan.name.toLowerCase()}`, ...world(h, s.x, s.z), d: apart(world(h, s.x, s.z), pos), put: () => { if (!this.halls.list.includes(h) || this.halls.refuses(h, i, kind, () => '')) return false; this.halls.put({ hall: h, store: i }, { kind }); return true; } }); });
    for (const h of this.halls.list) if (h.plan.unit && this.halls.done(h)) { const i = this.inputOf(h, kind); if (i !== undefined) add(this.stationOf(h, i), { r: 0.9, name: `the ${h.plan.machines[0].name}`, put: () => this.feed(h, kind) }); }
    return out.sort((a, b) => a.d - b.d).slice(0, 6).find(o => o.hall || (o.spot ??= this.near(w, o, o.r))) ?? null;
  }
  /** Where someone stands at the open side of a bunker, or undefined when that is blocked. */
  front(w, b) { const at = z => ({ x: b.x + Math.sin(b.turn) * z, z: b.z + Math.cos(b.turn) * z }), free = p => !obstaclesAt(p.x, p.z).some(o => (o.top ?? 9) > 0.35 && (o.low ?? 0) < 1.6 && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.4); return [1.6, 1.9, 2.3].map(at).find(free); }
  /** Putting coal in a generator. */
  fuelling(g, kind) { return { r: 1.3, name: 'the generator', put: () => { if (!this.grid.list.includes(g) || !this.grid.takes(g, kind)) return false; this.grid.add(g, kind); return true; } }; }
  // Single machines, see unit in halls.js: where a kind of thing can be laid on the input, where a spot is, and laying one down.
  inputOf(h, kind) {
    const { halls } = this, i = halls.into(h, 0, kind); if (halls.refuses(h, i, kind, () => '')) return undefined;
    if (h.plan.machines[0].makes.includes(kind) && !(kind in (this.workers.recipe(h, 0)?.from ?? {}))) return undefined;      // what it makes itself, a screen, only goes back in when a laptop needs it
    if (h.stock[i].length) return i;
    const { from } = this.workers.recipe(h, 0) ?? {}, rows = h.plan.tables(0), free = rows.filter(k => !halls.refuses(h, k, kind, () => '')).length;
    return free > (from ? Object.keys(from).filter(k => k !== kind && !halls.has(h, 0, k)).length : Math.min(rows.length, h.plan.STORES[i].takes.length) - 1) ? i : undefined;      // a free row is left for each kind that is still missing for what it makes
  }
  stationOf(h, i) { const s = h.plan.STORES[i]; return world(h, s.x, s.z); }
  feed(h, kind) { const i = this.halls.list.includes(h) ? this.inputOf(h, kind) : undefined; if (i === undefined) return false; this.halls.put({ hall: h, store: i }, { kind }); return true; }
  /** What lies on one spot of the output of a machine, to be taken from there. */
  goods(h, i, more) { const kind = this.halls.top(h, i); return { ...this.stationOf(h, i), kind, r: 0.9, get: () => { if (!this.halls.list.includes(h) || this.halls.top(h, i) !== kind) return false; this.halls.take({ hall: h, store: i }); return true; }, ...more }; }
  /** Where someone stands to load a vehicle, beside its bed: as close as they can to a place along it, or null when both sides are blocked. */
  beside(w, kit, c, along) {
    const { wide, long, mid } = kit.topOf(c), { pos } = w.body, a = Math.max(-long, Math.min(long, along));
    const free = p => !this.shut(p.x, p.z) && !obstaclesAt(p.x, p.z).some(o => !o.cart && (o.low ?? 0) < 1.6 && (o.top ?? 9) > 0.35 && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.4);
    for (const d of [0, 0.8, -0.8, 1.6, -1.6]) { const spot = closest([1, -1].map(s => kit.place(c, s * (wide + 0.6), a + d + mid)).filter(free), pos); if (spot) return spot; } return null;
  }
  /** Where the next plank goes on a pallet, or null when it is full or in use for something else. */
  space(kind, p) { const { it, problem } = stacked(kind, p, this.items.loose.filter(o => Math.abs(o.x - p.x) < 2.5 && Math.abs(o.z - p.z) < 2.5), p); return problem ? null : it; }
  /** The closest place that has a kind of thing: lying around, in a crate, on a vehicle that stands still or in a storage bay. at: closest to where. */
  source(w, kind, at = w.body.pos, not = null) {
    const out = [], taken = this.taken(w), { items } = this, add = (t, more) => { out.push({ x: t.x, z: t.z, d: apart(t, at), kind, ...more }); };
    for (const o of items.loose) {
      if (taken.has(o) || not?.(o) || this.halls.feeds(o)) continue;
      if (o.kind === kind && !this.workers.kept(o) && !(isTank(kind) && o.wear) && Math.abs(o.y - groundAt(o.x, o.z)) < 1.8) add(o, { d: apart(o, at) - o.y / 100, r: isLong(kind) ? 0.9 : 0.6, it: o, pile: true, get: () => { if (!items.loose.includes(o)) return false; items.forget(o); return true; } });
      else if (inCrate(o.kind)?.kind === kind && !(MEAL[kind] && this.workers.pantry(o)) && !this.workers.diners?.stores(o, kind)) add(o, { r: 0.8, it: o, get: () => { const c = items.loose.includes(o) && inCrate(o.kind); if (!c || c.kind !== kind || !c.n) return false; o.kind = unpacked(o.kind); items.stale = true; return true; } });
    }
    for (const [kit, c] of this.standing()) {      // on a vehicle, from beside it. What a forklift holds up is the driver's
      if (c.berth) continue; const used = this.driven(kit, c), { mid } = kit.topOf(c), from = kit.place(c, 0, 0); if (used && c.model?.fork) continue;
      const here = () => kit.list.includes(c) && !this.moves(kit, c) && apart(kit.place(c, 0, 0), from) < 0.5;
      for (const o of c.load) {
        const get = o.kind === kind && !(isTank(kind) && o.wear) ? () => { const it = here() && (c.load.includes(o) ? o : c.load.filter(q => q.kind === kind && !(isTank(kind) && q.wear) && Math.hypot(q.x - o.x, q.z - o.z) < 1.2).sort((a, b) => (b.y ?? 0) - (a.y ?? 0))[0]); if (!it) return false; kit.off(c, it); return true; } : inCrate(o.kind)?.kind === kind ? () => { const n = here() && c.load.includes(o) && inCrate(o.kind); if (!n || n.kind !== kind || !n.n) return false; kit.turnInto(c, o, unpacked(o.kind)); return true; } : null;
        if (get) add(kit.place(c, o.x, o.z + mid), { r: 1.2, reach: () => this.beside(w, kit, c, o.z) ?? (used ? null : undefined), get });
      }
    }
    for (const h of this.halls.list) if (h.plan.high && this.halls.done(h)) h.plan.STORES.forEach((s, i) => { if (s.bay && this.halls.top(h, i) === kind) { const p = world(h, s.x, s.z); add(p, { hall: h, i, get: () => { if (!this.halls.list.includes(h) || this.halls.top(h, i) !== kind) return false; this.halls.take({ hall: h, store: i }); return true; } }); } });
    for (const h of this.halls.list) if (h.plan.unit && this.halls.done(h)) for (const i of h.plan.machines[0].outs) if (this.halls.top(h, i) === kind) { const g = this.goods(h, i); add(g, g); }
    for (const f of this.furnaces.list) if (this.furnaces.finished(f, kind)) { const b = this.baked(f, kind); add(b, b); }
    // Nobody takes anything out of a silo by hand: that is what tippers are for.
    for (const b of this.bunkers.list) if (b.n && b.kind === kind && this.bunkers.done(b) && !this.workers.kept(b)) add(b, { r: b.pile ? this.bunkers.wide(b) + 0.8 : 1.6, spot: b.pile ? undefined : this.front(w, b), get: () => this.bunkers.list.includes(b) && b.kind === kind && !!this.bunkers.take(b) });
    return out.sort((a, b) => a.d - b.d).slice(0, 6).find(o => { if (o.hall) return true; const by = o.reach?.(); o.spot = by === undefined ? this.near(w, o, o.r) : by; return o.spot; }) ?? null;
  }
  /** Steps to a source, to take what can be carried. more: others of the same kind close by. */
  take(w, s, n = trip(s.kind)) {
    w.claim = [s.it].filter(Boolean);
    const then = () => {
      let got = 0; while (got < n && s.get()) { got++; if (s.it && s.it.kind === s.kind) break; }
      if (got && got < n && s.it?.kind === s.kind) for (const o of s.pile ? this.items.loose.filter(o => o.kind === s.kind) : this.lying(o => o.kind === s.kind)) if (got < n && apart(o, s) < 1.8 && Math.abs(o.y - s.it.y) < 1.5) { this.items.forget(o); got++; }
      w.claim = []; if (got) w.hands = [s.kind, got]; else w.steps = []; this.workers.grip(w);
    };
    return s.hall ? this.visit(w, s.hall, s.i, then) : this.go(w, s.spot, s, then);
  }
  /** Steps to where the things in the hands go. to: one place, or else the closest that takes them. */
  bring(w, to = isPail(w.hands[0]) ? null : this.dest(w, w.hands[0])) {
    const [kind] = w.hands; if (isPail(kind)) return this.shelve(w); if (!to) return null; to.aim?.(); w.say = `carries ${many(kind)} to ${to.name}`;
    const then = () => { while (w.hands && to.put()) if (!--w.hands[1]) w.hands = null; this.workers.grip(w); };
    return to.hall ? this.visit(w, to.hall, to.i, then) : this.go(w, to.spot, to, then);
  }
  /** Something that lies around and has somewhere to go, the closest first: steps to take it, or null. */
  haul(w, all) {
    const taken = this.taken(w), can = new Map(), room = kind => { if (!can.has(kind)) can.set(kind, !!this.dest(w, kind) || !!this.awaited(w, kind)); return can.get(kind); };
    const it = closest(all.filter(o => !taken.has(o) && room(o.kind)), w.body.pos), h = it?.heap, spot = it && this.near(w, it, h ? this.bunkers.wide(h) + 0.8 : isLong(it.kind) ? 0.9 : 0.55); if (!spot) return null;
    if (h) { w.say = `picks up ${many(h.kind)}`; return this.take(w, { kind: h.kind, x: h.x, z: h.z, spot, get: () => this.bunkers.list.includes(h) && !!this.bunkers.take(h) }); }
    if (it.bush) return this.strip(w, it, spot); w.say = `picks up ${many(it.kind)}`; return this.take(w, { ...it, it, spot, get: () => { if (it.id ? this.items.taken.has(it.id) : !this.items.loose.includes(it)) return false; this.items.forget(it); return true; } });
  }
  /** The bushes with ripe berries around someone, as far as `far` squares, that nobody else is on the way to. */
  shrubs(w, far) {
    const { bushes } = this, taken = this.taken(w), cx = Math.floor(w.body.pos.x / SQUARE), cz = Math.floor(w.body.pos.z / SQUARE), out = [];
    for (let i = -far; i <= far; i++) for (let j = -far; j <= far; j++) for (const b of bushes.inSquare(cx + i, cz + j)) if (bushes.ripe(b) && !taken.has(b.id) && !this.wary?.(b)) out.push({ kind: 'berries', bush: b, x: b.x, z: b.z });
    return out;
  }
  /** Steps to a bush to take its berries off. They fall on the ground there, as they do for the player, and are picked up next. */
  strip(w, { bush: b }, spot = this.near(w, b, 0.95)) { if (!spot) return null; w.claim = [b.id]; w.say = 'picks berries'; return this.go(w, spot, b, () => { w.claim = []; if (this.bushes.stands(b) && this.bushes.ripe(b)) this.pickBush(b, w.body.pos); }, 0.8); }
  /** Things that lie on the ground, not on a pallet. */
  lying(test) { const pallets = this.items.loose.filter(o => o.kind === 'pallet'); return this.items.loose.filter(o => test(o) && !this.workers.kept(o) && Math.abs(o.y - groundAt(o.x, o.z)) < 1.8 && !(isRowed(o.kind) && bearing(o, pallets)) && !this.halls.feeds(o)); }

  // ---------- the jobs: each gives the next steps, or null with the reason in w.why ----------
  /** Only what is done with the axe: a tree, its trunk and its stump. The logs and sticks stay where they fall, since a log takes both hands. */
  wood(w) {
    const { trees } = this, taken = this.taken(w), { pos } = w.body, id = w.name;
    const trunk = closest(trees.down.filter(d => !taken.has(d.id)), pos);
    if (trunk && apart(trunk, pos) < 40) {
      w.claim = [trunk.id]; w.say = 'cuts up a tree'; if (!trees.landed(trunk)) return [{ wait: 0.3 }];
      const at = trunk.left.map(i => ({ i, ...trees.spot(trunk, i) })), p = closest(at, pos), side = this.near(w, p, trunk.low + 0.75);
      if (side) return this.tool(w) ?? [...this.go(w, side, p, () => {}, 0), this.blows(p, () => { this.put(w, trees.strike({ d: trunk, i: p.i, x: p.x, z: p.z, y: trunk.low * 1.5 }, w.body.pos, this.power(w))); return trees.down.includes(trunk) && trunk.left.includes(p.i); })];
    }
    const stump = this.stump(w, taken);
    if (stump) { const { o, spot } = stump; w.claim = [o.stump]; w.say = 'cuts away a stump'; return this.tool(w) ?? [...this.go(w, spot, o, () => {}, 0), this.blows(o, () => { if (trees.dug.has(o.stump)) return false; trees.strike({ stump: o, x: o.x, z: o.z, y: o.top }, w.body.pos, this.power(w)); return !trees.dug.has(o.stump); })]; }
    if (this.items.loose.filter(o => o.by === id && o.kind === 'log').length >= LOGS) return this.no(w, `${LOGS} logs lie around. Someone has to pick them up first`);
    const tree = this.tree(w, taken); if (tree === undefined) { w.say = 'looks for a tree'; w.thought = 0; return [{ wait: 0.01 }]; } if (!tree) return this.no(w, 'there are no trees close enough');
    const { o, spot } = tree; w.claim = [o.tree]; w.say = 'fells a tree';
    return this.tool(w) ?? [...this.go(w, spot, o, () => {}, 0), this.blows(o, () => { if (trees.felled.has(o.tree)) return false; const { pos } = w.body, dx = o.x - pos.x, dz = o.z - pos.z, l = Math.hypot(dx, dz) || 1; trees.strike({ tree: o, x: o.x - dx / l * o.r, z: o.z - dz / l * o.r, y: 0.7 }, pos, this.power(w)); return !trees.felled.has(o.tree); })];
  }
  /** The closest stump that isn't far, with a place to stand at it, or null. */
  stump(w, taken) {
    const { pos } = w.body, seen = new Set(); for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const o of obstaclesAt(pos.x + i * NEXT, pos.z + j * NEXT)) if (o.stump && !taken.has(o.stump) && !this.trees.dug.has(o.stump) && apart(o, pos) < NEXT) seen.add(o);
    for (const o of [...seen].sort((a, b) => apart(a, pos) - apart(b, pos))) { const spot = this.near(w, o, o.r + 0.6); if (spot && apart(spot, o) < o.r + 1.2) return { o, spot }; } return null;
  }
  /** The closest tree that stands away from everything that is built. Looks a little further every frame: undefined means that it isn't done yet, null that there is none. */
  tree(w, taken) {
    const { pos } = w.body, end = performance.now() + BUSY, built = [...this.houses.list, ...this.markets.list].map(p => [p, p.type === 'fence' || p.type === 'wicket' ? 3 : 11]).concat(this.halls.list.map(h => [h, 24])), at = w.search ??= { x: pos.x, z: pos.z, ring: 0, k: 0, seen: new Set(), found: [] };
    for (; at.ring <= REACH; at.ring++, at.k = 0, at.found = []) {
      const { ring, found, seen } = at, side = 2 * ring, all = Math.max(1, 4 * side);
      for (; at.k < all; at.k++) {
        if (performance.now() > end) return undefined;
        const d = side ? at.k % side - ring : 0, [i, j] = [[d, -ring], [ring, d], [-d, ring], [-ring, -d]][side ? Math.floor(at.k / side) : 0], x = at.x + i * 32, z = at.z + j * 32;
        if (ring > 3 && ![[0, 0], [12, 12], [-12, 12], [12, -12], [-12, -12]].some(([a, b]) => woods(x + a, z + b) > 0.1)) continue;      // open field
        for (const o of obstaclesAt(x, z)) if (o.tree && !o.young && !seen.has(o.tree)) { seen.add(o.tree); found.push(o); }
      }
      for (const o of found.sort((a, b) => apart(a, pos) - apart(b, pos)).slice(0, 40)) { if (taken.has(o.tree) || built.some(([p, far]) => apart(p, o) < far)) continue; const spot = this.near(w, o, o.r + 0.7); if (spot && apart(spot, o) < o.r + 1.2) { w.search = null; return { o, spot }; } }
    }
    w.search = null; return null;
  }
  /** What comes off a mine's rock jumps to the way in, see landing in mines.js. */
  toss(w, m, kind) { const r = this.mines.rockAt(m); this.items.toss({ kind, ...this.mines.landing(m, this.items.loose), by: w.name }, { x: r.x, y: 0.7, z: r.z }); }
  /** Things that come off, marked as this one's work. */
  put(w, things) { if (things.length) this.items.put(...things.map(t => ({ ...t, by: w.name }))); }
  dig(w, kind) {
    const { mines } = this, { gives, name, what } = MINES[kind], all = mines.list.filter(m => m.kind === kind && mines.done(m)), open = all.filter(m => m.stock), m = closest(open.filter(m => !m.belt || !this.belts.full(m.belt)), w.bed); if (!all.length) return this.no(w, `there is no finished ${name.toLowerCase()}`); if (!m && open.length) return this.no(w, `the conveyor belt at the ${name.toLowerCase()} is full. The silo has to be emptied first`); if (!m) return this.no(w, `the ${rockOf(kind)} at the ${name.toLowerCase()} is empty`);
    return this.digAt(w, m);
  }
  /** Mines in one mine, or says why that doesn't go. */
  digAt(w, m) {
    const { mines } = this, { kind } = m, { gives, name, what } = MINES[kind];
    // Only mining: what comes off goes onto the belt, or stays lying there for the player or for someone who gathers things.
    const rock = mines.rockAt(m), lie = this.lying(o => o.kind === gives && apart(o, rock) < 5).length + this.bunkers.list.reduce((n, b) => n + (b.pile && b.kind === gives && apart(b, rock) < 5 ? b.n : 0), 0); if (!m.belt && lie >= LOGS) return this.no(w, `${LOGS} pieces of ${what.toLowerCase()} lie at the ${kind === 'sand' ? 'pit' : 'mine'}. Someone has to pick them up first`);
    const spot = this.near(w, rock, 1.35), need = this.tool(w); w.say = JOBS[kind].does; if (need) return need;
    if (!spot || !mines.nearRock(m, spot)) return this.no(w, `the ${rockOf(kind)} of the ${name.toLowerCase()} is blocked`);
    let n = 0; return [...this.go(w, spot, rock, () => {}, 0), this.blows(rock, () => {
      if (!mines.list.includes(m) || !m.stock || m.belt && this.belts.full(m.belt)) return false; const { pos } = w.body, a = Math.atan2(pos.x - rock.x, pos.z - rock.z); this.chips(rock, a, pos, kind);
      if (mines.strike(m, this.power(w))) if (m.belt) { this.belts.drop(m.belt); n++; } else { this.toss(w, m, gives); n++; }
      return m.stock > 0 && n < 4;
    })];
  }
  stone(w) { return this.dig(w, 'stone'); }
  iron(w) { return this.dig(w, 'iron'); }
  coal(w) { return this.dig(w, 'coal'); }
  copper(w) { return this.dig(w, 'copper'); }
  zinc(w) { return this.dig(w, 'zinc'); }
  sand(w) { return this.dig(w, 'sand'); }
  /** Any mine for a pickaxe: the closest to the house where something can be mined. Whoever is at one already (`pit`) stays until its rock is empty or its belt full. */
  any(w) {
    const { mines } = this, all = mines.list.filter(m => mines.done(m) && mineTool(m.kind) === 'pickaxe'), open = all.filter(m => m.stock), far = m => w.where === 'field' && m === w.pit ? -1 : apart(m, w.bed); if (!all.length) return this.no(w, 'there is no finished mine'); if (!open.length) return this.no(w, 'every mine is empty');
    const free = open.filter(m => !m.belt || !this.belts.full(m.belt)).sort((a, b) => far(a) - far(b)); if (!free.length) return this.no(w, open.length < all.length ? 'every mine is empty or has a full conveyor belt' : 'the conveyor belts at all mines are full. The silos have to be emptied first');
    let why = null; for (const m of free) { const steps = this.digAt(w, m); if (steps) { w.pit = m; w.why = null; return steps; } why ??= w.why; }
    return this.no(w, why);
  }
  /** Farming by hand: every ripe crop is cut and the same one goes back into the same square. Squares that the player cut and left are done after that. */
  farm(w) {
    const { fields } = this, taken = this.taken(w), { pos } = w.body, seedOf = f => CROPS[f.crop].seed, near = all => all.filter(f => !taken.has(f)).sort((a, b) => apart(a, pos) - apart(b, pos)), bare = near(fields.list.filter(f => f.again)), at = f => this.near(w, f, 0.75);
    if (w.hands) { const f = bare.find(f => !f.spent && seedOf(f) === w.hands[0]), spot = f && at(f); if (!spot) return null; w.claim = [f]; w.say = `plants ${many(f.crop)}`; return this.go(w, spot, f, () => this.sow(w, f)); }
    const left = !w.tool && this.laid(w), by = left && this.near(w, left, 0.6); if (by) { w.say = `picks up the ${nameOf(left.kind)}`; return this.go(w, by, left, () => this.lift(w, left)); }
    for (const f of near(fields.list.filter(f => fields.ripe(f)))) { const spot = at(f); if (!spot) continue; const need = this.tool(w); if (need) return need; return this.renew(w, f, spot); }
    const from = {}; let lack = null;
    for (const f of bare) {
      const seed = seedOf(f), s = from[seed] ??= this.source(w, seed) ?? 0, spot = s && at(f); if (!s) lack ??= seed; if (!spot) continue; const need = this.tool(w); if (need) return need;
      if (f.spent) { w.claim = [f]; w.say = 'loosens the ground'; return [...this.go(w, spot, f, () => {}, 0), this.blows(f, () => this.hoe(w, f))]; }
      w.say = `fetches ${many(seed)}`; const steps = this.take(w, s, 1); w.claim.push(f); return steps;
    }
    return this.no(w, lack ? `there are no ${many(lack)} to plant` : fields.list.some(f => fields.sown(f)) ? 'no crop is ripe yet' : 'nothing is planted on the fields');
  }
  /** All the steps at one ripe square: cut it, loosen it, put the hoe down, take a seed from what fell, plant it, and take the hoe again. */
  renew(w, f, spot) {
    const { fields, items } = this, face = { x: f.x, z: f.z }, seed = CROPS[f.crop].seed, crop = many(f.crop), a = Math.atan2(f.x - spot.x, f.z - spot.z), side = { x: spot.x + Math.cos(a) * 0.5, z: spot.z - Math.sin(a) * 0.5 }, bend = () => { w.body.land = 0.5; }; let hoe = null;
    w.claim = [f]; w.say = `harvests ${crop}`;
    return [...this.go(w, spot, f, () => { if (!fields.list.includes(f) || !fields.ripe(f)) { w.steps = []; return; } bend(); this.reap(f); w.say = `replants ${crop}`; }), { face, wait: 0.45 }, this.blows(f, () => this.hoe(w, f)),
      { face: side, wait: 0.3, then: () => { if (!w.tool) return; const { kind, wear } = w.tool; bend(); items.put({ kind, ...side, turn: a, by: w.name, ...(wear && { wear }) }); hoe = items.loose.at(-1); w.tool = null; this.workers.grip(w); } },
      { face, wait: 0.35, then: () => { const taken = this.taken(w), it = closest(items.loose.filter(o => o.kind === seed && !taken.has(o) && o.y < 1 && apart(o, f) < 1.4), f); if (!it) return; bend(); items.forget(it); w.hands = [seed, 1]; this.workers.grip(w); } },
      { face, wait: 0.35, then: () => { if (!w.hands) return; bend(); this.sow(w, f); } },
      { face: side, wait: 0.3, then: () => { if (hoe) { bend(); this.lift(w, hoe); } } }];
  }
  /** One blow of the hoe on a square that was cut. */
  hoe(w, f) { if (this.fields.list.includes(f) && f.spent) { this.fields.till(f.x, f.z, true); this.dust(f, w.body.pos); } return false; }
  /** Plants what is in the hands, if the square is still free. */
  sow(w, f) { if (!w.hands || !this.fields.list.includes(f) || !this.fields.ready(f)) return; this.fields.sow(f, cropOf(w.hands[0])); if (!--w.hands[1]) w.hands = null; this.workers.grip(w); }
  /** The tool that someone put down to have a hand free, if it still lies there. */
  laid(w) { const tool = JOBS[w.job]?.tool; return (tool && this.items.loose.find(o => o.by === w.name && baseOf(o.kind) === tool)) ?? null; }
  lift(w, it) { if (!this.items.loose.includes(it) || w.tool) return; this.items.forget(it); w.tool = { kind: it.kind, wear: it.wear ?? 0 }; this.workers.grip(w); }
  plant(w) {
    const { planting } = this, taken = this.taken(w), seed = closest(Object.keys(SEEDS).map(kind => this.source(w, kind)).filter(Boolean), w.body.pos);
    if (w.hands && !(w.hands[0] in SEEDS)) return null;
    if (w.hands) { const hole = closest(planting.list.filter(p => planting.isReady(p) && !taken.has(p)), w.body.pos), spot = hole && this.near(w, hole, 0.8); if (spot) { w.claim = [hole]; w.say = 'plants a sapling'; return this.go(w, spot, hole, () => { if (w.hands && planting.list.includes(hole) && planting.isReady(hole)) { planting.plant(hole, w.hands[0]); if (!--w.hands[1]) w.hands = null; this.workers.grip(w); } }, 0.6); } }
    if (w.hands || seed) {
      let hole = closest(planting.list.filter(p => !planting.isYoung(p) && !taken.has(p)), w.body.pos);
      if (hole && planting.isReady(hole)) { w.say = 'fetches a sapling'; return this.take(w, seed, 1); }
      hole ??= this.soil(w, seed ?? w.body.pos); if (!hole) return this.no(w, 'there is no room for a hole');
      const spot = this.near(w, hole, 0.85), need = this.tool(w); if (need) return need; if (!spot) return this.no(w, 'there is no room for a hole'); w.claim = [hole]; w.say = 'digs a hole'; let at = hole;
      return [...this.go(w, spot, hole, () => {}, 0), this.blows(hole, () => { const fresh = !planting.list.includes(at); if (fresh && this.holeAt(at).problem || !fresh && (planting.isYoung(at) || at.deep >= DEPTH)) return false; planting.dig(at, this.power(w)); if (fresh) { at = planting.list.at(-1); w.claim = [at]; } this.dust(at, w.body.pos); return at.deep < DEPTH; })];
    }
    return this.no(w, 'there are no saplings. They are sold at the market');
  }
  /** Where the next tree can stand: around the saplings, away from walls, three metres from the next. */
  soil(w, at) {
    const built = [...this.houses.list, ...this.sawmills.list, ...this.furnaces.list, ...this.mines.list, ...this.silos.list, ...this.bunkers.list, ...this.tables.list];
    for (let r = 3; r <= 24; r += 3) for (let k = 0, n = Math.round(r * 2); k < n; k++) { const a = k / n * 2 * Math.PI, f = this.holeAt({ x: at.x + Math.sin(a) * r, z: at.z + Math.cos(a) * r }); if (!f.problem && !built.some(p => apart(p, f) < 5) && !this.planting.close(f.x, f.z, 2.9)) return { x: f.x, z: f.z }; }
    return null;
  }
  saw(w) {
    const { sawmills } = this, taken = this.taken(w), all = sawmills.list.filter(s => sawmills.done(s)), s = closest(all.filter(s => !taken.has(s)), w.bed); if (!s) return this.no(w, all.length ? 'someone else is at the sawmill' : `there is no finished sawmill`);
    const claim = steps => { w.claim = [...(w.claim ?? []), s]; return steps; }; w.claim = [];
    if (w.hands?.[0] === 'log') { if (s.load.length) return this.bring(w); const p = this.near(w, s, 1.2); return p && claim(this.bring(w, { ...s, x: s.x, z: s.z, name: 'the sawmill', spot: p, put: () => { if (!sawmills.list.includes(s) || s.load.length) return false; sawmills.put(s, sawmills.settleAt('log')); return true; } })); }
    if (w.hands) return null;
    if (s.job) {
      const side = [1, -1].map(k => ({ k, ...sawmills.stand(s, k) })).sort((a, b) => apart(a, w.body.pos) - apart(b, w.body.pos))[0]; w.say = 'turns the crank of the sawmill';
      return claim([...this.go(w, side, s, () => {}, 0), { face: { x: s.x, z: s.z }, crank: s, side: side.k }]);
    }
    const made = this.lying(o => (o.kind === 'plank' || o.kind === 'stick') && apart(o, s) < 5), step = this.haul(w, made); if (step) return claim(step);
    if (made.length >= LYING * 2) return this.no(w, 'there is nowhere to put the planks'); const log = this.source(w, 'log', s); if (!log) return this.no(w, 'there are no logs'); w.say = 'fetches a log'; return claim(this.take(w, log));
  }
  melt(w) {
    const { furnaces } = this, taken = this.taken(w), all = furnaces.list.filter(f => furnaces.done(f)), f = closest(all.filter(f => !taken.has(f)), w.bed); if (!f) return this.no(w, all.length ? 'someone else is at the furnace' : `there is no finished furnace`);
    const claim = steps => { w.claim = [...(w.claim ?? []), f]; return steps; }; w.claim = [];
    if (w.hands && furnaces.takes(f, w.hands[0])) { const spot = this.near(w, f, 1.45); if (spot) return claim(this.bring(w, { x: f.x, z: f.z, name: 'the furnace', spot, put: () => { if (!furnaces.list.includes(f) || !furnaces.takes(f, w.hands[0])) return false; furnaces.add(f, w.hands[0]); return true; } })); }
    if (w.hands) return null; const step = this.haul(w, this.lying(o => Object.values(MELTS).includes(o.kind) && apart(o, f) < 4)) ?? this.unload(w, [f]); if (step) return claim(step);
    const raw = furnaces.raw(f), on = raw.at(-1)?.kind, fuel = () => !furnaces.coalBy(f) && furnaces.bars(f) < Math.min(MOST, raw.length + 2) && ['coal', 'stick'].filter(k => furnaces.takes(f, k)).map(k => this.source(w, k, f)).find(Boolean), ores = Object.keys(MELTS).sort((a, b) => (b === on) - (a === on)), ore = () => furnaces.takes(f, 'ore') && ores.map(k => this.source(w, k, f)).find(Boolean), next = raw.length > furnaces.bars(f) ? fuel() || ore() : ore() || fuel();
    if (next) { w.say = `fetches ${many(next.kind)}`; return claim(this.take(w, next)); }
    if (f.load.length >= MOST && !raw.length) return this.no(w, 'the furnace is full, and there is no room for what it made');
    if (furnaces.burns(f)) { w.say = `waits for the ${on === 'meat' ? 'meat' : on === 'egg' ? 'eggs' : on === 'potato' ? 'potatoes' : MELTS[on]}`; const spot = this.near(w, f, 1.9); return claim([...(spot && apart(f, w.body.pos) > 4 ? this.go(w, spot, f, () => {}, 0) : []), { face: { x: f.x, z: f.z }, wait: 3 }]); }
    const stored = (...kinds) => this.silos.list.some(s => s.n && kinds.includes(s.kind)) ? '. Bring some from the silo with a tipper' : '';
    return this.no(w, raw.length ? `there is no wood or coal for the furnace${stored('coal')}` : `there is no ore, sand or raw meat${stored(...ores)}`);
  }
  /** What is ready on a furnace, to be taken from there. */
  baked(f, kind, more) { const { furnaces } = this; return { x: f.x, z: f.z, kind, r: 1.45, get: () => { const it = furnaces.list.includes(f) && furnaces.finished(f, kind); if (!it) return false; furnaces.off(f, it); return true; }, ...more }; }
  /** Steps to take something off one of these furnaces that is ready and has somewhere to go, or null. */
  unload(w, list, wanted = () => true) {
    const { pos } = w.body; for (const f of [...list].sort((a, b) => apart(a, pos) - apart(b, pos))) for (const kind of new Set(this.furnaces.ready(f).map(it => it.kind))) {
      if (!wanted(kind) || !this.dest(w, kind) && !this.awaited(w, kind)) continue; const spot = this.near(w, f, 1.45); if (!spot) break; w.say = `takes ${many(kind)} off the furnace`; return this.take(w, this.baked(f, kind, { spot }));
    } return null;
  }
  /** Runs one machine: brings what it needs, sets it going, see tend in workers.js, and takes away what it made. */
  run(w) {
    const { halls } = this, h = w.unit; if (!h || !halls.list.includes(h)) return this.no(w, 'the machine is gone. There has to be another one on the contract'); const the = `the ${h.plan.machines[0].name}`; if (!halls.done(h)) return this.no(w, `${the} isn't finished`);
    if (!this.near(w, h, 1.6)) return this.no(w, `nobody can get to ${the}. The building needs an opening in its walls`);
    // What it makes stays on its output: someone else takes it away. The generator that its power comes from is looked after too. gen: the one that needs coal most.
    const { grid: power } = this, gen = power.gensOf(h).filter(g => power.takes(g, g.plan.burns)).sort((a, b) => a.fuel - b.fuel)[0], low = gen ? power.fuelFor(h) : Infinity;
    if (w.hands && gen && w.fuels && w.hands[0] === gen.plan.burns) { const to = this.fuelling(gen, w.hands[0]), spot = this.near(w, gen, to.r); if (spot) return this.bring(w, { x: gen.x, z: gen.z, ...to, spot }); }
    if (w.hands) { const i = this.inputOf(h, w.hands[0]); if (i === undefined) return null; const at = this.stationOf(h, i), spot = this.near(w, at, 0.9), kind = w.hands[0]; return spot && this.bring(w, { ...at, name: the, spot, put: () => this.feed(h, kind) }); }
    const r = this.workers.recipe(h, 0), need = Object.entries(r?.from ?? {}).map(([kind, n]) => ({ kind, have: halls.has(h, 0, kind) / n })).filter(o => o.have < 4 && this.inputOf(h, o.kind) !== undefined).sort((a, b) => a.have - b.have);
    const bring = () => { for (const { kind } of need) { const s = this.source(w, kind, h); if (s) { w.say = `fetches ${many(kind)} for ${the}`; return this.take(w, s); } } return null; };
    const fuel = () => { const s = this.source(w, gen.plan.burns, gen); if (!s) return null; w.fuels = true; w.say = `fetches ${many(gen.plan.burns)} for the generator`; return this.take(w, s); }; w.fuels = false;
    const step = (low < 3 ? fuel() : null) ?? bring() ?? (low < 12 ? fuel() : null); if (step) return step;
    const out = r ? halls.lacks(h, 0, r) : [], lacks = out.map(([kind]) => many(kind)), on = h.work[0].jobs.length > 0, room = r && halls.holds(h, 0, on ? h.work[0].jobs[0] : r.makes, on ? h.work[0].piped[0] ?? 0 : undefined);
    const dark = r && (on || !lacks.length) && halls.dark(h, on ? undefined : r.makes); if (dark) return this.no(w, `${the} has no power, ${dark}`);
    if (room && (on || !lacks.length)) { const spot = this.near(w, h, 1.6); w.say = `watches ${the}`; return [...(apart(h, w.body.pos) > 3.5 ? this.go(w, spot, h, () => {}, 0) : []), { face: { x: h.x, z: h.z }, wait: 2 }]; }
    return this.no(w, !r ? `nobody has chosen what ${the} makes` : !room ? `there is no room left on the output of ${the}` : `there ${isMass(out[0][0]) ? 'is' : 'are'} no ${lacks.join(' or ')} for ${the}`);
  }
  build(w) {
    const kinds = w.hands ? [w.hands[0]] : NEEDS, lacks = new Set(); let any = false, inner = null;      // inner: one in the middle of a big building that is closed already, it is finished from further away when nothing else is left
    const later = s => s.it.type === 'base' && this.markets.waits(s.it) ? 1 : 0;      // a stall comes before the floor of its parking area
    const sites = this.sites.flatMap(kit => kit.list.filter(it => !kit.done(it) && (!kit.far || apart(it, w.bed) < kit.far) && kinds.some(k => kit.takes(it, k))).map(it => ({ kit, it, x: it.x, z: it.z }))).sort((a, b) => later(a) - later(b) || apart(a, w.body.pos) - apart(b, w.body.pos)), found = new Map();
    const give = (s, kind, place) => { w.say = `brings ${many(kind)} to a blueprint`; return this.go(w, place.spot, place.at, () => { while (w.hands && s.kit.list.includes(s.it) && s.kit.takes(s.it, kind)) { s.kit.add(s.it, kind); if (!--w.hands[1]) w.hands = null; } this.workers.grip(w); this.finished(s.kit, s.it); }); };
    for (const s of sites) {
      any = true; for (const kind of kinds) {
        if (!s.kit.takes(s.it, kind)) continue;
        if (w.hands) { const place = this.at(w, s); if (place) return give(s, kind, place); inner ??= s; continue; }
        if (!found.has(kind)) found.set(kind, this.source(w, kind)); const from = found.get(kind); if (!from) { if (baseOf(kind) === kind) lacks.add(kind === 'tank' && s.kit.takes(s.it, 'minitank') ? 'fuel tanks' : kind === 'engine' && s.kit.takes(s.it, 'engine2') ? 'engines' : many(kind)); continue; } w.say = `fetches ${many(kind)}`; return this.take(w, from);
      }
    }
    if (inner) { const place = this.at(w, inner, [4.2, 5, 6, 7.5, 9, 11]); if (place) return give(inner, w.hands[0], place); }
    return this.no(w, any ? `there are no ${[...lacks].slice(0, 2).join(' or ')}` : 'there are no blueprints');
  }
  /** Picks up the closest thing that has somewhere to go. Where it goes is decided with it in the hands, see bring: the closest place from there. */
  gather(w) {
    const { pos } = w.body, kinds = (w.items ?? GATHER).flatMap(k => [k, ...(ALONG[k]?.kinds ?? [])]), wild = kinds.filter(k => k === 'stick' || k === 'stone'), all = this.lying(o => kinds.includes(o.kind)), cx = Math.floor(pos.x / SQUARE), cz = Math.floor(pos.z / SQUARE), far = w.wild ?? 1;
    for (let i = -far; i <= far; i++) for (let j = -far; j <= far; j++) for (const o of itemsOf(cx + i, cz + j)) if (wild.includes(o.kind) && !this.items.taken.has(o.id)) all.push(o);
    for (const b of this.bunkers.list) if (b.pile && b.n && kinds.includes(b.kind) && !this.workers.kept(b) && this.mines.fronts(b)) all.push({ kind: b.kind, heap: b, x: b.x, z: b.z });      // what was mined. Heaps elsewhere stay as they are
    const picks = !!w.items?.includes('berries'); if (picks) all.push(...this.shrubs(w, Math.min(far, BUSHES)));      // only when berries are chosen, not for everything
    const step = this.haul(w, all) ?? this.unload(w, this.furnaces.list, kind => kinds.includes(kind)); if (step) { w.wild = null; return step; }
    const seek = [...wild, ...(picks ? ['berries'] : [])]; if (far < (wild.length ? SQUARES : BUSHES) && seek.some(kind => this.dest(w, kind))) { w.wild = far + 1; w.say = `looks for ${seek.map(many).join(' and ')}`; return [{ wait: 0.05 }]; }      // further away the next time
    w.wild = null; return this.no(w, all.length ? 'there is no room in a crate or machine, or on a pallet or vehicle' : w.items ? `there ${['stone', 'ore', 'coal', 'wool', 'meat'].includes(w.items[0]) ? 'is' : 'are'} no ${w.items.map(k => gathered(k).replace(' and ', ' or ')).join(' or ')} to pick up` : 'there is nothing left to pick up');
  }
  // ---------- supplying ----------
  /** Everything that burns or uses coal: { o, full, room, way(kind) }. o: what it is, full: from 0 to 1, room: how many pieces it still takes, way: how it is brought there, or null when nobody can get to it. */
  coalSpots(w) {
    const out = [], { grid, furnaces, halls } = this;
    for (const g of grid.list) if (grid.done(g) && g.plan.burns === 'coal') out.push({ o: g, x: g.x, z: g.z, full: g.fuel / g.plan.most, room: g.plan.most - g.fuel, way: () => { const to = this.fuelling(g, 'coal'), spot = this.near(w, g, to.r); return spot && { x: g.x, z: g.z, ...to, spot }; } });
    // A furnace takes coal that lies beside it by itself.
    for (const f of furnaces.list) if (furnaces.done(f) && !furnaces.coalBy(f)) out.push({ o: f, x: f.x, z: f.z, full: furnaces.bars(f) / ROOM, room: Math.floor((ROOM - furnaces.bars(f)) / 8), way: () => { const spot = this.near(w, f, 1.45); return spot && { x: f.x, z: f.z, name: 'the furnace', spot, put: () => { if (!furnaces.list.includes(f) || !furnaces.takes(f, 'coal')) return false; furnaces.add(f, 'coal'); return true; } }; } });
    for (const h of halls.list) if (h.plan.unit && halls.done(h) && this.workers.recipe(h, 0)?.from.coal) {
      const n = halls.has(h, 0, 'coal'), i = this.inputOf(h, 'coal'); if (i === undefined) continue; const at = this.stationOf(h, i);
      out.push({ o: h, x: h.x, z: h.z, full: n / HEAP, room: HEAP - n, way: () => { const spot = this.near(w, at, 0.9); return spot && { ...at, name: `the ${h.plan.machines[0].name}`, spot, put: () => this.feed(h, 'coal') }; } });
    }
    return out;
  }
  /** Every home where workers live, in the same way. Food goes into a crate that belongs to it, or else on the floor inside. A trailer home needs the crate on its drawbar. */
  foodSpots(w) {
    const { workers } = this, homes = new Map(); for (const o of workers.list) if (!o.coming && !o.seat) { const key = o.bed.trailer ?? this.houses.homeAt(o.bed.x, o.bed.z); if (key) { if (!homes.has(key)) homes.set(key, []); homes.get(key).push(o); } }
    return [...this.dinerSpots(w), ...homes].map(([home, all]) => {
      if (!all) return home; const [one] = all, meals = workers.larder(one).reduce((n, c) => n + c.n / MEAL[c.kind], 0), need = DAYS * all.length;
      return { o: home, x: one.bed.x, z: one.bed.z, full: meals / need, short: need - meals, name: `the home of ${all.map(o => o.name).join(' and ')}`, trailer: !!one.bed.trailer, way: kind => one.bed.trailer ? this.shelf(w, one, kind) : this.pantryWay(w, one, home, kind) };
    });
  }
  /** Every restaurant with workers who eat there. With a cook it takes raw food too, which gives more meals. */
  dinerSpots(w) {
    const { workers } = this, { diners } = workers; if (!diners) return []; return diners.kitchens.filter(r => r.open).flatMap(r => {
      const n = workers.list.filter(o => o.seat?.r === r).length; if (!n) return []; const cook = workers.list.some(o => o.job === 'cook' && this.kitchenOf(o) === r), { n: ready, raw } = diners.meals(r), meals = ready + (cook ? raw : 0), need = DAYS * n;
      return [[{ o: r, x: r.x, z: r.z, full: meals / need, short: need - meals, raw: cook, name: 'the restaurant', diner: true, way: kind => this.larderWay(w, r, kind) }, null]];
    });
  }
  /** Into a crate of a restaurant, or onto its marked place, where forty loose pieces fit. */
  larderWay(w, r, kind) {
    const { items } = this, { diners } = this.workers, name = 'the restaurant', has = o => inCrate(o.kind).n ? 0 : 1;
    for (const o of items.loose.filter(o => packed(o.kind, kind) && diners.over(o) === r && o.y < 1.8).sort((a, b) => has(a) - has(b) || apart(a, w.body.pos) - apart(b, w.body.pos))) { const spot = this.near(w, o, 0.8, undefined, true); if (spot) return { x: o.x, z: o.z, spot, name, put: () => { const full = items.loose.includes(o) && packed(o.kind, kind); if (!full) return false; o.kind = full; items.stale = true; return true; } }; }
    const c = diners.corner(r); if (items.loose.filter(o => Math.abs(o.x - c.x) < 1 && Math.abs(o.z - c.z) < 1).length >= 40) return null; const spot = this.near(w, c, 1.2, undefined, true);
    return spot && { ...c, spot, name, put: () => { const x = c.x + (Math.random() - 0.5) * 1.4, z = c.z + (Math.random() - 0.5) * 1.4; items.put({ kind, x, z, y: groundAt(x, z), turn: Math.random() * 6 }); return true; } };
  }
  // ---------- cooking ----------
  /** The restaurant someone cooks in: the closest one to their home that no other cook has, by the order in which they came. */
  kitchenOf(w) { const { workers } = this, free = new Set(workers.diners.kitchens.filter(r => r.open)); for (const o of workers.list) { if (o.job !== 'cook') continue; const r = closest([...free], o.bed); if (o === w) return r; free.delete(r); } return null; }
  /** Raw food from the restaurant onto the stove, and plates on the counter, as long as there aren't enough. */
  cook(w) {
    const { workers } = this, { diners } = workers, r = this.kitchenOf(w); if (!r) { if (w.hands) return null; return this.no(w, diners.kitchens.some(r => r.open) ? 'someone else cooks in every restaurant' : diners.kitchens.length ? "the restaurant isn't finished" : 'there is no restaurant yet'); }
    const eaters = workers.list.filter(o => o.seat?.r === r).length, want = Math.min(PLATES, Math.max(8, eaters * 2)), { spot, at } = diners.stove(r), serve = diners.hatch(r);
    if (w.hands) { if (!RAW[w.hands[0]]) return null; w.claim = [r]; w.say = 'cooks'; return [...this.go(w, spot, at, () => { r.heat = 6.5; }), { face: { ...at }, wait: 6 }, { goal: serve.spot }, { x: serve.spot.x, z: serve.spot.z }, { face: { ...serve.at }, wait: 0.5, then: () => { if (!w.hands || !diners.list.includes(r)) return; diners.cooked(r, w.hands[1]); w.hands = null; workers.grip(w); } }]; }
    if (r.plates > PLATES - 2 * OF || r.plates >= want) return this.no(w, 'there are enough plates ready for now');
    const raw = diners.store(r).filter(s => s.raw).sort((a, b) => apart(a, spot) - apart(b, spot)); if (!raw.length) return this.no(w, 'there is no raw meat, eggs or potatoes in the restaurant');
    for (const s of raw) { const by = this.near(w, s, 0.8, undefined, true); if (!by) continue; w.claim = [r]; w.say = 'fetches food for the kitchen'; return this.go(w, by, s, () => { const all = diners.store(r).filter(o => o.kind === s.kind).sort((a, b) => apart(a, s) - apart(b, s)); let n = 0; for (const o of all) for (let i = 0; i < o.n && n < 2 && o.take(); i++) n++; if (n) w.hands = [s.kind, n]; else w.steps = []; workers.grip(w); }); }
    return this.no(w, 'nobody can get to the raw food in the restaurant');
  }
  /** Into the crate on the drawbar of a trailer home, or null. */
  shelf(w, { bed: { trailer: t }, name }, kind) {
    const kit = this.loads.find(kit => kit.list.includes(t)), o = kit && !this.moves(kit, t) && t.load.find(o => packed(o.kind, kind)); if (!o) return null;
    const p = kit.place(t, o.x, o.z + kit.topOf(t).mid), spot = this.near(w, p, 1.2); return spot && { ...p, spot, name: `the home of ${name}`, put: () => { const full = t.load.includes(o) && !this.moves(kit, t) && apart(kit.place(t, o.x, o.z + kit.topOf(t).mid), p) < 0.5 && packed(o.kind, kind); if (!full) return false; kit.turnInto(t, o, full); return true; } };
  }
  /** Into a crate of a house, onto a heap in it or on its floor. Inside, bed says that the way leads through the door. */
  pantryWay(w, { bed, name }, room, kind) {
    const { items, bunkers, workers } = this, to = `the home of ${name}`, inside = p => this.houses.homeAt(p.x, p.z) === room, has = o => inCrate(o.kind).n ? 0 : 1;
    for (const o of items.loose.filter(o => packed(o.kind, kind) && workers.belongs(room, o)).sort((a, b) => has(a) - has(b) || apart(a, w.body.pos) - apart(b, w.body.pos))) {
      const spot = inside(o) ? this.nearIn(o, room, 0.75) : this.near(w, o, 0.8); if (!spot) continue;
      return { x: o.x, z: o.z, spot, name: to, bed: inside(o) ? bed : null, put: () => { const full = items.loose.includes(o) && packed(o.kind, kind); if (!full) return false; o.kind = full; items.stale = true; return true; } };
    }
    for (const b of bunkers.list) if (b.pile && b.kind === kind && inside(b) && bunkers.fits(b, kind)) { const spot = this.nearIn(b, room, bunkers.wide(b) + 0.4); if (spot) return { x: b.x, z: b.z, spot, name: to, bed, put: () => { if (!bunkers.list.includes(b) || !bunkers.fits(b, kind)) return false; bunkers.put(b, kind); return true; } }; }
    const side = workers.bedside(bed), at = this.floorAt(room, side, kind); return at && { ...at, spot: side, name: to, bed, put: () => { items.put({ kind, x: at.x + (Math.random() - 0.5) * 0.3, z: at.z + (Math.random() - 0.5) * 0.3, y: groundAt(at.x, at.z), turn: Math.random() * 6 }); return true; } };
  }
  /** Where someone stands in a room to reach a place there, or null. */
  nearIn(t, room, r) {
    const all = obstaclesAt(t.x, t.z).filter(o => (o.low ?? 0) < 1.6 && (o.top ?? 9) > 0.35); for (const far of [r, r + 0.3, r + 0.6]) for (let i = 0; i < 16; i++) { const x = t.x + Math.sin(i * Math.PI / 8) * far, z = t.z + Math.cos(i * Math.PI / 8) * far; if (this.houses.homeAt(x, z) === room && !all.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 0.25)) return { x, z }; } return null;
  }
  /** A free place on the floor of a room, an arm's length from where someone stands: beside food of that kind when some lies there. */
  floorAt(room, side, kind) {
    const { houses, items } = this, all = obstaclesAt(side.x, side.z).filter(o => (o.low ?? 0) < 1.6 && (o.top ?? 9) > 0.35), lying = items.loose.filter(o => apart(o, side) < 2), in_ = (x, z) => houses.homeAt(x, z) === room; let best = null, least = Infinity;
    for (const far of [0.55, 0.75, 0.35]) for (let i = 0; i < 16; i++) {
      const x = side.x + Math.sin(i * Math.PI / 8) * far, z = side.z + Math.cos(i * Math.PI / 8) * far; if (![[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].every(([a, b]) => in_(x + a, z + b)) || all.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 0.15) || lying.some(o => !MEAL[o.kind] && Math.hypot(o.x - x, o.z - z) < 0.4)) continue;
      const cost = far - lying.filter(o => o.kind === kind && Math.hypot(o.x - x, o.z - z) < 0.3).length; if (cost < least) { least = cost; best = { x, z }; }
    }
    return best;
  }
  /** Steps to where something is supplied, through the door when that is in a house. */
  deliver(w, to) {
    if (!to.bed) return this.bring(w, to); const [kind] = w.hands; w.say = `carries ${many(kind)} to ${to.name}`; const { workers } = this, out = workers.outOfHome(to.bed, to.spot), doors = out.findLast(p => p.shut), into = out.filter(p => !p.shut).reverse().map(p => ({ ...p })), act = { face: { x: to.x, z: to.z }, wait: 0.5, then: () => { while (w.hands && to.put()) if (!--w.hands[1]) w.hands = null; workers.grip(w); } };
    return [{ goal: into.find(p => p.x !== undefined) }, ...into, ...(doors ? [{ ...doors }] : []), act, ...out];
  }
  /** Brings coal to whatever runs out of it and food to the homes of the workers: first where the least is left, and then the closest. */
  supply(w) {
    const { pos } = w.body, taken = this.taken(w), coal = w.supplies !== 'food', food = w.supplies !== 'coal', level = t => t.full < 0.2 ? 0 : t.full < 0.5 ? 1 : 2, sorted = all => all.sort((a, b) => level(a) - level(b) || apart(a, pos) - apart(b, pos)), claim = (steps, t) => { if (steps) w.claim = [...(w.claim ?? []), t.o]; return steps; };
    if (w.hands) {
      const [kind] = w.hands, all = kind === 'coal' ? this.coalSpots(w).filter(t => t.room > 0) : MEAL[kind] || RAW[kind] ? this.foodSpots(w).filter(t => t.short > 0.01 && (MEAL[kind] || t.raw)) : [];
      for (const t of sorted(all.filter(t => !taken.has(t.o)))) { const to = t.way(kind); if (to) return claim(this.deliver(w, to), t); } return null;
    }
    const spots = [...(coal ? this.coalSpots(w).filter(t => t.room >= 2) : []), ...(food ? this.foodSpots(w).filter(t => t.short >= 0.5) : [])], found = new Map(), lacks = new Set(); let shut = null;
    // Coal that lies beside a furnace or a generator is where it belongs.
    const kept = o => this.furnaces.list.some(f => apart(o, f) < 2.6) || this.grid.list.some(g => g.plan.burns === 'coal' && this.grid.crate(g) === o), from = kind => { if (!found.has(kind)) found.set(kind, this.source(w, kind, pos, kind === 'coal' ? kept : null)); return found.get(kind); };
    // Berries straight from a bush, when it is closer than any food, or when there is no other food: then further and further away.
    const bush = d => { const far = d < Infinity ? 1 : w.wild ?? 1, b = this.shrubs(w, far).sort((a, b) => apart(a, pos) - apart(b, pos)).slice(0, 5).find(b => apart(b, pos) < d && (b.spot = this.near(w, b, 0.95))); if (b || d < Infinity || far >= BUSHES) { w.wild = null; return b ?? null; } w.wild = far + 1; return undefined; };
    for (const t of sorted(spots.filter(t => !taken.has(t.o)))) {
      if (t.short && t.way('berries')) { const d = Math.min(...Object.keys(MEAL).map(k => from(k)?.d ?? Infinity)), b = bush(d); if (b === undefined) { w.say = 'looks for berries'; return [{ wait: 0.05 }]; } if (b) return claim(this.strip(w, b, b.spot), t); }
      const all = (t.short ? [...Object.keys(MEAL), ...(t.raw ? Object.keys(RAW) : [])] : ['coal']).map(from).filter(Boolean).sort((a, b) => a.d - b.d); if (!all.length) { lacks.add(t.short ? 'food' : 'coal'); continue; }
      const s = all.find(s => t.way(s.kind)); if (!s) { shut ??= t.diner ? 'the restaurant needs a crate with room in it' : t.trailer ? `${t.name} needs a crate with room on its drawbar` : `nobody can get to ${t.name ?? 'a place that needs coal'}`; continue; }
      w.say = `fetches ${many(s.kind)}`; return claim(this.take(w, s, Math.min(trip(s.kind), t.short ? Math.max(1, Math.ceil(t.short * (MEAL[s.kind] ?? 1 / OF) - 0.01)) : t.room)), t);
    }
    if (lacks.size) return this.no(w, [lacks.has('coal') && 'there is no coal to bring', lacks.has('food') && 'there are no ripe berries, carrots or cooked food to bring'].filter(Boolean).join(', and ') + (lacks.has('coal') && this.silos.list.some(s => s.n && s.kind === 'coal') ? '. Bring some coal from the silo with a tipper' : ''));
    return this.no(w, shut ?? (spots.length ? 'someone else brings what is needed' : `there is enough ${coal && food ? 'coal and food' : coal ? 'coal' : 'food'} everywhere`));
  }
  // ---------- livestock ----------
  /** How many others are on the way with something for a trough. */
  coming(w, key) { return this.workers.list.filter(o => o !== w && o.where === 'field' && o.claim?.includes(key)).length; }
  /** The animals that look for food and water by themselves, each with its kind, what it eats and how far away it smells that. */
  *herd() { for (const [kit, eats, far] of this.herds) for (const s of kit.list) if (!s.comes && !s.cart && kit.ridden !== s) yield { kit, s, eats, far, free: p => !kit.pens?.crosses(s, p) || !!kit.housed?.(s, p) }; }
  /** The water troughs with animals around that need more than is in them. One with a tap is left to the player and their hose. dry: how many animals have no trough close by. */
  springs(w) {
    const need = new Map(); let dry = 0; for (const { s, free } of this.herd()) { const p = this.troughs.near(s, SMELLS, free, t => t.kind === 'water'); if (p) need.set(p.it, (need.get(p.it) ?? 0) + LITRES); else dry++; }
    const all = []; for (const [t, n] of need) { const key = `water${t.x},${t.z}`, want = Math.min(LITRES_IN, n), short = want - t.water - this.coming(w, key) * PAIL; if (short > 0 && !t.taps.length && !this.piped?.(t)) all.push({ t, key, short, full: t.water / want }); }
    return { all, dry };
  }
  /** What the feeding troughs lack that workers may fill: RATION of each crop. eaten: an animal that finds its food there eats that kind. */
  mangers(w) {
    const eaten = new Set(); for (const { s, eats, far, free } of this.herd()) { const p = this.troughs.near(s, far, free, t => t.kind === 'food' && !t.mine); if (p) eaten.add(`${eats}${p.it.x},${p.it.z}`); }
    const out = []; for (const t of this.troughs.list) if (t.kind === 'food' && !t.mine) for (const kind of MIXED) { const key = `${kind}${t.x},${t.z}`, has = t.food[kind] ?? 0, short = RATION - has - this.coming(w, key) * 2; if (short > 0 && this.troughs.fits(t, kind)) out.push({ t, key, kind, short, full: has / RATION, eaten: eaten.has(key) }); }
    return out;
  }
  /** The bucket someone uses: the one they put down, or one in or beside their home. */
  pail(w) {
    const { bed } = w, taken = this.taken(w), room = !bed.trailer && this.houses.homeAt(bed.x, bed.z), home = o => bed.trailer ? bed.trailer.distance(o) < 3 : !!room && room.tiles.some(t => Math.abs(t.x - o.x) < 4 && Math.abs(t.z - o.z) < 4);
    const all = this.items.loose.filter(o => isPail(o.kind) && !taken.has(o) && o.y < 1.6 && [null, room || null].includes(this.houses.homeAt(o.x, o.z) || null) && (o.by === w.name || home(o))); return all.find(o => o.by === w.name) ?? closest(all, w.body.pos);
  }
  /** Steps to a place outside or in their own home, and out of there again. */
  reach(w, at, then) {
    const room = this.houses.homeAt(at.x, at.z); if (!room) { const spot = this.near(w, at, 0.6); return spot && this.go(w, spot, at, then); }
    const s = this.nearIn(at, room, 0.55); if (!s) return null; const out = this.workers.outOfHome(w.bed, s), doors = out.findLast(p => p.shut), into = out.filter(p => !p.shut).reverse().map(p => ({ ...p }));
    return [{ goal: into.find(p => p.x !== undefined) }, ...into, ...(doors ? [{ ...doors }] : []), { face: { x: at.x, z: at.z }, wait: 0.4, then }, ...out];
  }
  /** Puts the bucket back where it was, or down right here when that is not possible. */
  shelve(w) {
    const lay = at => { if (!w.hands) return; w.body.land = 0.6; this.items.put({ kind: w.hands[0], x: at.x, z: at.z, y: groundAt(at.x, at.z), turn: 0, by: w.name }); w.hands = null; w.shelf = null; this.workers.grip(w); }, at = w.shelf, steps = at && this.reach(w, at, () => lay(at));
    if (steps) { w.say = 'brings the bucket back'; return steps; } return [{ wait: 0.3, then: () => { const { pos, facing } = w.body; lay({ x: pos.x + Math.sin(facing) * 0.5, z: pos.z + Math.cos(facing) * 0.5 }); } }];
  }
  /** Steps with the bucket: to the closest well, or to the trough that has the least. */
  water(w, all) {
    const [kind] = w.hands, { pos } = w.body, best = all.sort((a, b) => (a.full < 0.3 ? 0 : 1) - (b.full < 0.3 ? 0 : 1) || apart(a.t, pos) - apart(b.t, pos)), hold = kind => { w.hands = [kind, 1]; this.workers.grip(w); };
    for (const { t, key } of best) {
      if (kind === 'bucket') {
        for (const o of this.wells.list.filter(o => this.wells.done(o)).sort((a, b) => apart(a, pos) + apart(a, t) - apart(b, pos) - apart(b, t))) { const spot = this.near(w, o, 1.3); if (!spot) continue; w.claim = [key]; w.say = 'fetches water'; return this.go(w, spot, o, () => { if (!this.wells.list.includes(o) || !w.hands) return; w.body.land = 1; hold('waterbucket'); }, 0.8); } continue;
      }
      const spot = this.near(w, t, 0.9); if (!spot) continue; w.claim = [key]; w.say = 'carries water to the trough';
      return this.go(w, spot, t, () => { if (!this.troughs.list.includes(t) || !w.hands || t.water >= LITRES_IN) return; w.body.land = 0.8; this.troughs.pour(t, PAIL); hold('bucket'); }, 0.6);
    }
    return null;
  }
  /** What is missing to look after the animals, as a list of sentences. */
  missing(w, { all, dry } = this.springs(w), food = this.mangers(w), from = {}) {
    const out = [], ripe = this.sheep.list.some(s => this.sheep.ready(s) && !s.comes), sum = kinds => kinds.length > 1 ? `${kinds.slice(0, -1).join(', ')} and ${kinds.at(-1)}` : kinds[0];
    if (all.length) { if (!this.wells.list.some(o => this.wells.done(o))) out.push('there is no well for water'); else if (!isPail(w.hands?.[0]) && !this.pail(w)) out.push('there is no bucket in or beside the house for water'); }
    if (dry) out.push(`${dry === 1 ? 'one animal has' : `${dry} animals have`} no water trough close by`);
    const none = [...new Set(food.filter(f => f.eaten && f.full < 0.3).map(f => f.kind))].filter(k => !(from[k] ??= this.source(w, k) ?? 0)); if (none.length) out.push(`there ${none.length === 1 && isMass(none[0]) ? 'is' : 'are'} no ${sum(none.map(many))} for the feeding trough`);
    if (ripe && baseOf(w.tool?.kind) !== 'shears' && !this.toolAt(w.bed, 'shears')) out.push(this.racksOf(w.bed).length ? 'there are no shears on the rack at home' : 'there is no tool rack at home for shears'); return out;
  }
  /** Looks after the animals: water first, since they die without it, then food, and then the sheep whose wool has grown back. */
  stock(w) {
    const { pos } = w.body, springs = this.springs(w);
    if (w.hands) {
      const [kind] = w.hands; if (isPail(kind)) return this.water(w, springs.all);
      for (const { t, key } of this.mangers(w).filter(f => f.kind === kind).sort((a, b) => a.full - b.full || apart(a.t, pos) - apart(b.t, pos))) { const spot = this.near(w, t, 0.9); if (!spot) continue; const steps = this.bring(w, { x: t.x, z: t.z, spot, name: 'the feeding trough', put: () => { if (!this.troughs.list.includes(t) || !this.troughs.fits(t, kind)) return false; this.troughs.put(t, kind); return true; } }); w.claim = [key]; return steps; }
      return null;
    }
    if (springs.all.length && this.wells.list.some(o => this.wells.done(o))) {
      const o = this.pail(w), steps = o && this.reach(w, o, () => { if (!this.items.loose.includes(o)) { w.steps = []; return; } w.body.land = 0.6; w.shelf = this.houses.homeAt(o.x, o.z) || !w.shelf ? { x: o.x, z: o.z } : w.shelf; this.items.forget(o); w.claim = []; w.hands = [o.kind, 1]; this.workers.grip(w); }); if (steps) { w.claim = [o]; w.say = 'gets the bucket'; return steps; }
    }
    const food = this.mangers(w), from = {}, level = f => f.full < 0.2 ? 0 : f.full < 0.6 ? 1 : 2;
    for (const f of food.sort((a, b) => level(a) - level(b) || apart(a.t, pos) - apart(b.t, pos))) { const s = from[f.kind] ??= this.source(w, f.kind) ?? 0; if (!s) continue; w.say = `fetches ${many(f.kind)}`; const steps = this.take(w, s, Math.min(trip(f.kind), f.short)); w.claim.push(f.key); return steps; }
    const taken = this.taken(w), { sheep } = this;
    for (const s of sheep.list.filter(s => sheep.ready(s) && !s.comes && !taken.has(s)).sort((a, b) => apart(a, pos) - apart(b, pos))) {
      const spot = this.near(w, s, 0.9); if (!spot) continue; if (baseOf(w.tool?.kind) !== 'shears') { const best = this.toolAt(w.bed, 'shears'); if (!best) break; return this.fetch(w, best, { tool: 'shears' }); }
      w.claim = [s]; w.say = 'shears a sheep'; const at = { x: s.x, z: s.z };
      return [...this.go(w, spot, at, () => { if (!sheep.list.includes(s) || !sheep.ready(s) || s.comes || apart(s, pos) > 2) { w.steps = []; return; } Object.assign(at, { x: s.x, z: s.z }); w.steps[0].face = at; s.goal = null; s.v = 0; s.wait = 3; }, 0.1), this.blows(at, () => { if (sheep.list.includes(s) && sheep.ready(s) && apart(s, pos) < 2.3) this.clip(s, pos); return false; })];
    }
    const no = this.missing(w, springs, food, from); return this.no(w, no.length ? no.join(', and ') : [...this.herd()].length ? 'there is nothing to do for the animals right now' : 'there are no animals to look after, or they follow you');
  }
  no(w, why) { w.why = why; return null; }
  /** The steps to get the tool first, null when it is in the hand, or [] when there is none. */
  tool(w) {
    const { tool } = JOBS[w.job]; if (!tool || w.tool) return null;
    const best = this.toolAt(w.bed, tool); return best ? this.fetch(w, best) : [];
  }
  /** Puts the tool down on the ground. */
  lose(w) { if (w.tool) this.items.put({ kind: w.tool.kind, x: w.body.pos.x, z: w.body.pos.z, turn: 1, ...(w.tool.wear && { wear: w.tool.wear }) }); w.tool = null; this.workers.grip(w); }

  // ---------- the day ----------
  /** The next steps of someone at work, or null when there is nothing to do. */
  next(w) {
    w.claim = []; w.why = null; const { tool } = JOBS[w.job];
    if (tool && !this.toolAt(w.bed, tool) && baseOf(w.tool?.kind) !== tool && !this.laid(w)) return this.no(w, this.racksOf(w.bed).length ? `there is no ${tool} on the rack at home` : `there is no tool rack at home for ${tool === 'axe' ? 'an' : 'a'} ${tool}`);
    if (w.hands && w.job === 'wood') { this.workers.empty(w); return [{ wait: 0.3 }]; }
    if (w.hands) {
      const own = w.job === 'build' || w.job === 'plant' || w.job === 'farm' || w.job === 'saw' || w.job === 'melt' || w.job === 'run' || w.job === 'supply' || w.job === 'stock' || w.job === 'cook' ? this[w.job](w) : null; if (own?.length && w.say) return own;
      const steps = this.bring(w); if (steps) return steps; const truck = this.awaited(w, w.hands[0]); if (truck) { w.say = `waits for the ${truck} to stop`; return [{ wait: 0.5 }]; } this.workers.empty(w); return [{ wait: 0.5 }];
    }
    if (w.tool && baseOf(w.tool.kind) !== tool && !(w.job === 'stock' && baseOf(w.tool.kind) === 'shears')) { const back = this.hang(w); if (back) return back; this.lose(w); }
    const steps = this[w.job](w); return steps?.length ? steps : (steps && this.no(w, `there is no ${tool} on the rack at home`), null);
  }
  /** Decides what someone with a job outside does. on: whether it is time to work, day: whether they are up. */
  think(w, on, day) {
    const { workers } = this; if (w.hall) { if (w.hands) workers.empty(w); if (w.where === 'hall') return workers.leave(w, true); w.hall = null; }
    if (w.where === 'home' && w.bed.trailer) {      // in a trailer home they sit inside until there is something to do
      if (!on || w.held) return; const steps = this.next(w); if (!steps) { w.thought = 4; return; } if (steps.every(s => s.wait && s.x === undefined && !s.then)) { w.steps = steps; return; }
      w.where = w.to = 'field'; w.steps = [...workers.outOfHome(w.bed), ...steps]; workers.grip(w); return;
    }
    if (w.where === 'home') { if (day && !w.home.problem) workers.toPorch(w); return; }
    if (w.where === 'porch') {
      if (!day || w.home.problem) return workers.toHome(w); if (!on) return; const steps = this.next(w); if (!steps) { w.thought = 4; return; }
      w.where = w.to = 'field'; w.spot = null; w.steps = steps; workers.grip(w); return;
    }
    if (w.where === 'out') return workers.toHome(w);
    if (on) { const steps = this.next(w); if (steps) { w.steps = steps; return; } }
    this.stop(w);
  }
  /** Work is over: what is carried goes where it belongs, the tool goes back, and then home. */
  stop(w) {
    const { workers } = this; w.claim = []; w.search = w.wild = null; if (w.hands) { const steps = this.bring(w); if (steps && !w.last) { w.last = true; w.steps = steps; return; } workers.empty(w); } w.last = false;
    if (w.tool) { const steps = this.hang(w); if (steps) { w.steps = steps; return; } }
    if (workers.supper(w)) return workers.grip(w); w.to = 'porch'; workers.toPorch(w); workers.grip(w);
  }
}
