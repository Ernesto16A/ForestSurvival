// Felling trees. A tree takes a few blows, falls away from the player and leaves a stump. The branches come off first,
// then the trunk is cut into logs, piece by piece. The stump can be chopped away too, and the old trunks that
// already lie in the forest are cut into logs in the same way. The world grows the trees, this file remembers which are down.
import * as THREE from 'three';
import { cutDown, cutTrunk, obstaclesAt, obstaclesNear, setFelled, setNotched, setPlaced, treeParts, wearStump } from './world.js';
import { notched } from './notch.js';

const CUT = 0.4, NOTCH = 0.62, FALL = 1.7;      // height of the stump and of the axe's cut in metres, seconds until a tree is down
const BLOWS = { branches: 2, piece: 3, stump: 4 };
const pale = new THREE.MeshLambertMaterial({ color: '#d8b27c', flatShading: true });
const chipGeo = new THREE.TetrahedronGeometry(0.045);
const lambert = color => new THREE.MeshLambertMaterial({ color, flatShading: true });

export class Trees {
  constructor(scene, saved) {
    this.scene = scene; this.down = []; this.blows = new Map(); this.notches = new Map();
    this.chips = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(chipGeo, pale); m.visible = false; scene.add(m); return { m, v: new THREE.Vector3(), t: 9 }; });
    this.reset(saved);
  }
  reset(saved) {
    for (const d of this.down) this.discard(d); for (const id of [...this.notches.keys()]) this.heal(id);
    this.blows.clear(); this.felled = new Set(saved?.felled); this.dug = new Set(saved?.dug); this.cut = new Set(saved?.cut); setFelled(this.felled, this.dug, this.cut);      // dug: stumps that are gone. cut: pieces of old trunks that are
    this.down = (saved?.down ?? []).map(s => this.make(s)).filter(Boolean); this.settle();
  }
  /** Takes the cut away: the world draws the trunk again, or the tree falls. */
  heal(id) { const n = this.notches.get(id); if (!n) return; this.scene.remove(n.mesh); n.mesh.geometry.dispose(); this.notches.delete(id); setNotched(id, false); }
  discard(d) { this.scene.remove(d.group); d.group.traverse(m => { if (m.userData.own) m.geometry.dispose(); if (m.isMesh) [m.material].flat().forEach(x => x !== pale && x.dispose()); }); }

  /** A tree that is falling or lies on the ground. dir: the way it fell. left: which pieces of the trunk are still there. */
  make({ id, dir, left, branches = true, t = FALL }) {
    const tree = treeParts(id); if (!tree) return null;
    const long = tree.high - CUT, n = Math.min(5, Math.max(3, Math.round(long / 2))), each = long / n, wide = y => tree.thick * (1 - 0.5 * (y + 0.3) / (tree.high + 0.3));
    const group = new THREE.Group(), pivot = new THREE.Group(), crown = new THREE.Group(), pieces = [], bark = lambert(tree.color);
    group.position.set(tree.x, 0, tree.z); group.rotation.y = dir; group.add(pivot); pivot.add(crown);
    for (let i = 0; i < n; i++) {
      const a = CUT + i * each, geo = new THREE.CylinderGeometry(wide(a + each), wide(a), each, 7), m = new THREE.Mesh(geo, [bark, pale, pale]);
      m.position.y = (i + 0.5) * each; m.castShadow = m.receiveShadow = m.userData.own = true; pivot.add(m); pieces.push(m);
    }
    for (const p of tree.crown) {
      const m = new THREE.Mesh(p.geo, lambert(p.color)); m.matrixAutoUpdate = false; m.matrix.fromArray(p.m); m.matrix.elements[13] -= CUT;
      m.matrix.premultiply(new THREE.Matrix4().makeRotationY(-dir)); m.castShadow = m.receiveShadow = true; crown.add(m);
    }
    const d = { id, x: tree.x, z: tree.z, dir, left: left ?? pieces.map((_, i) => i), branches, t, group, pivot, crown, pieces, each, low: wide(CUT) };
    this.scene.add(group); this.pose(d);
    return d;
  }
  pose(d) {
    const u = Math.min(1, d.t / FALL), a = u < 0.86 ? (u / 0.86) ** 2.7 : 1 - Math.sin((u - 0.86) / 0.14 * Math.PI) * 0.025;      // slow at first, with a small bounce
    d.pivot.rotation.x = a * Math.PI / 2; d.pivot.position.set(0, CUT + (d.low * 0.8 - CUT) * a, 0.45 * a); d.crown.visible = d.branches;
    d.pieces.forEach((m, i) => { m.visible = d.left.includes(i); });
  }
  /** Middle of a piece of a fallen trunk. */
  spot(d, i) { const s = 0.45 + (i + 0.5) * d.each; return { x: d.x + Math.sin(d.dir) * s, z: d.z + Math.cos(d.dir) * s }; }
  /** Whether it lies on the ground. */
  landed(d) { return d.t >= FALL; }
  settle() {
    setPlaced('trunks', this.down.filter(d => d.t >= FALL).flatMap(d => d.left.flatMap(i => {
      const p = this.spot(d, i), k = Math.ceil(d.each / 0.4);
      return Array.from({ length: k }, (_, j) => { const s = ((j + 0.5) / k - 0.5) * d.each; return { x: p.x + Math.sin(d.dir) * s, z: p.z + Math.cos(d.dir) * s, r: d.low * 0.85, top: d.low * 1.6 }; });
    })));
  }

  /** What an axe could hit from here: [{ tree } standing, { stump } what is left of one, { old } a piece of a trunk that lay there from the start, or { d, i } a piece of a fallen one, points to aim at, how thick it is]. */
  reach(pos) {
    const out = [];
    for (const d of this.down) if (d.t >= FALL && Math.hypot(d.x - pos.x, d.z - pos.z) < 16) for (const i of d.left) {
      const p = this.spot(d, i), sx = Math.sin(d.dir), sz = Math.cos(d.dir), half = d.each / 2, s = Math.max(-half, Math.min(half, (pos.x - p.x) * sx + (pos.z - p.z) * sz)), at = s => ({ x: p.x + sx * s, y: d.low * 0.9, z: p.z + sz * s });
      const c = at(s); if (Math.hypot(c.x - pos.x, c.z - pos.z) - d.low < 1.25) out.push([{ d, i, ...c, y: d.low * 1.5 }, [-0.8, -0.4, 0, 0.4, 0.8].map(k => at(k * half)), d.low]);
    }
    const old = new Map();
    for (const o of obstaclesNear(pos.x, pos.z)) {
      if (o.trunk && Math.hypot(o.x - pos.x, o.z - pos.z) < 5) { if (old.has(o.trunk)) old.get(o.trunk).push(o); else old.set(o.trunk, [o]); continue; }
      if (!o.tree && !o.stump) continue;
      const dx = o.x - pos.x, dz = o.z - pos.z, l = Math.hypot(dx, dz) || 1e-3;
      if (o.stump) { if (l - o.r < 1.25) out.push([{ stump: o, x: o.x, z: o.z, y: o.top }, [{ x: o.x, y: 0.25, z: o.z }], o.r]); continue; }
      if (l - o.r < 1.25) out.push([{ tree: o, x: o.x - dx / l * o.r, z: o.z - dz / l * o.r, y: 0.7 }, [0.3, 0.8, 1.3, 1.8, 2.4, 3.2].map(y => ({ x: o.x, y, z: o.z })), o.r]);
    }
    for (const list of old.values()) {
      const far = o => Math.hypot(o.x - pos.x, o.z - pos.z), o = list.reduce((a, b) => far(b) < far(a) ? b : a); if (far(o) - o.r > 1.25) continue;
      out.push([{ old: { id: o.trunk, dir: o.way, x: list.reduce((n, p) => n + p.x, 0) / list.length, z: list.reduce((n, p) => n + p.z, 0) / list.length }, x: o.x, z: o.z, y: o.top }, list.map(p => ({ x: p.x, y: o.r, z: p.z })), o.r]);
    }
    return out;
  }
  /** One blow of the axe. power: for how many it counts. Gives what comes off, as things to put on the ground: [{ kind, x, z, turn }]. */
  strike(at, pos, power = 1) {
    this.spray(at, pos);
    if (at.tree) {
      const o = at.tree, n = (this.blows.get(o.tree) ?? 0) + power; this.blows.set(o.tree, n);
      const all = Math.round(o.r * 16); if (n >= all) { this.fell(o, pos); return []; }
      // Every blow takes a deeper wedge out of the trunk, on the side that was hit first.
      const old = this.notches.get(o.tree), dir = old?.dir ?? Math.atan2(at.x - o.x, at.z - o.z), trunk = old?.trunk ?? setNotched(o.tree, true), mesh = notched(trunk, dir, NOTCH, 0.08 + 0.5 * n / all);
      if (old) { this.scene.remove(old.mesh); old.mesh.geometry.dispose(); }
      this.scene.add(mesh); this.notches.set(o.tree, { mesh, dir, trunk });
      return [];
    }
    if (at.stump) {      // every blow leaves less of it
      const { stump: id } = at.stump, n = (this.blows.get(id) ?? 0) + power;
      if (n < BLOWS.stump) this.blows.set(id, n); else { this.blows.delete(id); this.dug.add(id); }
      wearStump(id, Math.max(0, 1 - n / BLOWS.stump)); return [];
    }
    if (at.old) {
      const { id, dir, x, z } = at.old, n = (this.blows.get(id) ?? 0) + power; if (n < BLOWS.piece) { this.blows.set(id, n); return []; }
      this.blows.delete(id); if (this.cut.has(id)) return []; this.cut.add(id); cutTrunk(id); return [{ kind: 'log', x, z, turn: -dir }];
    }
    const { d, i } = at; if (!d.left.includes(i)) return [];
    d.blows = (d.blowsOn === i || d.branches ? d.blows ?? 0 : 0) + power; d.blowsOn = i;
    if (d.branches) {
      if (d.blows < BLOWS.branches) return [];
      d.branches = false; d.blows = 0; this.pose(d);
      return [0, 1, 2].map(k => { const p = this.spot(d, d.pieces.length - 1 - k % 2), a = d.dir + (k % 2 ? 1.57 : -1.57); return { kind: 'stick', x: p.x + Math.sin(a) * (0.7 + k * 0.15), z: p.z + Math.cos(a) * (0.7 + k * 0.15), turn: k * 2 }; });
    }
    if (d.blows < BLOWS.piece) return [];
    d.blows = 0; d.left = d.left.filter(k => k !== i); const p = this.spot(d, i); this.pose(d);
    if (!d.left.length) { this.discard(d); this.down.splice(this.down.indexOf(d), 1); }
    this.settle();
    return [{ kind: 'log', ...p, turn: -d.dir }];
  }
  /** Takes everything of the forest away around a place at once: trees, stumps and old trunks. */
  clear(x, z, r) {
    const all = new Set(); for (let a = -r; a <= r; a += 8) for (let b = -r; b <= r; b += 8) for (const o of obstaclesAt(x + a, z + b)) if ((o.tree || o.stump || o.trunk) && !o.young && Math.hypot(o.x - x, o.z - z) < r) all.add(o);
    for (const o of all) { if (o.trunk) { this.cut.add(o.trunk); cutTrunk(o.trunk); } else { const id = o.tree ?? o.stump; if (o.tree) { this.heal(id); this.felled.add(id); cutDown(id); } this.blows.delete(id); this.dug.add(id); wearStump(id, 0); } }
    return all.size;
  }
  fell(o, pos) {
    // Away from the player, to the side if other trees stand in the way.
    const away = Math.atan2(o.x - pos.x, o.z - pos.z), others = obstaclesNear(o.x, o.z).filter(t => t.top > 1 && t !== o && Math.hypot(t.x - o.x, t.z - o.z) < 11);
    let dir = away, least = Infinity;
    for (const turn of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1]) {
      const a = away + turn, sx = Math.sin(a), sz = Math.cos(a), n = others.filter(t => { const s = (t.x - o.x) * sx + (t.z - o.z) * sz, side = Math.abs((t.x - o.x) * sz - (t.z - o.z) * sx); return s > 0 && s < 9 && side < t.r + 0.4; }).length;
      if (n < least) { least = n; dir = a; }
    }
    this.heal(o.tree);
    this.blows.delete(o.tree); this.felled.add(o.tree); cutDown(o.tree);
    const d = this.make({ id: o.tree, dir, t: 0 }); if (d) this.down.push(d);
  }
  /** mat: what the chips are made of, wood if left out. */
  spray(at, pos, mat = pale) {
    const dx = pos.x - at.x, dz = pos.z - at.z, l = Math.hypot(dx, dz) || 1; let n = 0;
    for (const c of this.chips) if (c.t > 0.9 && n++ < 7) {
      c.t = 0; c.m.material = mat; c.m.visible = true; c.m.position.set(at.x, at.y, at.z); c.v.set(dx / l * 1.2 + (Math.random() - 0.5) * 2.4, 1.4 + Math.random() * 1.8, dz / l * 1.2 + (Math.random() - 0.5) * 2.4);
    }
  }
  /** Moves the falling trees and the chips. */
  update(dt) {
    for (const c of this.chips) if (c.t <= 0.9) { c.t += dt; c.v.y -= 9 * dt; c.m.position.addScaledVector(c.v, dt); c.m.position.y = Math.max(0.03, c.m.position.y); c.m.rotation.x += dt * 9; c.m.rotation.y += dt * 7; if (c.t > 0.9) c.m.visible = false; }
    const landed = [];
    for (const d of this.down) if (d.t < FALL) { d.t += dt; this.pose(d); if (d.t >= FALL) { landed.push(d); this.settle(); } }
    return landed;
  }
  /** Where the grass should stay low: along the trunks close by. */
  clearings(pos) { return this.down.filter(d => Math.hypot(d.x - pos.x, d.z - pos.z) < 30).flatMap(d => d.left.map(i => ({ ...this.spot(d, i), wide: 1.5 }))); }
  save() { return { felled: [...this.felled], dug: [...this.dug], cut: [...this.cut], down: this.down.map(({ id, dir, left, branches }) => ({ id, dir, left, branches })) }; }
}
