// Fields: squares of ground that are loosened with the hoe and sown with wheat or corn, or planted with a carrot or a potato. It is ripe after a day of game time. Once it is
// cut the square is hard and full of stubble: the hoe has to loosen it again before the next seed. All squares are drawn at once, and so is all of one crop.
import * as THREE from 'three';
import { groundAt, join, obstaclesNear, setStrips } from './world.js';
import { CELL, fit } from './grid.js';
import { BLOCKED, GHOST } from './fires.js';

/** How much wheat one square gives, and how many game minutes it takes to get ripe. */
export const YIELD = 2, RIPEN = 1440;
/** What grows on fields: the seed it comes from, how high it is when it is ripe, its colour on the map, and how much one square gives if that isn't YIELD. Carrots and potatoes are their own seeds. */
export const CROPS = { wheat: { seed: 'seeds', high: 0.78, map: '#e3bf5e' }, corn: { seed: 'cornseed', high: 1.5, map: '#f2c230' }, carrot: { seed: 'carrot', high: 0.4, map: '#e8812f', gives: 3 }, potato: { seed: 'potato', high: 0.42, map: '#b98a4e', gives: 3 } };
/** Whether something is planted as it is, and no seed is left over from the harvest. */
export const isRoot = crop => CROPS[crop].seed === crop;
/** What grows from a seed, or undefined. */
export const cropOf = seed => Object.keys(CROPS).find(k => CROPS[k].seed === seed);
const HIGH = CROPS.wheat.high, FAR = 130, STEP = 0.02;      // HIGH: how high the stubble was. FAR: from how far it is drawn. STEP: how much it grows before it is drawn again
const soil = new THREE.MeshLambertMaterial({ color: '#7a5335', flatShading: true }), straw = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const loose = soil;
/** Four furrows in a square, a little uneven. */
const GROUND = (() => {
  const g = new THREE.PlaneGeometry(CELL, CELL, 16, 4).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), wave = Math.cos(x * Math.PI * 8) * -0.5 + 0.5, edge = Math.min(1, (0.5 - Math.abs(x)) * 16); p.setZ(i, 0.015 + edge * (0.012 + wave * 0.055 + (Math.sin(x * 50 + y * 37) * 0.5 + 0.5) * 0.012)); }
  g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g;
})();
/** The wheat of one square: stalks in the furrows, each with its ear. One metre high, which its size makes less. */
const WHEAT = (() => {
  const parts = [], color = [], add = (g, bottom, top) => { const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position; for (let i = 0; i < p.count; i++) { const c = bottom.clone().lerp(top, Math.min(1, Math.max(0, p.getY(i)))); color.push(c.r, c.g, c.b); } parts.push(n); };
  const low = new THREE.Color('#a39a45'), high = new THREE.Color('#dcae48'), ear = new THREE.Color('#eeb63c'), tip = new THREE.Color('#f7d071'); let k = 0;
  for (let a = 0; a < 4; a++) for (let b = 0; b < 6; b++) {
    const rnd = n => (Math.sin(++k * 12.99 * n) * 43758.5 % 1 + 1) % 1, x = (a - 1.5) * 0.25 + (rnd(1) - 0.5) * 0.09, z = (b - 2.5) * 0.165 + (rnd(2) - 0.5) * 0.09, tall = 0.86 + rnd(3) * 0.2, lean = (rnd(4) - 0.5) * 0.22, turn = rnd(5) * 6.28;
    const put = g => { g.rotateZ(lean); g.rotateY(turn); g.translate(x, 0, z); return g; }, stalk = new THREE.CylinderGeometry(0.01, 0.017, tall * 0.8, 3, 1, true); stalk.translate(0, tall * 0.4, 0); add(put(stalk), low, high);
    const head = new THREE.CylinderGeometry(0.014, 0.046, 0.27, 3, 1, true); head.translate(0, tall * 0.88, 0); add(put(head), k & 1 ? ear : tip, k & 1 ? ear : tip);
    const blade = new THREE.ConeGeometry(0.026, 0.42, 3, 1, true); blade.scale(1, 1, 0.3); blade.rotateZ(-0.5); blade.translate(0.09, 0.24, 0); add(put(blade), low, low);
  }
  const g = join(parts); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); return g;
})();
/** The corn of one square: six stalks with long leaves, a cob or two on each and a tassel on top. One metre high too. */
const CORN = (() => {
  const parts = [], color = [], add = (g, shade) => { const n = g.index ? g.toNonIndexed() : g, c = new THREE.Color(shade); for (let i = 0; i < n.attributes.position.count; i++) color.push(c.r, c.g, c.b); parts.push(n); }; let k = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) {
    const rnd = n => (Math.sin(++k * 7.77 * n) * 43758.5 % 1 + 1) % 1, x = (a - 0.5) * 0.5 + (rnd(1) - 0.5) * 0.1, z = (b - 1) * 0.33 + (rnd(2) - 0.5) * 0.09, tall = 0.88 + rnd(3) * 0.12, lean = (rnd(4) - 0.5) * 0.07, turn = rnd(5) * 6.28;
    const put = (g, shade) => { g.rotateZ(lean); g.rotateY(turn); g.translate(x, 0, z); add(g, shade); }, stalk = new THREE.CylinderGeometry(0.012, 0.022, tall * 0.9, 5, 1, true); stalk.translate(0, tall * 0.45, 0); put(stalk, '#8fae52');
    for (let i = 0; i < 5; i++) { const long = 0.3 - Math.abs(i - 1.5) * 0.035, up = new THREE.ConeGeometry(0.03, long, 3, 1, true); up.scale(1, 1, 0.3); up.rotateZ(-1.05 - i * 0.02); up.translate(long * 0.42, 0.045 + long * 0.2, 0); up.rotateY(i * 2.55); up.translate(0, tall * (0.14 + i * 0.145), 0); put(up, i & 1 ? '#7da344' : '#6b9440'); }
    for (let i = 0; i < 1 + (k & 1); i++) { const cob = new THREE.CylinderGeometry(0.018, 0.034, 0.12, 6), husk = new THREE.CylinderGeometry(0.041, 0.018, 0.07, 6); cob.translate(0, 0.06, 0); for (const g of [cob, husk]) { g.rotateZ(-0.35); g.translate(0.042, tall * (0.46 + i * 0.13), 0); g.rotateY(i * 3 + 1); } put(cob, '#f7c62f'); put(husk, '#a3bf60'); }
    for (let i = 0; i < 3; i++) { const g = new THREE.ConeGeometry(0.012, 0.15, 3, 1, true); g.translate(0, 0.075, 0); g.rotateZ(-0.38); g.rotateY(i * 2.1); g.translate(0, tall * 0.88, 0); put(g, '#dcc27a'); }
  }
  const g = join(parts); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); return g;
})();
/** Adds pieces in one colour each and joins them. */
function patch(fill) {
  const parts = [], color = []; let k = 0; fill((g, shade) => { const n = g.index ? g.toNonIndexed() : g, c = new THREE.Color(shade); for (let i = 0; i < n.attributes.position.count; i++) color.push(c.r, c.g, c.b); parts.push(n); }, n => (Math.sin(++k * 5.31 * n) * 43758.5 % 1 + 1) % 1);
  const g = join(parts); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); return g;
}
/** The carrots of one square: the orange tops look out of the furrows, with a tuft of thin leaves on each. */
const CARROTS = patch((add, rnd) => {
  for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) {
    const x = (a - 1.5) * 0.25 + (rnd(1) - 0.5) * 0.05, z = (b - 1) * 0.31 + (rnd(2) - 0.5) * 0.09, turn = rnd(3) * 6.28, tall = 0.82 + rnd(4) * 0.18, top = new THREE.CylinderGeometry(0.03, 0.045, 0.24, 6); top.translate(x, 0.1, z); add(top, '#e8762b');
    for (let i = 0; i < 5; i++) { const g = new THREE.ConeGeometry(0.038, tall * 0.8, 3, 1, true); g.scale(1, 1, 0.35); g.translate(0, tall * 0.4, 0); const p = g.attributes.position; for (let j = 0; j < p.count; j++) p.setX(j, p.getX(j) + (p.getY(j) / tall) ** 2 * (i ? 0.17 : 0.02)); g.rotateY(turn + (i && 0.4 + i * 1.57)); g.translate(x, 0.2, z); add(g, ['#6fa63f', '#86b84c', '#5f9638'][i % 3]); }
  }
});
/** The potatoes of one square: low bushes with broad leaves and a few white flowers. */
const POTATOES = patch((add, rnd) => {
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
    const x = (a - 0.5) * 0.5 + (rnd(1) - 0.5) * 0.06, z = (b - 0.5) * 0.48 + (rnd(2) - 0.5) * 0.06, turn = rnd(3) * 6.28;
    for (let i = 0; i < 11; i++) { const up = i < 6 ? 0 : i < 10 ? 1 : 2, a2 = turn + i * (up ? 1.57 : 1.05) + up * 0.5, far = [0.15, 0.09, 0][up], g = new THREE.OctahedronGeometry(0.1, 0); g.scale(1.05, 1.1, 0.75); g.rotateZ([-0.35, -0.2, 0][up]); g.translate(far, [0.27, 0.56, 0.8][up], 0); g.rotateY(a2); g.translate(x, 0, z); add(g, ['#4f8a3c', '#639c45', '#74ab4e'][(i + up) % 3]); }
    const stem = new THREE.CylinderGeometry(0.02, 0.03, 0.6, 4, 1, true); stem.translate(x, 0.3, z); add(stem, '#7c9a50');
    for (let i = 0; i < 2; i++) { const g = new THREE.ConeGeometry(0.034, 0.075, 5); g.rotateX(Math.PI); g.translate(0.05 + i * 0.03, 0.9 - i * 0.1, 0); g.rotateY(turn + 1 + i * 2.6); g.translate(x, 0, z); add(g, i ? '#e9dff0' : '#f7f3ea'); }
  }
});
const PLANTS = { wheat: WHEAT, corn: CORN, carrot: CARROTS, potato: POTATOES }, YOUNG = new THREE.Color('#7fae45'), RIPE = new THREE.Color('#ffffff'), DAMP = new THREE.Color('#bdb4ac'), HARD = new THREE.Color(1.55, 1.5, 1.35), STUBBLE = new THREE.Color('#d9c08a'), key = (x, z) => x + ',' + z;
const frame = (() => { const s = new THREE.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(p => new THREE.Vector2(...p))), h = new THREE.Path([[-0.44, -0.44], [-0.44, 0.44], [0.44, 0.44], [0.44, -0.44]].map(p => new THREE.Vector2(...p))); s.holes.push(h); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; })();

