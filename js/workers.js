// People who live in the homes the player builds. When one is ready someone comes walking from far away, moves in and waits in front of the house
// until the player tells them what to do. From nine until five they work in a factory close by, and they are up from seven until nine in the
// evening. What they do outside a factory is in jobs.js. At work they carry what the machines need from the bays to the tables, set the machines going again on what they made last, and
// bring what is finished to the bays.
import { groundAt, obstaclesAt } from './world.js';
import { MOVE, Player } from './player.js';
import { besideBed, LYING } from './beds.js';
import { baseOf, highOf, inCrate, isBoth, PLANKS, unpacked } from './items.js';
import { Way } from './ways.js';
import { DROPS, JOBS } from './jobs.js';

/** What someone can be told to do, by the words they are saved with: all of the work in a factory, or one half of it. */
export const WORK = { all: 'does all the work', feed: 'brings materials to the machines', clear: 'puts away what is finished' };
const LEG = 120, COME = 110;      // from how far away someone comes, in metres. LEG: how much of a long way is planned at once
export const PAY = 10, OWED = 10, FROM = 9 * 60, UNTIL = 17 * 60, UP = 7 * 60, BED = 21 * 60, EXTRA = 20, LATE = 21 * 60;      // EXTRA: what overtime costs, from UNTIL to LATE. PAY: what someone earns for a day of work, in euros. OWED: how many days someone works without being paid, before they stop. FROM, UNTIL: when they work. UP, BED: when they get up and go to sleep
// The names go through the alphabet, one for each letter and then another one for each, so that the player can tell who came when.
// Whoever worked eats after work, from a crate at their home or from the floor inside. Without food they don't work for REST days, and then not before they had breakfast.
/** MEAL: how many of a kind are a meal, DINNER: until when someone waits for theirs. */
export const MEAL = { berries: 4, carrot: 2, baked: 1, friedegg: 1, cooked: 1 }, DINNER = 22 * 60, REST = 3, FRIGHT = 90;      // FRIGHT: for how many minutes someone who saw a bear stays at home

const ASIDE = 3.8;      // how far from the front door a crate still belongs to the house, which is all of a porch
const NAMES = ['Ada', 'Ben', 'Clara', 'Dan', 'Emma', 'Finn', 'Greta', 'Hugo', 'Iris', 'Jack', 'Kate', 'Leo', 'Mia', 'Nick', 'Olga', 'Paul', 'Quinn', 'Rosa', 'Simon', 'Tina', 'Umar', 'Vera', 'Walter', 'Xenia', 'Yuri', 'Zoe',
  'Adam', 'Bella', 'Carl', 'Dora', 'Erik', 'Fiona', 'George', 'Helen', 'Ivan', 'Julia', 'Kurt', 'Lena', 'Marco', 'Nina', 'Oscar', 'Petra', 'Quentin', 'Rita', 'Stefan', 'Tom', 'Ursula', 'Victor', 'Wanda', 'Xander', 'Yara', 'Zack'];
const nameAt = i => NAMES[i] ?? `Worker ${i + 1}`, placeOf = name => { const i = NAMES.indexOf(name); return i < 0 ? /^Worker \d+$/.test(name) ? +name.slice(7) - 1 : -1 : i; };      // a name's place in the row, or -1 for one that isn't in it
const COATS = ['#3f6f8f', '#5d7a3f', '#8a5a9a', '#c07a2c', '#3d8279', '#9a4a5a'];
const TRIP = { iron: 2, plank: PLANKS }, WALK = 3.2, GATE = 5.25, AISLE = 14.7;      // TRIP: how many are carried at once, one if left out. WALK: where the walkways of a factory are. GATE and AISLE: the way in, past the bays

const world = (h, x, z) => ({ x: h.x + Math.cos(h.turn) * x + Math.sin(h.turn) * z, z: h.z - Math.sin(h.turn) * x + Math.cos(h.turn) * z });
const own = (h, p) => { const dx = p.x - h.x, dz = p.z - h.z; return { x: dx * Math.cos(h.turn) - dz * Math.sin(h.turn), z: dx * Math.sin(h.turn) + dz * Math.cos(h.turn) }; };
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Whether someone can stand at a place outside. */
const clear = (x, z) => !obstaclesAt(x, z).some(o => !o.cart && (o.low ?? 0) < 1.6 && (o.top ?? 9) > 0.35 && Math.hypot(o.x - x, o.z - z) < o.r + 0.4);

