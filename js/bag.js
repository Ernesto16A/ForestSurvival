// The backpack that the player sews at the crafting table. It is used where it lies, on the ground or on a vehicle: a tool on each side and four pockets, all in sight. What the keys do is in main.js, what it looks like on the back in player.js.
import * as THREE from 'three';
import { GHOST } from './fires.js';
import { handItem, inBarrel, inCrate, isBoth, isTool, KINDS, layDown, magOf, OPEN_PACK, packPoint, PLACES } from './items.js';

/** tools: how many tools go in, one on each side. slots: how many pockets there are for everything else. Each holds one thing. sheaf: how many arrows lie together, and wide: how many pockets they take. */
export const PACK = { tools: 2, slots: 4, sheaf: 10, wide: 2 };
const deep = kind => kind === 'arrow' ? PACK.sheaf : 1;
/** The places in PLACES that a slot covers: 0 and 1 are the sides, 2 to 5 the pockets. Arrows lie across two of them, 2 and 3 or 4 and 5. */
const covers = s => s.kind === 'arrow' ? [s.p, s.p + 1] : [s.p], ROWS = [2, 4], POCKETS = [2, 3, 4, 5], SIDES = [0, 1];

/** Every backpack has a number once something was in it: the `wear` of the thing, so it goes wherever the backpack goes. What is in them is kept here. */
export class Bag {
  constructor(items, player) { this.items = items; this.player = player; this.views = new Map(); this.over = []; this.reset(); }
  /** on: whether the player wears one, id: its number. packs: what is in each, [{ kind, n, wear, p }], p: the place. over: what an older game had in one that has no place any more. */
  reset(saved) {
    this.packs = {}; this.at = 0; this.over = []; this.taken = saved?.taken ?? [null, null];
    for (const [id, list] of Object.entries(saved?.packs ?? (saved?.slots?.length ? { 1: saved.slots } : {}))) {      // for a few minutes there was only the one on the back
      this.packs[id] = []; this.at = +id; const more = [], lay = ({ p, ...s }) => { const at = this.placeFor(s.kind, p); if (at === null) this.over.push(s); else this.slots.push({ ...s, p: at }); };
      for (const s of list) if (KINDS[s.kind]) { const n = Math.min(s.n, deep(s.kind)); lay({ ...s, n }); for (let i = n; i < s.n; i++) more.push({ ...s, n: 1 }); }      // a pocket used to hold four
      more.forEach(lay);
    }
    this.id = saved?.id ?? (saved?.slots?.length ? 1 : 0); this.wear(!!saved?.on, this.id);
  }
  save() { return { on: this.on, id: this.id, taken: [...this.taken], packs: Object.fromEntries(Object.entries(this.packs).filter(([, l]) => l.length).map(([id, l]) => [id, l.map(s => ({ ...s }))])) }; }
  wear(on, id = 0) { this.on = this.player.hasPack = on; this.id = on ? id : 0; this.player.showPack(on); }
  /** Looks into one that lies somewhere. */
  open(it) { if (!it.wear) it.wear = Math.max(0, this.id, ...Object.keys(this.packs).map(Number)) + 1; this.packs[it.wear] ??= []; this.at = it.wear; }
  get slots() { return this.packs[this.at] ?? []; }
  /** What is at a place, or undefined. */
  slotAt(p) { return this.slots.find(s => covers(s).includes(p)); }
  /** Where a new thing goes: the place that is asked for when it is free, or the first free one. Arrows need two pockets side by side, so what is in the way moves over. Null when there is no room. */
  placeFor(kind, wish) {
    const free = p => !this.slotAt(p), all = isTool(kind) ? SIDES : POCKETS;
    if (kind !== 'arrow') return all.includes(wish) && free(wish) ? wish : all.find(free) ?? null;
    const row = [ROWS.find(r => wish === r || wish === r + 1), ...ROWS].find(r => r && free(r) && free(r + 1)); if (row) return row;
    const gaps = POCKETS.filter(free); if (gaps.length < 2) return null; const [a, b] = gaps; this.slotAt(a ^ 1).p = b; return a & ~1;
  }
  hasPlace(kind) { return isTool(kind) ? SIDES.some(p => !this.slotAt(p)) : POCKETS.filter(p => !this.slotAt(p)).length >= (kind === 'arrow' ? PACK.wide : 1); }
  /** Whether a kind of thing is small enough: whatever fits in one hand, and long tools. */
  suits(kind) { return !!kind && kind !== 'backpack' && !inCrate(kind) && !inBarrel(kind) && (!isBoth(kind) || isTool(kind)); }
  /** The slot where it joins others of its kind, or undefined. */
  joins(kind, wear) { return wear ? undefined : this.slots.find(s => s.kind === kind && !s.wear && s.n < deep(kind)); }
  get worn() { const { items } = this; return items.next === 'arrow' ? 0 : items.wear[items.last] || 0; }
  /** Why what is held can't go in, or null. */
  why() {
    const { next } = this.items; if (!next) return 'Your hands are empty'; if (!this.suits(next)) return 'That is too big for the backpack'; if (this.joins(next, this.worn) || this.hasPlace(next)) return null;
    return isTool(next) ? 'Only 2 tools fit on the backpack' : next === 'arrow' ? 'Arrows need 2 free pockets' : 'The pockets are full';
  }
  /** Puts in what is held, at a place if that is free, and as many of the arrows as fit. */
  put(wish) {
    const { items } = this, kind = items.next;
    do { const wear = this.worn, s = this.joins(kind, wear), p = s ? s.p : this.placeFor(kind, wish); if (p === null) break; items.pass({}); if (s) s.n++; else this.slots.push({ kind, n: 1, p, ...(wear && { wear }) }); } while (kind === 'arrow' && items.next === 'arrow');
  }
  /** Takes one thing from a place into the hands, or all arrows. Gives whether a hand was free. */
  take(p) {
    const { items } = this, s = this.slotAt(p); if (!s || !items.room(s.kind)) return false;
    do { items.give(s.kind, undefined, undefined, s.wear ?? 0); s.n--; } while (s.kind === 'arrow' && s.n && items.room('arrow')); if (!s.n) this.slots.splice(this.slots.indexOf(s), 1); return true;
  }
  /** Looks into the one on the back. */
  reach() { const it = { wear: this.id }; this.open(it); this.id = it.wear; }
  /** The hand that holds the tool that came from a side of the one on the back, or null. taken: what was taken from each side with the number keys. */
  outOf(p) { const { items } = this; return this.on && this.taken[p] ? items.order.find(h => items.held[h] === this.taken[p]) ?? null : null; }
  /** A number key: takes the tool from side p of the one on the back into the hands, or puts it back. The one from the other side goes back first. Gives why it can't, or null. */
  swap(p) {
    this.reach(); const { items } = this, other = 1 - p, s = this.slotAt(p), tools = items.order.filter(h => isTool(items.held[h])), away = (h, q) => { items.order.splice(items.order.indexOf(h), 1); items.order.push(h); this.put(q); this.taken[q] = null; };
    if (!s) { const h = this.outOf(p) ?? tools.findLast(h => h !== this.outOf(other)); if (!h) return 'No tool on that side of the backpack'; away(h, p); return null; }
    const fits = gone => { const rest = items.order.filter(h => h !== gone); return isBoth(s.kind) ? !rest.length : rest.length < 2 && !rest.some(h => isBoth(items.held[h])); }, open = !this.slotAt(other);
    let h = open ? this.outOf(other) : null; if (!fits(h)) h = tools.at(-1) ?? null; if (!fits(h)) return isBoth(s.kind) ? `The ${KINDS[s.kind].name} needs both hands empty` : 'Empty a hand first';
    this.slots.splice(this.slots.indexOf(s), 1); if (h) away(h, open ? other : p); items.give(s.kind, undefined, undefined, s.wear ?? 0); this.taken[p] = s.kind; return null;
  }
  /** Fills the gun in the hands from the magazines in the pockets, the emptiest first. mag: which kind. Gives whether there were any. */
  load(mag) {
    this.reach(); const { items } = this, list = this.slots.filter(s => magOf(s.kind)?.base === mag).sort((a, b) => magOf(a.kind).n - magOf(b.kind).n); let any = false;
    for (const s of list) { const h = items.needs(s.kind); if (!h || !KINDS[items.held[h]].gun) break; const left = items.drain(s.kind); any = true; if (left) s.kind = left; else this.slots.splice(this.slots.indexOf(s), 1); }
    return any;
  }
  /** How many magazines of a kind are in the one on the back. */
  spares(mag) { return this.on ? (this.packs[this.id] ?? []).filter(s => magOf(s.kind)?.base === mag).length : 0; }
  /** The arrows in the one on the back, or undefined, and one of them less. */
  get sheaf() { return this.on ? this.packs[this.id]?.find(s => s.kind === 'arrow') : undefined; }
  shed() { const { sheaf } = this; if (sheaf && !--sheaf.n) { const list = this.packs[this.id]; list.splice(list.indexOf(sheaf), 1); } }
  /** Draws the open ones with what is in them. list: [{ it, parent, x, y, z }], mark: { it, p, gap }: the one that is looked at, the place there, and whether that is where something would go. */
  show(list, mark) {
    for (const [it, v] of this.views) if (!list.some(o => o.it === it)) { v.group.removeFromParent(); this.views.delete(it); }
    for (const { it, parent, x, y, z } of list) {
      let v = this.views.get(it); if (!v) { v = { group: new THREE.Group(), key: '' }; this.views.set(it, v); const m = new THREE.Mesh(OPEN_PACK, SHELL); m.castShadow = m.receiveShadow = true; v.in = new THREE.Group(); v.group.add(m, v.in); }
      if (v.group.parent !== parent) parent.add(v.group); v.group.position.set(x, y, z); v.group.rotation.y = it.turn;
      const slots = this.packs[it.wear] ?? [], on = mark?.it === it ? mark : null, key = JSON.stringify([slots, on && [on.p, on.gap]]); if (key === v.key) continue; v.key = key; v.in.clear();
      for (const s of slots) this.fill(v.in, s, !!on && !on.gap && covers(s).includes(on.p));
      if (on?.gap) { const [px, pz] = PLACES[on.p], side = on.p < 2, pad = new THREE.Mesh(PAD, GHOST); pad.scale.set(side ? 0.1 : 0.2, 1, side ? 0.5 : 0.23); pad.position.set(px, side ? 0.06 : 0.1, pz); v.in.add(pad); }
    }
  }
  /** The things of one slot, made small enough for a pocket. */
  fill(group, s, on) {
    const { geometry, material } = handItem(s.kind), arrows = s.kind === 'arrow', big = on ? 1.15 : 1, [px, pz] = PLACES[s.p];
    for (let i = 0; i < s.n; i++) {
      const m = new THREE.Mesh(geometry, on ? bright(material) : material), low = layDown(s.kind, arrows ? Math.PI / 2 : 0, m.rotation); m.castShadow = m.receiveShadow = true;
      const box = new THREE.Box3().setFromObject(m, true); group.add(m);      // measured before it is in the backpack, whose own height would count too
      if (isTool(s.kind)) { m.position.set(px, 0.05 + low, pz); m.scale.setScalar(on ? 1.06 : 1); continue; }
      if (arrows) { m.position.set(0, 0.15 + Math.floor(i / 5) * 0.03, pz + (i % 5 - 2) * 0.035); m.scale.setScalar(0.72 * big); continue; }
      const size = box.getSize(new THREE.Vector3()), k = Math.min(1, 0.19 / size.x, 0.23 / size.z);
      m.scale.setScalar(k * big); m.position.set(px, 0.06 - box.min.y * k * big, pz);
    }
  }
}
const SHELL = new THREE.MeshLambertMaterial({ flatShading: true, vertexColors: true }), PAD = new THREE.BoxGeometry(1, 0.04, 1), lit = new Map();
const bright = m => { if (!lit.has(m)) { const b = m.clone(); b.color.multiplyScalar(1.9); lit.set(m, b); } return lit.get(m); };
/** The place in one that the middle of the look passes closest to. frame: { x, y, z, turn }, passes: how far it passes from some points. */
export const placeIn = (frame, passes) => PLACES.map((_, p) => [passes([packPoint(frame, p)]), p]).sort((a, b) => a[0] - b[0])[0][1];