/** For how many minutes something has grown until now: twice as many since it was watered. */
export const grownFor = ({ at, wet, warm }, now) => now - at + (wet == null ? 0 : Math.max(0, now - wet) * (warm ? 2 : 1));      // warm: in a greenhouse, where water makes it grow three times as fast instead of twice

export class Fields {
  constructor(scene, saved) {
    this.scene = scene; this.list = []; this.map = new Map(); this.now = 0; this.wait = 0; this.room = 0;
    this.marker = new THREE.Mesh(frame, GHOST); this.marker.position.y = 0.07; this.marker.renderOrder = 2; this.marker.visible = false; scene.add(this.marker); this.reset(saved);
  }
  /** Each square is { x, z, at, wet, spent, crop }. crop: what grows there, see CROPS. spent: whether it was cut and the hoe wasn't there since. at: when it was sown, in game minutes, or null while it is empty. wet: when that was watered, or null. again: whether a farmer may put the same crop in once more: it was cut here, and nobody but a farmer loosened the ground since. */
  reset(saved) { this.list = (saved ?? []).map(([x, z, at = null, wet = null, spent = 0, crop = 'wheat', again = 0]) => ({ x, z, at, wet, spent: !!spent, crop: CROPS[crop] ? crop : 'wheat', again: !!again })); this.map = new Map(this.list.map(f => [key(f.x, f.z), f])); this.show(null); this.changed(); }
  save() { return this.list.map(f => f.at === null && f.again ? [f.x, f.z, null, null, +f.spent, f.crop, 1] : f.spent ? [f.x, f.z, null, null, 1, ...(isRoot(f.crop) ? [f.crop] : [])] : f.at === null ? [f.x, f.z] : f.crop !== 'wheat' ? [f.x, f.z, Math.round(f.at), f.wet === null ? null : Math.round(f.wet), 0, f.crop] : [f.x, f.z, Math.round(f.at), ...(f.wet === null ? [] : [Math.round(f.wet)])]); }
  changed() { setStrips('fields', this.list.map(f => ({ x: f.x, z: f.z, hw: 0.5, hl: 0.5 }))); this.wait = 0; }