export class Workers {
  /** drop(kind, at): puts something on the ground. news(text): tells the player. */
  constructor(scene, { beds, trailers, houses, halls, drop, news, announce = news }) { Object.assign(this, { scene, beds, trailers, houses, halls, drop, news, announce }); this.serve = 0; this.served = null; this.list = []; this.look = 0; this.jobs = null; }      // jobs: see jobs.js
  /** All beds there are, those in trailer homes too, and whether one is finished. */
  get berths() { return [...this.beds.list, ...this.trailers.list.filter(t => t.berth).map(t => t.berth)]; }
  ready(bed) { return bed.trailer ? bed.trailer.done : this.beds.done(bed); }
  /** Everyone who is in the beds of a loaded game. Whoever should be at work is there already. */
  reset(minutes) {
    this.served = null;
    for (const w of this.list) w.body.object.removeFromParent(); this.list = [];
    for (const bed of this.berths) if (bed.hired) { const w = this.make(bed); if (w.coming) continue; const on = this.shift(minutes, w) && this.willing(w, minutes) && this.fit(w, minutes) && WORK[w.job] && w.hall && this.homeOf(bed).hires; if (on || w.hands && w.hall) this.arrive(w); }
  }
  make(bed) {
    const { name, coat, at, hands = null, shelf = null, job = 'all', paid = true, from, tool = null, out, owed = 0, day = -1, over = 0, extra = -1, late = -1, items: chosen = null, sorts = 1, supplies = null, unit = null, fed = day, hunger = -1, phone = false, mail = [] } = bed.hired, items = chosen && sorts < 3 ? [...new Set(chosen.flatMap(k => k === 'plank' ? ['log'] : (k === 'wheat' || k === 'wool') && sorts < 2 ? ['wheat', ...DROPS] : k === 'egg' ? DROPS : [k]))] : chosen, body = new Player(bed.x, bed.z, { coat: COATS[coat % COATS.length], hat: '#e0b23a' }), w = { name, bed, body, hands, shelf, job, items, supplies, paid, owed, day, over, extra, late, fed, hunger, phone, mail: mail.map(([key, at, seen]) => ({ key, at, seen: !!seen, told: true, text: null })), meal: null, told: false, coming: !!from, hall: null, steps: [], where: 'home', tool: tool && { ...tool }, claim: [], task: null, still: 0, thought: 0, unit: unit && this.halls.list.find(h => h.plan.unit && Math.hypot(h.x - unit[0], h.z - unit[1]) < 1) || null };      // unit: the machine someone runs. fed: the last day of work they had dinner for, in older games the last one there was, hunger: the day they had none, or -1, meal: what they are eating
    w.hall = this.halls.list.find(h => at && Math.hypot(h.x - at[0], h.z - at[1]) < 1) ?? (WORK[job] && this.places(bed)[0]) ?? null; if (!WORK[job]) w.hall = null;
    Object.assign(body.pos, from ? { x: from[0], z: from[1] } : out ? { x: out[0], z: out[1] } : this.bedside(bed)); if (out) w.where = 'field'; body.pos.y = groundAt(body.pos.x, body.pos.z); body.facing = from ? Math.atan2(bed.x - from[0], bed.z - from[1]) : bed.turn; this.scene.add(body.object); this.list.push(w); this.grip(w); if (from) this.toPorch(w); if (bed.trailer) bed.inside = w.where === 'home'; return w;
  }
  arrive(w) { const h = w.hall; if (!h) return; const p = world(h, -WALK, 0); w.body.pos.set(p.x, groundAt(p.x, p.z), p.z); w.where = 'hall'; w.steps = []; }
  of(bed) { return this.list.find(w => w.bed === bed) ?? null; }
  awake(minutes) { const m = minutes % 1440; return m >= UP && m < BED; }
  /** Whether it is time to work. For someone with overtime that evening, that is longer. */
  shift(minutes, w) { const m = minutes % 1440; return m >= FROM && m < (w && w.extra === Math.floor(minutes / 1440) ? LATE : UNTIL); }
  // Overtime counts for one day and is over by itself at night. extra: the day it is for, late: the last day it was worked, over: how many times it is not paid yet.
  /** The day that overtime would be for: today, or the next day once this evening is over. */
  evening(minutes) { return Math.floor((minutes + 1440 - LATE) / 1440); }
  overtime(w, minutes) { return w.extra === this.evening(minutes); }
  /** Whether the overtime of this evening has begun. Then it is earned and can't be taken back. */
  begun(w, minutes) { return w.late === this.evening(minutes); }
  /** Whether someone did overtime the evening before the one that it would be for. Then they need that evening off. */
  tired(w, minutes) { return w.late >= 0 && w.late === this.evening(minutes) - 1; }
  setOvertime(w, minutes, on) { w.extra = on && !this.tired(w, minutes) ? this.evening(minutes) : -1; w.thought = 0; }
  /** The home a bed is in, see homes in houses.js, with who lives there. */
  homeOf(bed) {
    if (bed.trailer) return { name: 'Trailer home', hires: 1, live: this.of(bed) ? 1 : 0, problem: bed.trailer.done ? null : `The trailer home isn't finished` };
    const room = this.houses.homeAt(bed.x, bed.z); return { ...(room ?? { hires: 0, problem: 'The bed has to be in a home' }), live: room ? this.list.filter(w => this.houses.homeAt(w.bed.x, w.bed.z) === room).length : 0 };
  }
  /** The factories someone from this bed can work in, the closest first. However far it is, they walk there. */
  places(bed) { return this.halls.list.filter(h => h.plan.high && this.halls.done(h)).sort((a, b) => apart(a, bed) - apart(b, bed)); }
  /** Why nobody can move in here, or null. */
  refuses(bed) {
    const { problem, hires, live, name } = this.homeOf(bed); if (problem) return problem;
    if (live >= hires) return `A ${name.toLowerCase()} is for ${hires} ${hires === 1 ? 'worker' : 'workers'}`;
    return null;
  }
  /** Why there is no factory to work in, or null. */
  idle(bed) {
    return this.places(bed).length ? null : this.halls.list.some(h => !h.plan.high) ? 'Rebuild the old factory with the hammer first' : 'There is no finished factory';
  }
  /** The first name in the row that nobody has. */
  freeName() { const taken = new Set(this.list.map(w => w.name)); let i = 0; while (taken.has(nameAt(i))) i++; return nameAt(i); }
  /** Everyone in the order of their names. */
  get sorted() { return [...this.list].sort((a, b) => placeOf(a.name) - placeOf(b.name)); }
  /** In older games the names were mixed. Those workers get the next free ones. things: what lies around, which knows who left it there. */
  rename(things) {
    for (const w of this.list) if (placeOf(w.name) < 0) { const old = w.name; w.name = this.freeName(); w.bed.hired.name = w.name; for (const it of things) if (it.by === old) it.by = w.name; }
  }
  /** Someone sets off to a bed from far away, best from behind the player. eye: where the player is and which way they look. */
  invite(bed, eye) {
    bed.hired = { name: this.freeName(), coat: this.list.length, job: null, paid: false };
    const starts = Array.from({ length: 16 }, (_, i) => { const a = (i + 0.5) * Math.PI / 8, x = bed.x + Math.sin(a) * COME, z = bed.z + Math.cos(a) * COME, dx = x - eye.x, dz = z - eye.z; return { x, z, seen: (dx * eye.dx + dz * eye.dz) / Math.hypot(dx, dz) }; }).filter(p => clear(p.x, p.z)).sort((a, b) => a.seen - b.seen);
    const { x, z } = starts[0] ?? { x: bed.x + COME, z: bed.z }; bed.hired.from = [x, z]; return this.make(bed);
  }
  // Someone earns PAY for every day on which they go to work. Nothing is paid by itself: the player does that at the house.
  /** What the player owes someone, in euros. */
  due(w) { return w.owed * PAY + w.over * EXTRA; }
  /** Whether someone goes to work, or on with it: not after too many days without pay. A day that has begun is finished. */
  willing(w, minutes) { return w.owed < OWED || w.day === Math.floor(minutes / 1440); }
  /** Whether someone had what they needed to eat: the meal for the last day of work, and none missed before. */
  fit(w, minutes) { return w.hunger < 0 && !(w.day > w.fed && Math.floor(minutes / 1440) > w.day); }
  /** Counts the day once someone is at work on it, and tells the player before they stop and when they do. */
  count(w, minutes) {
    const day = Math.floor(minutes / 1440); if (!w.job || w.coming || !this.shift(minutes, w)) return;
    const late = minutes % 1440 >= UNTIL; if ((late ? w.late : w.day) === day || !this.fit(w, minutes)) return;
    if (!this.willing(w, minutes)) { if (!w.told) { w.told = true; if (!this.texts(w)) this.news(`${w.name} stopped working. Pay the €${this.due(w)} you owe at the house`); } return; }
    if (w.where !== 'hall' && w.where !== 'field' && !(w.where === 'out' && w.to === 'work')) return;
    if (late) { w.late = day; w.over++; return; }
    w.day = day; if (++w.owed === OWED && !this.texts(w)) this.news(`${w.name} works the last day without pay. You owe €${this.due(w)}`);
  }
  /** Pays for as many days as the money is enough for, and then for overtime. Gives how much it is. */
  settle(w, money) { const days = Math.min(w.owed, Math.floor(money / PAY)); w.owed -= days; if (days) w.told = false; const over = w.owed ? 0 : Math.min(w.over, Math.floor((money - days * PAY) / EXTRA)); w.over -= over; w.thought = 0; return days * PAY + over * EXTRA; }
  /** Tells someone what to do: one of WORK, or null to stay at home. */
  order(w, job) {
    w.job = job; w.why = null; if (job) w.paid = true; if (WORK[job]) { w.hall ??= this.places(w.bed)[0] ?? null; } else if (w.where !== 'hall') w.hall = null; w.thought = 0;
  }
  letGo(w) { this.rise(w); this.empty(w); this.jobs.lose(w); w.body.object.removeFromParent(); this.list.splice(this.list.indexOf(w), 1); w.bed.hired = null; w.bed.kept = true; w.bed.offered = false; }
  /** To the next factory that is close enough. */
  move(w) { const all = this.places(w.bed), next = all[(all.indexOf(w.hall) + 1) % all.length]; if (!next || next === w.hall) return false; this.empty(w); if (w.where !== 'home' && w.where !== 'porch') this.leave(w); w.hall = next; return true; }
  empty(w) { if (w.hands) for (let n = w.hands[1]; n > 0; n--) this.drop(w.hands[0], w.body.pos, n); w.hands = w.task = null; this.grip(w); }
  /** After a night that was slept through everyone starts the day at home. */
  wake() { for (const w of this.list) { this.rise(w); w.meal = null; if (w.hands) this.empty(w); w.steps = []; w.claim = []; w.coming = false; w.where = 'home'; Object.assign(w.body.pos, this.bedside(w.bed)); w.body.pos.y = groundAt(w.body.pos.x, w.body.pos.z); this.grip(w); } }
  save() { for (const w of this.list) w.bed.hired = { name: w.name, coat: w.bed.hired.coat, job: w.job, ...(w.items && { items: w.items, sorts: 3 }), ...(w.supplies && { supplies: w.supplies }), ...(w.unit && { unit: [w.unit.x, w.unit.z] }), paid: w.paid, fed: w.fed, ...(w.phone && { phone: true }), ...(w.mail.some(m => m.at !== null) && { mail: w.mail.filter(m => m.at !== null).map(m => [m.key, m.at, m.seen ? 1 : 0]) }), ...(w.hunger >= 0 && { hunger: w.hunger }), ...(w.owed && { owed: w.owed }), ...(w.day >= 0 && { day: w.day }), ...(w.over && { over: w.over }), ...(w.extra >= 0 && { extra: w.extra }), ...(w.late >= 0 && { late: w.late }), ...(w.coming && { from: [w.body.pos.x, w.body.pos.z] }), ...(w.hall && { at: [w.hall.x, w.hall.z] }), ...(w.hands && { hands: w.hands, ...(w.shelf && { shelf: w.shelf }) }), ...(w.tool && { tool: w.tool }), ...(w.where === 'field' && !this.houses.homeAt(w.body.pos.x, w.body.pos.z) && { out: [w.body.pos.x, w.body.pos.z] }) }; }
  /** What is seen in the hands. The tool is only out while someone works with it and carries nothing. */
  grip(w) { const [kind, n] = w.meal ? [w.meal, 1] : w.hands ?? []; w.body.hold({ R: kind ?? (w.where === 'field' && w.tool?.kind || null), L: kind && !isBoth(kind) && n > 1 ? kind : null, n: n ?? 1 }); }