  at(x, z) { return this.map.get(key(Math.floor(x) + 0.5, Math.floor(z) + 0.5)) ?? null; }
  /** How far the crop is, from 0 to 1. */
  growth(f) { return f.at === null ? 0 : Math.max(0, Math.min(1, grownFor(f, this.now) / RIPEN)); }
  sown(f) { return f.at !== null; }
  /** Whether a seed can go in. */
  ready(f) { return f.at === null && !f.spent; }
  ripe(f) { return f.at !== null && this.growth(f) >= 1; }
  hours(f) { return Math.max(1, Math.ceil((1 - this.growth(f)) * RIPEN / 60 / (f.wet === null ? 1 : f.warm ? 3 : 2))); }
  /** Water makes it grow twice as fast from then on. Once is enough. */
  dry(f) { return f.at !== null && f.wet === null && !this.ripe(f); }
  /** Rain at a time waters everything that isn't under a roof. */
  rain(at, roofed) { for (const f of this.list) if (this.dry(f) && !roofed(f.x, f.z)) { f.wet = Math.max(f.at, at); this.wait = 0; } }
  /** Tells it whether a square is in a greenhouse. What has grown so far stays. known: it was in one when the game was saved. */
  shelter(f, warm, known) { if (!!f.warm === warm) return; const was = f.at === null ? 0 : grownFor(f, this.now); f.warm = warm; if (f.at !== null && !known) f.at += grownFor(f, this.now) - was; this.wait = 0; }
  pour(f) { f.wet = this.now; this.wait = 0; }
  reach(pos) { return pos.y > 1 ? [] : this.list.filter(f => Math.hypot(f.x - pos.x, f.z - pos.z) < 2.3); }
  points(f) { const h = f.at === null ? 0 : CROPS[f.crop].high * (0.2 + 0.8 * this.growth(f)); return (h > 0.3 ? [0.08, h * 0.5, h * 0.9] : [0.08]).map(y => ({ x: f.x, y, z: f.z })); }
  /** Why something can't be built on some ground, or null. */
  keep({ x, z, hw, hl }) { return this.list.some(f => Math.abs(f.x - x) < hw + 0.45 && Math.abs(f.z - z) < hl + 0.45) ? 'A field is in the way. Dig it away with a shovel' : null; }

  /** The square that the hoe would loosen, for a place the player looks at, with the reason why it can't or null. Gives null when it is a field already, unless that has to be loosened again: then again is true. holes: what was dug and planted. */
  find(at, y, holes) {
    const { x, z } = fit(at.x, at.z, 0, [1, 1]), far = o => Math.hypot(o.x - x, o.z - z); const old = this.map.get(key(x, z)); if (old) return old.spent && y < 0.15 ? { x, z, problem: null, again: true } : null;
    const problem = y > 0.15 || groundAt(x, z) > 0.05 ? 'Fields only go on open ground' : obstaclesNear(x, z).some(o => !o.cart && !o.truck && (o.low ?? 0) < 1 && !(o.house && this.bed?.(x, z)) && far(o) < o.r + CELL * 0.6) || holes.some(o => far(o) < 1) ? 'Something is in the way' : null;
    return { x, z, problem };
  }
  show(spot) { const m = this.marker; m.visible = !!spot; if (spot) { m.position.x = spot.x; m.position.z = spot.z; m.material = spot.problem ? BLOCKED : GHOST; } }
  /** same: by a farmer, who puts the same crop in again. */
  till(x, z, same = false) { const old = this.map.get(key(x, z)); if (old) { old.spent = false; old.again &&= same; this.wait = 0; return old; } const f = { x, z, at: null, wet: null, spent: false, crop: 'wheat', again: false }; this.list.push(f); this.map.set(key(x, z), f); this.changed(); return f; }
  remove(f) { this.list.splice(this.list.indexOf(f), 1); this.map.delete(key(f.x, f.z)); this.changed(); }
  sow(f, crop = 'wheat') { f.crop = crop; f.at = this.now; f.wet = null; f.again = false; this.wait = 0; }
  /** Cuts what is ripe. Gives how much it is. */
  cut(f) { f.at = f.wet = null; f.spent = f.again = true; this.wait = 0; return CROPS[f.crop].gives ?? YIELD; }