  // ---------- getting around ----------
  bedside(bed) {
    if (bed.trailer) return bed.spot(bed.trailer.model.room.stand);
    const tile = v => Math.floor(v / 2) * 2 + 1, mid = { x: tile(bed.x), z: tile(bed.z) }, [a, b] = [0.72, -0.72].map(d => besideBed(bed, d, 0)); return apart(a, mid) < apart(b, mid) ? a : b;
  }
  /** From the bed, or another place in the house, to the ground in front of it: places to walk to, and doors to open. */
  outOfHome(bed, side = this.bedside(bed)) {
    if (bed.trailer) { const { door, stand, out } = bed.trailer.model.room; return [side, bed.spot([stand[0], door]), { door: bed }, bed.spot([out, door]), { shut: bed }]; }
    const room = this.houses.homeAt(bed.x, bed.z); if (!room?.doors.length) return [side];
    const from = room.tiles.find(t => Math.abs(t.x - side.x) <= 1 && Math.abs(t.z - side.z) <= 1) ?? room.tiles[0], seen = new Map([[from, null]]), next = [from]; let out = null;
    while (next.length && !out) { const t = next.shift(); out = room.doors.find(d => d.tile === t); if (out) break; for (const { to, door } of t.to) if (!seen.has(to)) { seen.set(to, { t, door }); next.push(to); } } if (!out) return [side];
    const way = []; for (let t = out.tile; t; t = seen.get(t)?.t) { way.unshift({ x: t.x, z: t.z }); const by = seen.get(t)?.door; if (by) way.unshift({ door: by }); }
    const { door: d, tile: t } = out, nx = d.x - t.x, nz = d.z - t.z; way.push({ x: d.x - nx * 0.6, z: d.z - nz * 0.6 }, { door: d }, { x: d.x + nx * 1.15, z: d.z + nz * 1.15 }, { shut: d }); return [side, ...way];
  }
  /** The way into a factory that is closest to a place: from its edge to its walkway. */
  gate(h, from) {
    const best = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([s, t]) => [world(h, s * AISLE, t * GATE), s, t]).reduce((a, b) => apart(a[0], from) < apart(b[0], from) ? a : b), [p, s, t] = best; return [p, world(h, s * WALK, t * GATE)];
  }
  /** To the place in front of the house where someone waits for the player: beside the door and the contracts, and not where another one stands. */
  toPorch(w) {
    if (w.bed.trailer) return this.toHome(w);      // there they sit inside instead
    const out = this.outOfHome(w.bed), p = out.findLast(s => s.x !== undefined), d = out.find(s => s.shut)?.shut, inside = w.where === 'home' && !w.coming; let spot = p;
    if (d) { const nx = (p.x - d.x) / 1.15, nz = (p.z - d.z) / 1.15, all = [1.9, -1.9, 2.7, -2.7].map(k => ({ x: p.x - nz * k, z: p.z + nx * k })), up = groundAt(p.x, p.z), on = a => Math.abs(groundAt(a.x, a.z) - up) < 0.1 ? 0 : 1; all.sort((a, b) => on(a) - on(b)); spot = all.find(a => clear(a.x, a.z) && !this.list.some(o => o !== w && o.spot && apart(o.spot, a) < 0.5)) ?? p; w.ahead = Math.atan2(nx, nz); }
    w.spot = spot; w.steps = [...(inside ? out : [{ goal: p }]), { x: spot.x, z: spot.z }, { then: () => { w.where = 'porch'; if (w.coming) { w.coming = false; this.news(`${w.name} has moved in. The contract beside the front door says what they do. After work they eat. Put food on the floor inside or in a crate by the front door`); } } }]; w.where = 'out'; w.to = 'porch';
  }
  toWork(w) { const out = w.where === 'porch' ? [{ x: w.body.pos.x, z: w.body.pos.z }] : this.outOfHome(w.bed), from = out.findLast(s => s.x !== undefined), gate = this.gate(w.hall, from); w.steps = [...out, { goal: gate[0] }, ...gate, { then: () => { w.where = 'hall'; } }]; w.where = 'out'; w.to = 'work'; w.spot = null; }
  toHome(w, from) {
    const back = this.outOfHome(w.bed), doors = back.findLast(s => s.shut), home = back.filter(s => !s.shut).reverse(), door = doors ? [...home, { shut: doors.shut }] : home;
    w.steps = [...(from ?? []), { goal: home.find(s => s.x !== undefined) }, ...door, { then: () => { w.where = 'home'; if (w.coming) { w.coming = false; this.news(`${w.name} has moved into the trailer home. The contract beside its door says what they do. After work they eat from the crate on the drawbar`); } } }]; w.where = 'out'; w.to = 'home'; w.spot = null;
  }
  // A trailer home can only be moved once whoever lives there is inside, and they stay inside while it is hitched or stands on another trailer.
  /** Leaves everything and goes inside, or starts on the way again after the trailer moved a little. */
  goIn(w) { this.rise(w); if (w.hands) this.empty(w); w.claim = []; w.task = null; w.search = w.wild = null; w.last = false; if (w.where === 'hall') this.leave(w); else this.toHome(w); this.grip(w); }
  /** Whether the place of someone is in their trailer, and how high the floor is for them there or on its step. */
  floorFor(w) {
    const { trailer: t } = w.bed, { pos } = w.body; if (t) { const dx = pos.x - t.pos.x, dz = pos.z - t.pos.z, side = dx * t.cos - dz * t.sin, along = dx * t.sin + dz * t.cos, { floor, half, door } = t.model.room; if (Math.abs(along) < half && Math.abs(side) < 1) return t.pos.y + floor; if (Math.abs(along - door) < 0.4 && side > -1.45 && side < 0) return t.pos.y + 0.32; }
    return groundAt(pos.x, pos.z);
  }
  /** Shows someone in their trailer: on the bench, or in the bed at night. They ride along with it. */
  ride(w, dt, minutes, close) {
    const { body, bed } = w, { object } = body, t = bed.trailer, { room } = t.model, p = bed.spot(room.stand); body.pos.set(p.x, t.pos.y + room.floor, p.z); body.facing = t.heading - Math.PI / 2; body.vel.set(0, 0, 0); body.crank = null;
    if (object.parent !== t.group) t.group.add(object); object.visible = close; if (!close) return; object.rotation.order = 'YXZ';
    if (this.awake(minutes)) { body.rest(dt); object.scale.setScalar(1); object.position.set(room.seat[0], room.floor, room.seat[1]); object.rotation.set(0, -Math.PI / 2, 0); }
    else { body.animate(dt); object.scale.setScalar(0.92); object.position.set(room.bed[0] + 0.88, room.floor + 0.53, room.bed[1]); object.rotation.set(-Math.PI / 2, Math.PI / 2, 0); }
  }
  /** Out of the factory and home. stays: in front of the house, not to bed yet. */
  leave(w, stays = false) { const h = w.hall; if (!h || w.where !== 'hall' || !this.halls.list.includes(h)) return this.toHome(w); const gate = this.gate(h, w.bed).reverse(), a = own(h, w.body.pos), b = own(h, gate[0]), way = [...this.inside(h, a, b), ...gate];
    if (stays) { w.steps = [...way, { then: () => this.toPorch(w) }]; w.where = 'out'; w.to = 'home'; w.spot = null; } else this.toHome(w, way);
  }
  /** Places to pass on the way from one side of the machines to the other, in the measure of the factory. */
  inside(h, a, b) {
    const s = Math.sign(a.x) || -1, t = Math.sign(b.x) || -1, out = [{ x: s * WALK, z: a.z }];
    if (s !== t) { const zs = h.plan.machines.map(m => m.z).sort((p, q) => p - q), gaps = [...zs.slice(1).map((z, i) => (z + zs[i]) / 2), -GATE, GATE], g = gaps.reduce((p, q) => Math.abs(p - a.z) + Math.abs(p - b.z) <= Math.abs(q - a.z) + Math.abs(q - b.z) ? p : q); out.push({ x: s * WALK, z: g }, { x: t * WALK, z: g }); }
    return [...out, { x: t * WALK, z: b.z }].map(p => world(h, p.x, p.z));
  }
  /** Where someone stands to reach a store: in the walkway, or right at a table or tray. */
  stand(h, i) { const s = this.halls.about(h, i); return { x: Math.sign(s.x) * (s.bay ? 3.5 : 2.45), z: s.z }; }

  // ---------- food ----------
  /** The food at someone's home that they can eat: loose or as a heap on the floor inside, from crates inside, on the porch or beside the front door, or from the one on their trailer: [{ kind, n, x, z, take() }]. */
  larder(w) {
    const { trailer: t } = w.bed, out = [], add = (kind, at, has, take) => { const c = inCrate(kind); if (c?.n && MEAL[c.kind]) out.push({ kind: c.kind, n: c.n, x: at.x, z: at.z, take: () => { if (has()) take(); } }); };
    if (t) { for (const o of t.load) add(o.kind, t.point(o.x, t.model.top.mid), () => t.load.includes(o), () => this.trailers.turnInto(t, o, unpacked(o.kind))); return out; }
    const room = this.houses.homeAt(w.bed.x, w.bed.z), { items } = this.jobs; if (!room) return out;
    for (const o of items.loose) if (inCrate(o.kind)?.n && this.belongs(room, o)) add(o.kind, o, () => items.loose.includes(o), () => { o.kind = unpacked(o.kind); items.stale = true; });
      else if (MEAL[o.kind] && this.houses.homeAt(o.x, o.z) === room && Math.abs(o.y - groundAt(o.x, o.z)) < 1.6) out.push({ kind: o.kind, n: 1, x: o.x, z: o.z, take: () => { if (items.loose.includes(o)) items.forget(o); } });
    const { bunkers } = this.jobs; for (const b of bunkers.list) if (b.pile && b.n && MEAL[b.kind] && this.houses.homeAt(b.x, b.z) === room) out.push({ kind: b.kind, n: b.n, x: b.x, z: b.z, take: () => { if (bunkers.list.includes(b)) bunkers.take(b); } });
    return out;
  }
  /** Whether something lies in a home, or in front of one of its doors, and not closer to that of a neighbour. */
  belongs(room, o) { return Math.abs(o.y - groundAt(o.x, o.z)) < 1.6 && (this.houses.homeAt(o.x, o.z) === room || this.houses.homes.filter(h => h.hires).flatMap(h => h.doors.map(d => ({ h, far: apart(d, o) }))).reduce((a, b) => b.far < a.far ? b : a, { far: ASIDE }).h === room); }
  /** Whether a crate is where the workers of a house keep their food. */
  pantry(o) { return this.list.some(w => { const room = !w.bed.trailer && apart(w.bed, o) < 12 && this.houses.homeAt(w.bed.x, w.bed.z); return room && this.belongs(room, o); }); }
  /** Whether food lies in a house where workers live, loose or as a heap: that is theirs, so nobody carries it away. */
  kept(o) { if (this.diners?.stores(o)) return true; if (!MEAL[o.kind]) return false; const room = this.houses.homeAt(o.x, o.z); return !!room && this.list.some(w => !w.bed.trailer && this.houses.homeAt(w.bed.x, w.bed.z) === room); }
  /** The seat someone has in a restaurant that has something to eat for them right now, or null. */
  table(w) { return w.seat && !w.held && this.diners.list.includes(w.seat.r) && this.diners.portion(w.seat.r) ? w.seat : null; }
  /** Someone goes to the restaurant, takes a meal, sits down and eats, and goes home. done: what comes of the meal. Gives whether they go. */
  dine(w, done) {
    const seat = this.table(w); if (!seat || !['home', 'porch', 'field'].includes(w.where)) return false; const { r, t, i } = seat, { diners, jobs } = this, first = diners.portion(r)[0], chair = diners.chair(t, i), get = jobs.near(w, first, 0.8, undefined, true), by = jobs.near(w, chair, 0.75, [0.75, 1.1, 1.5, 2, 2.6], true); if (!get || !by) return false;
    const out = w.where === 'home' ? this.outOfHome(w.bed) : [], mine = w.dines = {}, home = () => { w.where = 'out'; this.toPorch(w); };
    w.steps = [...out, { goal: get }, { ...get }, { face: { x: first.x, z: first.z }, wait: 0.7, then: () => { const all = w.dines === mine && diners.list.includes(r) && diners.portion(r); if (!all) return home(); for (const c of all) c.take(); done(); w.meal = all[0].kind; this.grip(w); } },
      { goal: by }, { ...by }, { x: chair.x, z: chair.z }, { then: () => { if (!diners.list.includes(t)) return home(); w.sits = { t, i, facing: chair.facing }; diners.sit(t, i, true); } }, { wait: 14, then: () => this.rise(w) }, { ...by }, { then: home }];
    w.where = 'out'; w.to = 'dine'; w.spot = null; return true;
  }
  /** Gets up from the table. */
  rise(w) { if (w.sits) this.diners.sit(w.sits.t, w.sits.i, false); if (w.sits || w.to === 'dine') w.meal = null; w.sits = null; w.dines = null; this.grip(w); }
  /** After work, straight to the restaurant when dinner is due there. Gives whether someone goes. */
  supper(w) {
    const day = Math.floor(this.now / 1440), m = this.now % 1440, { day: worked } = w; if (w.hunger >= 0 || worked !== day || worked <= w.fed || w.late === day || w.extra === day || m < UNTIL || m > BED) return false;
    return this.dine(w, () => { w.fed = worked; w.thought = 0; });
  }
  /** What someone takes for one meal, the simplest food first: a list of what is in larder(), once for every piece, or null when it isn't enough. */
  portion(w, dining = false) {
    if (dining && this.table(w)) return this.diners.portion(w.seat.r); const all = this.larder(w), order = Object.keys(MEAL), out = []; let need = 1;
    for (const kind of order) if (all.filter(c => c.kind === kind).reduce((n, c) => n + c.n, 0) >= MEAL[kind]) { order.unshift(kind); break; }      // one kind that is enough by itself
    for (const kind of new Set(order)) for (const c of all) if (c.kind === kind) for (let i = 0; i < c.n && need > 1e-6; i++) { out.push(c); need -= 1 / MEAL[kind]; }
    return need > 1e-6 ? null : out;
  }
  feeds(w) { return !!this.portion(w, true); }
  /** Someone eats: { done: what comes of it, now: without going to the crate first }. Gives whether there is food. */
  eat(w, done, now) {
    if (!now && this.dine(w, done)) return true; if (now) w.dines = null;
    const food = this.portion(w, now); if (!food) return false; const [first] = food, home = w.where === 'home' || w.where === 'porch';
    const take = () => { const all = this.portion(w, now); if (!all) return; for (const c of all) c.take(); done(); if (home && this.awake(this.served)) { w.meal = all[0].kind; this.grip(w); } }, over = { wait: 6, then: () => { w.meal = null; this.grip(w); } };
    if (now || w.where !== 'porch' || !w.spot || apart(first, w.body.pos) > 5 || this.houses.homeAt(first.x, first.z)?.hires) { take(); if (home && !w.steps.length) w.steps = [over]; else { w.meal = null; this.grip(w); } return true; }
    const at = this.jobs.near(w, first, 0.7), { spot } = w; w.steps = [...(at ? [at] : []), { face: { x: first.x, z: first.z }, wait: 0.6, then: take }, over, { x: spot.x, z: spot.z }]; return true;
  }
  /** Dinner for everyone who worked, or breakfast the next morning after overtime, and breakfast for those who missed a meal. The clock may have jumped since the last time, over a night or by a command. */
  /** Whether what is wrong with someone reaches the player as a message on the phone anyway, see mailStep in main.js. */
  texts(w) { return w.phone && !!this.carries?.(); }
  meals(minutes) {
    const was = this.served ?? minutes, fresh = this.served === null, day = Math.floor(minutes / 1440), short = [], early = [], gone = [], starved = [], none = [], back = []; this.served = minutes;
    for (const w of this.list) {
      if (w.coming) continue; const free = !w.steps.length && (w.where === 'porch' || w.where === 'home');
      if (w.hunger >= 0) {
        const open = day * 1440 + UP, shut = day * 1440 + FROM; if (day <= w.hunger + REST || minutes < open) continue; const last = minutes >= shut - 2;
        if ((minutes < shut || was < shut) && (free || last) && this.eat(w, () => { w.hunger = -1; w.thought = 0; }, last)) back.push(w.name); else if (minutes >= shut && w.skipped !== day) { w.skipped = day; if (w.job && !fresh && !this.texts(w)) none.push(w.name); }      // who has no work keeps quiet about it
      } else if (w.day > w.fed) {
        const { day: worked } = w, over = w.late === worked, next = (worked + 1) * 1440, end = over ? next + UP : worked * 1440 + (w.extra === worked ? LATE : UNTIL), shut = over ? next + FROM : worked * 1440 + DINNER, late = minutes >= shut;
        if (minutes < end && !(over && minutes >= worked * 1440 + LATE)) continue; const last = minutes >= shut - 2;      // last: the last moment for it, before the work of the next day could begin
        if (this.feeds(w)) { if (minutes >= end && (free || last)) this.eat(w, () => { w.fed = worked; w.thought = 0; }, last); }
        else if (late) { w.hunger = w.fed = worked; w.thought = 0; if (!this.texts(w)) (over ? starved : gone).push(w.name); } else if (w.asked !== worked) { w.asked = worked; if (!this.texts(w)) (over ? early : short).push(w.name); }
      }
    }
    const who = all => all.length > 4 ? `${all.slice(0, 3).join(', ')} and ${all.length - 3} more` : all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0], many = all => all.length > 1;
    const where = names => { const all = this.list.filter(w => names.includes(w.name)), out = all.filter(w => w.seat).length; return out === all.length ? 'in the restaurant' : `${out ? 'in the restaurant, or ' : ''}inside or in the crate at ${many(names) ? 'their homes' : 'the home'}`; };
    if (gone.length) this.announce(`${who(gone)} had no dinner and won't work for ${REST} days. After that breakfast brings ${many(gone) ? 'them' : gone[0]} back`);
    if (starved.length) this.announce(`${who(starved)} had no breakfast after the overtime and won't work for ${REST} days. After that breakfast brings ${many(starved) ? 'them' : starved[0]} back`);
    if (none.length) this.announce(`${who(none)} had no breakfast and ${many(none) ? "don't" : "doesn't"} work today`);
    if (short.length) this.announce(`There is no dinner for ${who(short)}. Put food ${where(short)} before 22:00`);
    if (early.length) this.announce(`There is no breakfast for ${who(early)} after the overtime. Put food ${where(early)} before 9:00`);
    if (back.length) this.news(`${who(back)} had breakfast and can work again`);
  }

  // ---------- the work ----------
  /** What a machine goes on making: what it made last, or the only thing it can make. */
  recipe(h, k) { const { recipes, auto } = h.plan.machines[k], { jobs, last } = h.work[k]; return recipes.find(r => r.makes === (auto ? last : jobs.at(-1) ?? last)) ?? (recipes.length === 1 || h.plan.unit === 'steelworks' ? recipes[0] : null); }      // steelworks made only steel before
  /** The next thing to carry for someone who does this work, see WORK: { from, to, kind, n }, or null. */
  next(h, job = 'all') {
    const { halls } = this, { STORES, machines } = h.plan, tasks = this.list.filter(w => w.hall === h && w.task).map(w => ({ ...w.task, has: !!w.hands })), coming = i => tasks.filter(t => t.to === i), sum = l => l.reduce((n, t) => n + t.n, 0), going = i => sum(tasks.filter(t => t.from === i && !t.has));
    const last = i => /Goods|Parts/.test(STORES[i].name), left = (i, kind) => { const s = h.stock[i].at(-1); return s?.[0] === kind ? s[1] - going(i) : 0; }, places = STORES.map((_, i) => i).filter(i => STORES[i].bay), jobs = [];
    const room = (i, kind) => { const on = halls.top(h, i); return !STORES[i].takes.includes(baseOf(kind)) || on && baseOf(on) !== baseOf(kind) || coming(i).some(t => baseOf(t.kind) !== baseOf(kind)) ? 0 : halls.most(h, i, kind) - halls.count(h, i, kind) - sum(coming(i)); };
    machines.forEach((m, k) => {
      const r = this.recipe(h, k), { tray } = m, made = halls.top(h, tray), n = made ? left(tray, made) : 0;
      if (n > 0 && job !== 'feed') { const to = places.find(i => STORES[i].name !== 'Free bay' && room(i, made) > 0); if (to !== undefined) jobs.push([halls.fits(h, k) ? 2 : 0, { from: tray, to, kind: made, n: Math.min(TRIP[made] ?? 1, n, room(to, made)) }]); }
      if (job !== 'clear') for (const kind in r?.from) {
        const table = h.plan.tables(k).find(i => STORES[i].takes.includes(kind)), have = halls.has(h, k, kind) + sum(coming(table)), need = r.from[kind]; if (have >= Math.min(halls.most(h, table, kind), need * 3)) continue;
        const from = machines.map(o => o.tray).find(i => left(i, kind) > 0) ?? places.find(i => !last(i) && left(i, kind) > 0), free = room(table, kind); if (from !== undefined && free > 0) jobs.push([(have < need ? 1 : 3) + have / need / 10, { from, to: table, kind, n: Math.min(TRIP[kind] ?? 1, left(from, kind), free) }]);
      }
    });
    return jobs.sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
  }
  /** Sets the machines going again, while someone is there to do it. */
  tend(h) {
    h.plan.machines.forEach((m, k) => {
      const r = this.recipe(h, k); if (m.auto || h.work[k].jobs.length || !r || this.halls.lacks(h, k, r).length || this.halls.dark(h, r.makes)) return;
      if (this.halls.holds(h, k, r.makes)) this.halls.start(h, k, r);
    });
  }
  carry(w, task) {
    const h = w.hall, a = this.stand(h, task.from), b = this.stand(h, task.to); w.task = task;
    w.steps = [...this.inside(h, own(h, w.body.pos), a), { ...world(h, a.x, a.z) }, { at: task.from, wait: 0.35, then: () => { let n = 0; while (n < task.n && this.halls.top(h, task.from) === task.kind) { this.halls.take({ hall: h, store: task.from }); n++; } task.n = n; if (n) w.hands = [task.kind, n]; else { w.task = null; w.steps = []; } this.grip(w); } },
      ...this.inside(h, a, b), { ...world(h, b.x, b.z) }, { at: task.to, wait: 0.3, then: () => this.lay(w, task.to) }];
  }
  /** Puts down what is carried, and keeps what there is no room for. */
  lay(w, i) { const h = w.hall; while (w.hands && !this.halls.refuses(h, i, w.hands[0], () => '')) { this.halls.put({ hall: h, store: i }, { kind: w.hands[0] }); if (!--w.hands[1]) w.hands = null; } w.task = null; this.grip(w); }
  /** Still something in the hands, but nowhere to go with it: to a bay, or else onto the ground. */
  store(w) {
    const h = w.hall, [kind, n] = w.hands, i = h.plan.STORES.findIndex((s, i) => s.bay && !this.halls.refuses(h, i, kind, () => '')); if (i < 0) return this.empty(w);
    const b = this.stand(h, i); w.task = { from: null, to: i, kind, n }; w.steps = [...this.inside(h, own(h, w.body.pos), b), { ...world(h, b.x, b.z) }, { at: i, wait: 0.3, then: () => this.lay(w, i) }];
  }
  /** Someone outside sees a bear or wolves: they go home and stay there for a while. */
  /** Everyone who isn't inside or under a roof goes home until the storm is over. */
  storm(minutes, until, roofed) {
    let out = 0; for (const w of this.list) {
      if (w.coming || w.fright >= until || w.where === 'field' && roofed(w.body.pos)) continue; w.fright = until; w.scare = 'the thunderstorm'; if (w.where !== 'field') continue; out++; w.steps = []; if (w.hands) this.empty(w); w.thought = 0;
    }
    if (out) this.news(`Thunderstorm! ${out === 1 ? 'One worker goes' : `${out} workers go`} home until it is over`);
  }
  flee(w, minutes, what = 'a bear') { if (w.where !== 'field' || w.fright > minutes) return; w.fright = minutes + FRIGHT; w.scare = what; w.steps = []; if (w.hands) this.empty(w); w.thought = 0; this.news(`${w.name} saw ${what} and runs home`); }
  /** Decides what to do next. */
  think(w, minutes) {
    if (w.hall && (!this.halls.list.includes(w.hall) || !this.halls.done(w.hall))) { if (w.hands) this.empty(w); w.hall = WORK[w.job] ? this.places(w.bed)[0] ?? null : null; w.task = null; if (w.where === 'hall') return this.toHome(w); }
    if (WORK[w.job]) w.hall ??= this.places(w.bed)[0] ?? null; w.home = this.homeOf(w.bed); const day = this.awake(minutes), work = this.shift(minutes, w) && this.willing(w, minutes) && this.fit(w, minutes) && !w.home.problem && !(w.fright > minutes), on = work && WORK[w.job] && w.hall;
    if (JOBS[w.job]) return this.jobs.think(w, work, day); if (w.where === 'field') return this.jobs.stop(w);
    if (w.held && w.where === 'home') return; if (w.where === 'home') { if (on) this.toWork(w); else if (day && !w.bed.trailer && !w.home.problem) this.toPorch(w); return; }
    if (w.where === 'porch') { if (on) this.toWork(w); else if (!day || w.home.problem) this.toHome(w); return; }
    if (w.where === 'out') return this.toHome(w);
    if (w.hands) return this.store(w); if (!on) return this.leave(w, day && !w.home.problem);
    const h = w.hall, task = this.next(h, w.job); if (task) return this.carry(w, task);
    const spot = { x: -WALK, z: (this.list.filter(o => o.hall === h).indexOf(w) % 7 - 3) * 0.8 }; if (Math.hypot(own(h, w.body.pos).x - spot.x, own(h, w.body.pos).z - spot.z) > 0.5) w.steps = [...this.inside(h, own(h, w.body.pos), spot), { wait: 0.4 }];      // waits beside the others
  }
  /** What someone is doing, in words. name(kind), many(kind): what things are called. */
  doing(w, minutes, many) {
    if (w.coming) return `${w.name} is on the way here`; const on = this.shift(minutes, w); if (on && w.job && !this.willing(w, minutes) && w.where !== 'home') return `${w.name} stopped until you pay €${this.due(w)}`; if (w.meal) return `${w.name} is eating${w.to === 'dine' && w.where === 'out' ? ' in the restaurant' : ''}`; if (w.fright > minutes) return `${w.name} ${w.where === 'porch' || w.where === 'home' ? 'hides from' : 'runs home from'} ${w.scare}`; if ((w.where === 'porch' || w.where === 'home') && this.awake(minutes) && !w.home?.problem) { const wait = w.hunger + REST + 1 - Math.floor(minutes / 1440); if (w.hunger >= 0) return `${w.name} missed a meal and needs breakfast ${wait > 0 ? `in ${wait === 1 ? 'one day' : `${wait} days`}` : `from 7:00 to 9:00`}`; if (w.day > w.fed && !on && !this.feeds(w)) return `${w.name} has nothing to eat`; } if (w.home?.problem) return `${w.name} can't work. ${w.home.problem}`; if (w.where === 'field') return `${w.name} ${w.say ?? 'is at work'}`; if (JOBS[w.job] && on && w.why && w.where !== 'home') return `${w.name} can't go on: ${w.why}`; if (w.bed.trailer && w.where === 'home' && this.awake(minutes)) return on && !w.held && w.why ? `${w.name} can't go on: ${w.why}` : `${w.name} sits inside`; if (w.where === 'home') return on ? `${w.name} gets up` : `${w.name} sleeps here`;
    if (WORK[w.job] && !w.hall) return `${w.name} has no factory to work in`; if (w.where === 'porch' || w.where === 'out' && w.to === 'porch') return w.job === null && !w.paid ? `${w.name} waits for something to do` : w.job ? `${w.name} is off until 9:00` : `${w.name} has time off`;
    if (w.where === 'out') return `${w.name} is on the way ${w.to === 'work' ? 'to the factory' : w.to === 'dine' ? 'to the restaurant' : 'home'}`;
    return w.task ? `${w.name} carries ${many(baseOf(w.task.kind))}` : `${w.name} has nothing to carry now`;
  }
  /** Goes on with the steps of someone. Gives whether they walk. */
  step(w, dt, close, pos) {
    const { body } = w, s = w.steps[0]; body.vel.set(0, 0, 0); body.crank = null; w.turns = null; if (!s) return;
    const next = () => { if (w.steps[0] === s) w.steps.shift(); };
    if (s.goal) { const to = this.leg(body.pos, s.goal); w.steps.splice(0, to === s.goal ? 1 : 0, { way: new Way({ x: body.pos.x, z: body.pos.z }, to) }); return; }
    if (s.way) { if (s.way.look(0.8)) w.steps.splice(0, 1, ...s.way.path.map(p => p.x === undefined ? { ...p } : { x: p.x, z: p.z })); return; }
    if (s.door?.trailer) { s.door.pass = 1.6; if ((s.left = (s.left ?? 0.35) - dt) <= 0) next(); return; } if (s.shut?.trailer) { s.shut.pass = Math.min(s.shut.pass, 0.35); return next(); }
    if (s.door) { const d = s.door; if (close && !d.open && this.houses.list.includes(d)) { this.houses.turnDoor(d, body.pos, []); s.mine = w.opened = d; s.left = 0.35; } if (!(s.left > 0) || (s.left -= dt) <= 0) next(); return; }
    if (s.shut) { const d = s.shut; if (w.opened === d && d.open && this.houses.list.includes(d) && Math.hypot(pos.x - d.x, pos.z - d.z) > 0.9) this.houses.turnDoor(d, body.pos, []); w.opened = null; return next(); }
    if (s.face) this.face(body, s.face.x - body.pos.x, s.face.z - body.pos.z, dt);
    if (s.blow) { if (!this.jobs.swing(w, s, dt)) next(); return; }
    if (s.crank) { const { sawmills } = this.jobs; if (!s.crank.job || !sawmills.list.includes(s.crank)) return next(); const at = sawmills.handle(s.crank, s.side); w.turns = s.crank; body.crank = { hand: 'R', at, up: Math.min(1, Math.max(0, (at.y - s.crank.group.position.y - 0.72) / 0.4)) }; return; }
    if (s.x === undefined) { if (s.at !== undefined && w.hall) { const t = this.halls.about(w.hall, s.at), p = world(w.hall, t.x, t.z); this.face(body, p.x - body.pos.x, p.z - body.pos.z, dt); } if (s.wait > 0) { s.wait -= dt; return; } next(); s.then?.(); return; }
    const dx = s.x - body.pos.x, dz = s.z - body.pos.z, d = Math.hypot(dx, dz), go = MOVE.walk * (w.hands?.[0] === 'log' || baseOf(w.hands?.[0]) === 'engine' ? 0.62 : 1), far = go * dt; if (d <= far + 0.02) { body.pos.x = s.x; body.pos.z = s.z; next(); if (w.steps[0]?.x !== undefined) body.vel.set(dx / (d || 1) * go, 0, dz / (d || 1) * go); return; }
    body.vel.set(dx / d * go, 0, dz / d * go); body.pos.x += dx / d * far; body.pos.z += dz / d * far; this.face(body, dx, dz, dt);
  }
  /** Where to go first on the way to a place: right there, or part of the way when it is far, so that no way is looked for over the whole world at once. */
  leg(from, to) {
    const d = apart(from, to); if (d < LEG * 1.5) return to; const a = Math.atan2(to.x - from.x, to.z - from.z);
    for (let k = 0; k < 40; k++) { const b = a + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.03, far = LEG - k % 5 * 4, p = { x: from.x + Math.sin(b) * far, z: from.z + Math.cos(b) * far }; if (clear(p.x, p.z)) return p; }
    return to;
  }
  /** The sawmills whose crank someone turns. */
  get cranked() { return this.list.filter(w => w.turns).map(w => w.turns); }
  face(body, dx, dz, dt) { let d = Math.atan2(dx, dz) - body.facing; d = Math.atan2(Math.sin(d), Math.cos(d)); body.facing += d * (1 - Math.exp(-10 * dt)); }
  /** The ones who are up and close enough to talk to. */
  reach(pos) { return this.list.filter(w => (w.where !== 'home' || w.bed.trailer && this.awake(this.now ?? 0)) && Math.hypot(w.body.pos.x - pos.x, w.body.pos.z - pos.z) < 2.6 && Math.abs(w.body.pos.y - pos.y) < 1.5); }
  points(w) { return [0.5, 1, 1.5].map(y => ({ x: w.body.pos.x, y: w.body.pos.y + y, z: w.body.pos.z })); }
  /** A free bed in a finished home from the build menu brings someone. Beds that the player placed are their own. */
  fill(eye) {
    for (const bed of this.berths) if (bed.set && !bed.hired && !bed.kept && this.ready(bed) && !bed.trailer?.front && !bed.trailer?.onto && !this.refuses(bed)) { const w = this.invite(bed, eye); this.news(`${w.name} heard about your ${this.homeOf(bed).name.toLowerCase()} and is on the way`); return; }
  }
  /** eye: where the player looks, as { x, z, dx, dz }. */
  update(dt, minutes, pos, far, eye) {
    this.now = minutes; if ((this.serve -= dt) <= 0 || Math.abs(minutes - (this.served ?? minutes)) > 5) { this.serve = 1; this.meals(minutes); } if ((this.look -= dt) <= 0) { this.look = 2; this.fill(eye); }
    for (const w of this.list) {
      const { body, bed } = w, { trailer } = bed;
      if (trailer) { const held = !!(trailer.front || trailer.onto); if (held !== !!w.held) { w.held = held; if (w.where === 'out' ? held || w.to === 'home' : held && w.where !== 'home') this.goIn(w); } }
      if (!w.steps.length && (w.thought -= dt) <= 0) { w.thought = 0.5; this.think(w, minutes); this.count(w, minutes); }
      const close = Math.hypot(body.pos.x - pos.x, body.pos.z - pos.z) < far; const rush = w.fright > minutes && w.where !== 'home' && w.where !== 'porch' ? 1.8 : 1; this.step(w, dt * rush, close, pos);
      if (trailer) { bed.inside = w.where === 'home'; if (bed.inside) { this.ride(w, dt, minutes, close); continue; } if (body.object.parent !== this.scene) { this.scene.add(body.object); this.grip(w); } }
      body.object.visible = close; if (!close) { body.pos.y = groundAt(body.pos.x, body.pos.z); continue; }
      if (w.where === 'porch' && !w.steps.length) { const near = apart(body.pos, pos) < 6, a = near ? Math.atan2(pos.x - body.pos.x, pos.z - body.pos.z) : w.ahead ?? body.facing; this.face(body, Math.sin(a), Math.cos(a), dt); }      // looks at the player who comes to them
      if (w.sits) { const { object } = body, floor = groundAt(body.pos.x, body.pos.z); body.pos.y = floor; body.vel.set(0, 0, 0); body.facing = w.sits.facing; body.write(dt); object.rotation.order = 'YXZ'; object.scale.setScalar(1); object.position.set(body.pos.x, floor, body.pos.z); object.rotation.set(0, w.sits.facing, 0); continue; }
      const y = trailer ? this.floorFor(w) : groundAt(body.pos.x, body.pos.z); body.pos.y += (y - body.pos.y) * (1 - Math.exp(-14 * dt)); body.animate(dt * rush);
      const lies = w.where === 'home' && !w.steps.length && !this.awake(minutes), { object } = body; object.rotation.order = 'YXZ'; object.rotation.x = 0; object.scale.setScalar(1);
      if (lies) { const p = besideBed(w.bed, 0, 0.88); object.scale.setScalar(0.92); object.position.set(p.x, w.bed.group.position.y + LYING + 0.1, p.z); object.rotation.set(-Math.PI / 2, w.bed.turn, 0); }
    }
    for (const h of this.halls.list) if (this.list.some(w => h.plan.unit ? w.job === 'run' && w.unit === h && w.where === 'field' && apart(w.body.pos, h) < 12 && this.halls.done(h) : w.hall === h && w.where === 'hall' && w.job !== 'clear') && (h.tended = (h.tended ?? 0) - dt) <= 0) { h.tended = 0.5; this.tend(h); }
  }
}