  update(dt, now, pos) {
    this.now = now; if ((this.wait -= dt) > 0) return; this.wait = 1.5;
    const near = this.list.filter(f => Math.hypot(f.x - pos.x, f.z - pos.z) < FAR), grown = near.filter(f => f.at !== null || f.spent && !isRoot(f.crop)), bare = near.filter(f => f.spent && isRoot(f.crop));      // where something was pulled out there is no stubble
    const seen = near.length + ':' + Math.round(pos.x / 40) + ',' + Math.round(pos.z / 40) + ':' + near.reduce((sum, f) => sum + f.x * 3 + f.z * 7, 0) + ':' + grown.reduce((sum, f) => sum + (f.spent ? 0.53 : Math.floor(this.growth(f) / STEP) + 1 + (f.wet === null ? 0 : 0.37) + Object.keys(CROPS).indexOf(f.crop) * 0.19) * (f.x * 1.7 + f.z), 0) + ':' + bare.reduce((sum, f) => sum + f.x * 1.3 + f.z * 7.1, 0); if (seen === this.drawn) return; this.drawn = seen;
    if (near.length > this.room) {
      for (const m of [this.ground, ...Object.values(this.plants ?? {})]) if (m) { this.scene.remove(m); m.dispose(); } this.room = Math.ceil(near.length / 64) * 64 + 64;
      const [ground, ...plants] = [[GROUND, soil], ...Object.values(PLANTS).map(g => [g, straw])].map(([g, mat]) => { const m = new THREE.InstancedMesh(g, mat, this.room); m.frustumCulled = false; m.receiveShadow = true; m.setColorAt(0, RIPE); this.scene.add(m); return m; }); this.ground = ground; this.plants = Object.fromEntries(Object.keys(PLANTS).map((k, i) => [k, plants[i]]));
    }
    if (!this.ground) return; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3(), c = new THREE.Color();
    near.forEach((f, i) => { this.ground.setMatrixAt(i, m.makeScale(1, f.spent ? 0.3 : 1, 1).setPosition(f.x, 0, f.z)); this.ground.setColorAt(i, f.spent ? HARD : f.wet === null ? RIPE : DAMP); });
    const count = Object.fromEntries(Object.keys(PLANTS).map(k => [k, 0])); for (const f of grown) { const crop = f.spent ? 'wheat' : f.crop, mesh = this.plants[crop], i = count[crop]++, g = this.growth(f), h = f.spent ? 0.09 : CROPS[crop].high * (0.12 + 0.88 * Math.min(1, g * 1.25)); q.setFromAxisAngle(up, (Math.abs(Math.floor(f.x) * 3 + Math.floor(f.z) * 5) & 1) * Math.PI); mesh.setMatrixAt(i, m.compose(at.set(f.x, 0.02, f.z), q, size.set(1, h, 1))); mesh.setColorAt(i, f.spent ? STUBBLE : c.copy(YOUNG).lerp(RIPE, Math.max(0, (g - 0.55) / 0.45))); }
    this.ground.count = near.length; for (const crop in count) this.plants[crop].count = count[crop]; for (const o of [this.ground, ...Object.values(this.plants)]) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true;
  }
}
/** For readying the shaders at the start. */
export function fieldModels() { return [[GROUND, soil], ...Object.values(PLANTS).map(g => [g, straw])].map(([g, mat]) => { const m = new THREE.InstancedMesh(g, mat, 1); m.setColorAt(0, RIPE); m.setMatrixAt(0, new THREE.Matrix4()); return m; }); }
