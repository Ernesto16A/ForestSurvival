// The courier: body, animation and movement.
import * as THREE from 'three';
import { settings } from './settings.js';
import { OPEN_LAPTOP, drawnBow, nock, inBarrel, baseOf, handItem, isBoth, isPart, isTool, KINDS } from './items.js';
import { TALL, aloft, bedUnder, groundAt, houseCollide, obstaclesNear, solids } from './world.js';
import { rampUnder } from './ramps.js';

export const MOVE = { walk: 2.8, run: 6.4, sneak: 1.5, accel: 11, airAccel: 3, jump: 5.4, gravity: 15, radius: 0.32 };

const paint = c => new THREE.MeshLambertMaterial({ color: c });
const C = { jacket: paint('#b8391f'), trouser: paint('#3b4650'), boot: paint('#3a261a'), skin: paint('#c98a62'), hair: paint('#2e1d14'),
  pack: paint('#c9932e'), strap: paint('#5a3b20'), roll: paint('#5d7a68'), scarf: paint('#efe0bb'), eye: paint('#1c1410') };

function part(parent, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function joint(parent, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  return g;
}
const UNSEEN = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12);
const ball = new THREE.SphereGeometry(1, 18, 14);
const box = new THREE.BoxGeometry(1, 1, 1);

function buildBody() {
  const root = new THREE.Group(), hips = joint(root, 0, 0.88, 0), chest = joint(hips, 0, 0.06, 0);
  part(hips, ball, C.trouser, 0, 0, 0, 0.175, 0.14, 0.135);
  part(chest, capsule(0.18, 0.26), C.jacket, 0, 0.27, 0, 1.06, 1, 0.8);
  part(chest, new THREE.CylinderGeometry(0.185, 0.205, 0.12, 14), C.jacket, 0, 0.03, 0, 1, 1, 0.8);
  part(chest, new THREE.TorusGeometry(0.1, 0.05, 8, 16), C.scarf, 0, 0.56, 0.01).rotation.x = Math.PI / 2;
  part(chest, box, C.scarf, 0.07, 0.43, 0.165, 0.075, 0.22, 0.025).rotation.z = 0.12;

  const head = joint(chest, 0, 0.6, 0); head.scale.setScalar(1.14);
  part(head, ball, C.skin, 0, 0.14, 0, 0.125, 0.145, 0.13);
  part(head, ball, C.skin, 0, 0.12, 0.13, 0.022, 0.026, 0.028);
  part(head, ball, C.eye, 0.047, 0.15, 0.118, 0.014, 0.019, 0.01);
  part(head, ball, C.eye, -0.047, 0.15, 0.118, 0.014, 0.019, 0.01);
  part(head, ball, C.hair, 0, 0.15, -0.025, 0.137, 0.145, 0.125);
  part(head, new THREE.SphereGeometry(0.15, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), C.roll, 0, 0.18, -0.005, 1, 0.95, 1);
  part(head, new THREE.TorusGeometry(0.143, 0.024, 8, 22), C.roll, 0, 0.185, -0.005).rotation.x = Math.PI / 2;
  part(head, ball, C.scarf, 0, 0.335, -0.005, 0.04, 0.04, 0.04);

  // The pack rides on its own joint so that it can bounce.
  const pack = joint(chest, 0, 0.3, -0.16), straps = [];
  part(pack, box, C.pack, 0, 0, -0.1, 0.33, 0.42, 0.19);
  part(pack, box, C.strap, 0, 0.16, -0.105, 0.345, 0.13, 0.205);
  part(pack, box, C.pack, 0, -0.08, -0.21, 0.22, 0.17, 0.05);
  part(pack, capsule(0.075, 0.32), C.roll, 0, 0.285, -0.1).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    part(pack, box, C.strap, s * 0.11, 0.285, -0.1, 0.03, 0.165, 0.165);
    const strap = part(chest, box, C.strap, s * 0.105, 0.33, 0.137, 0.04, 0.3, 0.02);
    strap.rotation.x = -0.05; straps.push(strap);
  }

  const limbs = {};
  for (const [name, s] of [['L', 1], ['R', -1]]) {
    const arm = joint(chest, s * 0.215, 0.45, 0);
    part(arm, capsule(0.062, 0.2), C.jacket, 0, -0.12, 0);
    const fore = joint(arm, 0, -0.27, 0);
    part(fore, capsule(0.053, 0.17), C.jacket, 0, -0.1, 0);
    part(fore, ball, C.skin, 0, -0.245, 0, 0.05, 0.062, 0.05);
    const leg = joint(hips, s * 0.095, -0.03, 0);
    part(leg, capsule(0.085, 0.26), C.trouser, 0, -0.2, 0);
    const shin = joint(leg, 0, -0.41, 0);
    part(shin, capsule(0.067, 0.22), C.trouser, 0, -0.13, 0);
    part(shin, new THREE.CylinderGeometry(0.083, 0.078, 0.2, 12), C.boot, 0, -0.27, 0);
    const foot = joint(shin, 0, -0.35, 0);
    part(foot, capsule(0.068, 0.12), C.boot, 0, -0.022, 0.05, 1, 1, 0.95).rotation.x = Math.PI / 2;
    limbs[name] = { arm, fore, leg, shin, foot, s };
  }
  return { root, hips, chest, head, pack, straps, limbs };
}

/** Joins what moves together into one shape, so that someone takes few draws. look: { coat, hat }, the colours of someone who isn't the player. */
const outfits = new Map(), CLOTH = new THREE.MeshLambertMaterial({ vertexColors: true });
function dress(body, { coat, hat }) {
  body.pack.removeFromParent(); for (const s of body.straps) s.removeFromParent(); body.straps = [];
  const joints = []; body.root.traverse(o => { if (o.isGroup) joints.push(o); });
  joints.forEach((g, i) => {
    const meshes = g.children.filter(o => o.isMesh), key = coat + hat + i; if (!meshes.length) return;
    if (!outfits.has(key)) {
      const position = [], normal = [], color = [], c = new THREE.Color();
      for (const m of meshes) {
        m.updateMatrix(); const geo = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix); c.copy(m.material === C.jacket ? c.set(coat) : m.material === C.roll ? c.set(hat) : m.material.color);
        for (const v of geo.attributes.position.array) position.push(v); for (const v of geo.attributes.normal.array) normal.push(v); for (let n = 0; n < geo.attributes.position.count; n++) color.push(c.r, c.g, c.b);
      }
      const geo = new THREE.BufferGeometry(); for (const [name, list] of Object.entries({ position, normal, color })) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, 3)); outfits.set(key, geo);
    }
    for (const m of meshes) g.remove(m); const one = new THREE.Mesh(outfits.get(key), CLOTH); one.castShadow = one.receiveShadow = true; g.add(one);
  });
}

const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

// ---------- the run ----------
// One full cycle of a leg, from the foot landing (0) to it landing again (1), as [time, degrees].
// The foot is on the ground until LIFT. After that both feet are in the air for a moment, which is what makes it a run.
const LIFT = 0.33;
const cycle = keys => {
  const n = keys.length, at = i => [keys[(i % n + n) % n][0] + Math.floor(i / n), keys[(i % n + n) % n][1]];
  const table = Array.from({ length: 129 }, (_, k) => {
    const t = k / 128; let i = 0; while (i < n - 1 && keys[i + 1][0] <= t) i++;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], w = c[0] - b[0], u = (t - b[0]) / w;
    const m0 = (c[1] - a[1]) / (c[0] - a[0]) * w, m1 = (d[1] - b[1]) / (d[0] - b[0]) * w;
    return ((2 * u ** 3 - 3 * u * u + 1) * b[1] + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * c[1] + (u ** 3 - u * u) * m1) * Math.PI / 180;
  });
  return t => { const x = (t - Math.floor(t)) * 128, i = x | 0; return table[i] + (table[i + 1] - table[i]) * (x - i); };
};
const RUN = {
  thigh: cycle([[0, 32], [0.15, 10], [LIFT, -22], [0.45, -14], [0.63, 34], [0.78, 62], [0.91, 46]]),       // + is forward
  knee: cycle([[0, 20], [0.15, 40], [LIFT, 16], [0.45, 72], [0.6, 112], [0.76, 98], [0.91, 36]]),
  foot: cycle([[0, 6], [0.15, -28], [LIFT, 14], [0.45, 32], [0.7, 12], [0.91, -2]]),                       // + is toes down
};
/** Hip height that keeps the standing foot on the ground, t into a leg's cycle. */
const stance = t => {
  const a = RUN.thigh(t), toe = Math.min(1, Math.max(0, (t - 0.18) / (LIFT - 0.18)));
  return 0.03 + 0.41 * Math.cos(a) + 0.44 * Math.cos(a - RUN.knee(t)) + 0.07 * toe * toe;
};
const LAND_Y = stance(0), LIFT_Y = stance(LIFT);
function runHeight(t) {
  const h = (t - Math.floor(t)) % 0.5;
  if (h < LIFT) return stance(h);
  const u = (h - LIFT) / (0.5 - LIFT);
  return LIFT_Y + (LAND_Y - LIFT_Y) * u + 4 * u * (1 - u) * 0.055;
}
const mix = (a, b, t) => a + (b - a) * t;

/** Some planks on one another, to carry. */
function pileOf(n) { const pile = new THREE.Group(); for (let i = 0; i < n; i++) { const m = handItem('plank'); m.position.z = (i + 1 - n) * 0.052; m.rotation.z = (i % 2) * 0.03; pile.add(m); } return pile; }
/** Where parts are held, in front of the chest. */
/** Whether an edge of a loading area has a rail that holds the player, see wall in vehicle.js. A cart is open at the back only. */
const railed = (bed, end, sign, at) => bed.wall ? bed.wall(end, sign, at) : !(end && sign < 0 && bed.back);
const CARRIED = { beam: [0, 0.3, 0.5], wheel: [0, 0.17, 0.6], engine: [0, 0.27, 0.5], panel: [0, 0.15, 0.55], tank: [0, 0.27, 0.48], hitch: [0, 0.22, 0.42], pallet: [0, 0.02, 0.56], crate: [0, 0.16, 0.5], barrel: [0, 0.14, 0.46] };

export class Player {
  /** look: the colours of someone else than the player, see dress. */
  constructor(x, z, look) {
    this.body = buildBody(); if (look) dress(this.body, look); this.object = this.body.root;
    this.pos = new THREE.Vector3(x, groundAt(x, z), z); this.vel = new THREE.Vector3();
    this.facing = Math.PI; this.grounded = true; this.phase = 0; this.air = 0; this.land = 0; this.time = 0; this.sneaks = false; this.low = 0;      // sneaks: whether it crouches. low: how far down it is, from 0 to 1
   
    this.hasPack = false; this.showPack(false); this.hands = {};
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  get altitude() { return this.pos.y - groundAt(this.pos.x, this.pos.z, this.pos.y); }

  /** wish: direction on the ground, length 0 to 1, already relative to the camera.
   *  look: in first person, the direction the player looks, which the body then keeps to. */
  update(dt, wish, run, jump, look) {
    const { pos, vel } = this, top = this.heavy ? MOVE.walk * 0.62 : this.sneaks ? MOVE.sneak : this.tension ? MOVE.walk * 0.7 : run ? MOVE.run : MOVE.walk;      // slow with a log
    const k = 1 - Math.exp(-(this.grounded ? MOVE.accel : MOVE.airAccel) * dt);
    vel.x += (wish.x * top - vel.x) * k; vel.z += (wish.z * top - vel.z) * k;
    if (jump && this.grounded && !this.heavy) { vel.y = MOVE.jump; this.grounded = false; this.climb = this.upTo(wish); if (this.climb) vel.y = this.climb.speed; }
    if (this.climb && this.grounded) this.climb = null;
    if (this.climb) { vel.x = this.climb.x * this.climb.go; vel.z = this.climb.z * this.climb.go; }
    const wasX = pos.x, wasZ = pos.z;

    pos.x += vel.x * dt; pos.z += vel.z * dt;
    let floor = -Infinity;
    for (const o of aloft.length ? [...obstaclesNear(pos.x, pos.z), ...aloft] : obstaclesNear(pos.x, pos.z)) {
      if (o.truck || o.house || o.bed || o.hall) continue;      // their real shapes come below
      if (o.up && pos.y + 1.7 < o.low) continue;      // on the floor above, or under a conveyor
      const dx = pos.x - o.x, dz = pos.z - o.z, min = o.r + MOVE.radius;
      if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
      const d = Math.hypot(dx, dz) || 0.001;
      if (d >= min) continue;
      if (pos.y > o.top - 0.2) { if (d < o.r && o.top !== TALL) floor = Math.max(floor, o.top); continue; }  // standing on a rock, or on the floor above something tall
      const nx = dx / d, nz = dz / d, into = vel.x * nx + vel.z * nz;
      pos.x = o.x + nx * min; pos.z = o.z + nz * min;
      if (into < 0) { vel.x -= into * nx; vel.z -= into * nz; }
    }
    for (const t of solids) if (t.bed) { const ramp = rampUnder(t, pos); floor = Math.max(floor, this.onBed(t, wasX, wasZ), ramp); if (ramp > pos.y) pos.y = ramp; }
    for (const t of solids) if (!(pos.y + 1.7 < t.pos.y)) for (const b of t.parts) {
      const dx = pos.x - t.pos.x, dz = pos.z - t.pos.z, { sin, cos } = t;
      const side = dx * cos - dz * sin - (b.x ?? 0), along = dx * sin + dz * cos - b.z;
      const ps = b.hw + MOVE.radius - Math.abs(side), pa = b.hl + MOVE.radius - Math.abs(along);
      if (ps <= 0 || pa <= 0) continue;
      if (pos.y > t.pos.y + b.top - 0.2) { if (ps > MOVE.radius && pa > MOVE.radius) floor = Math.max(floor, t.pos.y + b.top); continue; }
      const s = ps < pa ? Math.sign(side) || 1 : 0, a = ps < pa ? 0 : Math.sign(along) || 1;
      const nx = s * cos + a * sin, nz = -s * sin + a * cos, depth = Math.min(ps, pa), into = vel.x * nx + vel.z * nz;
      pos.x += nx * depth; pos.z += nz * depth;
      if (into < 0) { vel.x -= into * nx; vel.z -= into * nz; }
    }
    houseCollide(pos, vel, MOVE.radius);
    floor = Math.max(floor, groundAt(pos.x, pos.z, pos.y));
    vel.y -= MOVE.gravity * dt; pos.y += vel.y * dt;
    // Stick to the ground when walking downhill, but not when stepping off something tall.
    if (pos.y <= floor || (this.grounded && pos.y - floor < 0.3)) {
      if (!this.grounded) this.land = Math.min(1, -vel.y / 7);
      pos.y = floor; vel.y = 0; this.grounded = true;
    } else this.grounded = false;

    if (look !== undefined) { this.facing = look; this.turn = 0; }
    else if (this.speed > 0.25 && Math.hypot(wish.x, wish.z) > 0.05) {
      let d = Math.atan2(vel.x, vel.z) - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.turn = d; this.facing += d * (1 - Math.exp(-11 * dt));
    } else this.turn = 0;
    // Walking backwards, which only first person does, plays the steps in reverse.
    this.back = vel.x * Math.sin(this.facing) + vel.z * Math.cos(this.facing) < -0.3 * this.speed;
    this.animate(dt);
  }

  /** A jump towards a loading area goes just high enough to get over its rails. Gives the way there and the speed upwards, or null. */
  upTo(wish) {
    const { pos } = this, go = Math.hypot(wish.x, wish.z) > 0.05 ? Math.atan2(wish.x, wish.z) : this.facing;
    for (const t of solids) {
      if (!t.bed || bedUnder(pos.x, pos.z, pos.y) || pos.y > t.pos.y + 0.6) continue;
      const { side, along } = this.own(t, pos.x, pos.z), { bed } = t, ps = Math.abs(side) - bed.hw, pa = Math.abs(along) - bed.hl; if (Math.max(ps, pa) > 1.7 || Math.min(ps, pa) > 0 || along > bed.hl) continue;
      const shut = ps > pa ? railed(bed, false, Math.sign(side), along) : railed(bed, true, -1, side), s = ps > pa ? -Math.sign(side) : 0, a = ps > pa ? 0 : 1, x = s * t.cos + a * t.sin, z = -s * t.sin + a * t.cos; if (Math.sin(go) * x + Math.cos(go) * z < 0.5) continue;
      const inX = s ? -s * (bed.hw - 0.45) : side, inA = s ? along : 0.45 - bed.hl, over = t.pos.y - pos.y + Math.max(shut ? bed.rim : bed.high, bed.high + bed.top(inX, inA) - 0.2) + 0.08;
      if (over < 1.65) return { x, z, go: Math.max(2.6, (Math.max(ps, pa) + 0.8) / 0.66), speed: Math.sqrt(2 * MOVE.gravity * Math.max(0.95, over)) };
    }
    return null;
  }
  /** Where a place is, measured from the middle of a loading area. */
  own(t, x, z) { const dx = x - t.pos.x, dz = z - t.pos.z; return { side: dx * t.cos - dz * t.sin, along: dx * t.sin + dz * t.cos - t.bed.along }; }
  /** Keeps the player on a loading area or out of it. Its rails hold them unless they jump, and so does a load that is too high to step on. Gives how high they stand there. */
  onBed(t, wasX, wasZ) {
    const { pos, vel } = this, { bed } = t, R = MOVE.radius, y = pos.y - t.pos.y, was = this.own(t, wasX, wasZ), now = this.own(t, pos.x, pos.z), inside = p => Math.abs(p.side) < bed.hw && Math.abs(p.along) < bed.hl, low = p => bed.high + bed.top(p.side, p.along) < y + 0.35;
    const move = (side, along) => {      // to another place, and not further that way
      const ds = side - now.side, da = along - now.along, d = Math.hypot(ds, da); if (d < 1e-6) return; const nx = (ds * t.cos + da * t.sin) / d, nz = (da * t.cos - ds * t.sin) / d, into = vel.x * nx + vel.z * nz;
      pos.x += nx * d; pos.z += nz * d; if (into < 0) { vel.x -= into * nx; vel.z -= into * nz; } now.side = side; now.along = along;
    };
    if (inside(was) && y > bed.high - 0.25) {
      const far = (end, sign, at, edge) => railed(bed, end, sign, at) ? edge - R : 99;      // how far the player can go to one side, which is over the edge where a panel is off
      if (y < bed.rim - 0.15) move(Math.max(-far(false, -1, now.along, bed.hw), Math.min(far(false, 1, now.along, bed.hw), now.side)), Math.max(-far(true, -1, now.side, bed.hl), Math.min(far(true, 1, now.side, bed.hl), now.along)));
      if (inside(now) && !low(now) && low(was)) { if (low({ side: now.side, along: was.along })) move(now.side, was.along); else if (low({ side: was.side, along: now.along })) move(was.side, now.along); else move(was.side, was.along); }
      return inside(now) ? t.pos.y + bed.high + bed.top(now.side, now.along) : -Infinity;
    }
    const ps = bed.hw + R - Math.abs(now.side), pa = bed.hl + R - Math.abs(now.along); if (ps <= 0 || pa <= 0) return -Infinity;
    const end = pa < ps, open = !railed(bed, end, Math.sign(end ? now.along : now.side), end ? now.side : now.along); if (y > (open ? bed.high - 0.2 : bed.rim - 0.15) && low(now)) { if (!inside(now)) return -Infinity; this.climb = null; return t.pos.y + bed.high + bed.top(now.side, now.along); }
    if (end) move(now.side, Math.sign(now.along || 1) * (bed.hl + R)); else move(Math.sign(now.side || 1) * (bed.hw + R), now.along);
    return -Infinity;
  }

  /** Walks between the shafts of a handcart, which decides where the player goes. */
  pull(dt, x, z, cart, vx, vz) {
    const d = cart.turn - this.facing; this.facing += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-14 * dt));
    this.vel.set(vx, 0, vz); this.pos.x = x; this.pos.z = z; this.pos.y = groundAt(x, z); this.grounded = true; this.turn = 0; this.back = cart.v < -0.05;
    this.animate(dt);
  }

  /** Swings a tool that is held once. takeHit() is true at the moment it lands. */
  swing(kind) { this.swinging = 1e-6; this.hit = false; this.arm = this.hands.R?.kind === kind ? 'R' : 'L'; this.digs = baseOf(kind) === 'shovel'; this.cuts = baseOf(kind) === 'sword'; }
  /** Lets go of an arrow: the bow is held out and the other hand is back at the ear, for a moment. */
  shoot() { this.loosed = 1; this.tension = 0; }
  /** A shot with a pistol or rifle. It is held out for a moment, and kicks back. lift: how far up it points. */
  fire(lift) { this.recoil = 1; this.pointing = 1.4; this.gaze = lift; }
  // gaze: how far up the crosshair is, from -PI / 2 to PI / 2, set from outside all the time. A gun and a bow point there.
  gaze = 0;
  /** In first person: turns arms around the eyes, so that what they hold stays where it is in the view when that goes up or down. */
  follow(...arms) {
    const { chest } = this.body; this.object.updateMatrixWorld(true); const eye = chest.worldToLocal(this.object.localToWorld(new THREE.Vector3(0, 1.7 - this.low * 0.42, 0.13))), tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -this.gaze);
    for (const { arm } of arms) { arm.position.sub(eye).applyQuaternion(tilt).add(eye); arm.quaternion.premultiply(tilt); }
  }
  /** Holds a gun out after a shot. The other hand goes under a rifle. */
  level(b, dt) {
    this.recoil = Math.max(0, (this.recoil ?? 0) - dt / 0.16); this.pointing = Math.max(0, (this.pointing ?? 0) - dt); const side = ['R', 'L'].find(h => KINDS[this.hands[h]?.kind]?.gun); if (!side) { this.pointing = 0; return; }
    const { mesh, kind } = this.hands[side], long = kind === 'rifle', arm = b.limbs[side], off = b.limbs[side === 'R' ? 'L' : 'R'], k = Math.min(1, this.pointing / 0.3), up = Math.max(-1.1, Math.min(1.2, this.gaze)), back = this.recoil; if (!long && !this.headless) arm.arm.rotation.x -= (up + 0.3) * (1 - k); if (long) this.shoulder(b, arm, off, mesh, k, up, back); if (long || !this.pointing) return;
    if (this.headless) { arm.arm.position.z -= back * 0.05; mesh.rotation.x -= back * 0.14; return; }
    arm.arm.rotation.x = mix(arm.arm.rotation.x, -1.45 - up, k); arm.arm.rotation.y = -arm.s * 0.2 * k; arm.arm.rotation.z = mix(arm.arm.rotation.z, 0, k); arm.fore.rotation.x = mix(arm.fore.rotation.x, -0.12 - back * 0.2, k); mesh.rotation.x = mix(mesh.rotation.x, Math.PI / 2 + 1.57 - back * 0.1, k);
  }
  /** A rifle in both hands: in front of the chest, and level after a shot. The other hand is under its barrel. */
  shoulder(b, arm, off, mesh, k, up, back) {
    if (this.headless) { arm.arm.position.x = arm.s * 0.27; arm.arm.position.z -= 0.04 + back * 0.04; arm.arm.rotation.x -= 0.02; mesh.rotation.x -= back * 0.05; mesh.rotation.z = arm.s * 0.05; }
    else { arm.arm.rotation.x = mix(-0.15, -0.7 - up, k); arm.arm.rotation.y = 0; arm.arm.rotation.z = arm.s * 0.12; arm.fore.rotation.x = mix(-1.15, -0.87 - back * 0.1, k); mesh.rotation.x = mix(2.6, Math.PI / 2 + 1.57 - back * 0.05, k); mesh.rotation.z = arm.s * mix(0.75, 0.12, k); }
    this.object.updateMatrixWorld(true); this.reachFor(off, mesh.localToWorld(new THREE.Vector3(0, 0.27, 0.01)), this.headless ? -0.1 : 0.17);
  }
  /** Holds the bow drawn: one arm out, the other hand at the string. pull: how far, from 0 to 1. lift: how far up it points. */
  stretch(b, dt) {
    for (const l of Object.values(b.limbs)) l.arm.position.x = l.s * 0.215;
    const side = ['R', 'L'].find(h => this.hands[h]?.kind === 'bow'); if (!side) { this.ready = 0; return; }
    const { mesh } = this.hands[side], other = side === 'R' ? 'L' : 'R', arm = b.limbs[side], off = b.limbs[other], pull = this.tension ?? 0; this.ready = pull ? Math.min(1, (this.ready ?? 0) + dt / 0.16) : 0;
    const shape = drawnBow(pull); if (mesh.geometry !== shape) mesh.geometry = shape; if (!pull) { mesh.rotation.z = 0; return; } const k = this.ready, up = this.lift ?? 0;
    if (this.hands[other]) this.hands[other].mesh.visible = false;      // the arrow is on the string now
    if (this.headless) { arm.arm.rotation.y = -arm.s * 0.28 * k; mesh.rotation.x -= 0.02 * k; mesh.rotation.z = arm.s * 0.16 * k; }
    else { arm.arm.rotation.x = mix(arm.arm.rotation.x, -1.5 - up, k); arm.arm.rotation.y = -arm.s * 0.12 * k; arm.arm.rotation.z = mix(arm.arm.rotation.z, 0, k); arm.fore.rotation.x = mix(arm.fore.rotation.x, -0.05, k); mesh.rotation.x = mix(mesh.rotation.x, 1.55, k); }
    off.arm.rotation.x = mix(off.arm.rotation.x, (this.headless ? -1.25 : -1.45) - up * !this.headless + pull * 0.15, k); off.fore.rotation.x = mix(off.fore.rotation.x, this.headless ? -0.55 : -0.5 - pull * 1.3, k); off.arm.rotation.z = mix(off.arm.rotation.z, off.s * 0.35 * pull * !this.headless, k);
    this.object.updateMatrixWorld(true); const hand = off.fore.localToWorld(new THREE.Vector3(0, -0.29, 0)), string = mesh.localToWorld(new THREE.Vector3(0, 0, nock(pull)));
    const parent = off.arm.parent, move = parent.worldToLocal(string).sub(parent.worldToLocal(hand)).multiplyScalar(k); if (!this.headless) move.clampLength(0, 0.22); off.arm.position.add(move);
  }
  /** Tips the watering can for a moment. */
  pour() { this.pouring = 0; }
  takeHit() { const h = this.hit; this.hit = false; return h; }

  /** held: what is in each hand, { L, R }, a kind of item or null. */
  hold(held) {
    for (const h of ['L', 'R']) {
      const n = held[h] === 'plank' ? held.n ?? 1 : 1; if ((this.hands[h]?.kind ?? null) === held[h] && (!held[h] || this.hands[h].n === n)) continue;
      this.hands[h]?.mesh.removeFromParent(); this.hands[h] = null;
      if (!held[h]) continue;
      const mesh = n > 1 ? pileOf(n) : handItem(held[h]); mesh.position.set(0, held[h] === 'stone' || held[h].endsWith('ore') || held[h] === 'coal' || held[h] === 'sand' || held[h] === 'wool' ? -0.31 : held[h] === 'meat' || held[h] === 'egg' || held[h] === 'feather' || held[h] === 'bone' || held[h] === 'mushroom' || held[h] === 'medicine' || held[h] === 'potato' || held[h] === 'berries' || held[h] === 'baked' || held[h] === 'friedegg' || held[h] === 'cooked' || held[h] === 'iron' || held[h] === 'copper' || held[h] === 'zinc' || held[h] === 'brass' || held[h] === 'wire' || held[h] === 'cable' || held[h] === 'circuit' || held[h] === 'screen' || held[h] === 'laptop' || held[h].endsWith('phone') || held[h] === 'turbo' || held[h] === 'hose' || held[h] === 'steel' || held[h].endsWith('bottle') || baseOf(held[h]).endsWith('mag') ? -0.3 : -0.265, 0.03);
      if (held[h] === 'log') { mesh.rotation.set(0, 0, Math.PI / 2); mesh.position.set(0, 0.2, 0.4); this.body.chest.add(mesh); } else if (held[h] === 'plank') { mesh.rotation.set(-Math.PI / 2 + 0.12, 0, Math.PI / 2, 'YXZ'); mesh.position.set(0, 0.15, 0.4); this.body.chest.add(mesh); } else if (held[h].endsWith('side')) { mesh.rotation.set(0, 0, Math.PI / 2); mesh.position.set(-0.34, 0.02, 0.3); this.body.chest.add(mesh); } else if (isPart(held[h])) {      // a long panel is carried along the side, pointing ahead
         const [x, y, z] = CARRIED[baseOf(held[h])]; if (held[h].endsWith('end')) mesh.rotation.set(Math.PI / 2 - 0.2, Math.PI / 2, 0); else mesh.rotation.set(0.12, ['beam', 'panel', 'tank', 'pallet'].includes(baseOf(held[h])) ? Math.PI / 2 : 0, 0); mesh.position.set(x, y, z); this.body.chest.add(mesh); } else this.body.limbs[h].fore.add(mesh); this.hands[h] = { kind: held[h], n, mesh, raise: 0 };
    }
  }

  get heavy() { return ['R', 'L'].some(h => { const kind = this.hands[h]?.kind; return kind === 'log' || baseOf(kind) === 'engine' || inBarrel(kind)?.n > 0; }); }

  /** Logs, planks and parts are carried in both arms. Only a log, an engine and a barrel with something in it slow the player down. */
  get both() { return ['R', 'L'].some(h => isBoth(this.hands[h]?.kind) && this.hands[h].kind !== 'rifle'); }

  /** In first person the head and scarf would fill the view. They still cast their shadow. */
  hideHead(on) {
    if (this.headless === on) return;
    this.headless = on;
    this.seen ??= [...this.body.chest.children.filter(m => m.material === C.scarf), ...this.body.head.children].map(m => [m, m.material]);
    for (const [m, mat] of this.seen) m.material = on ? UNSEEN : mat;
  }

  /** The player starts with no backpack. Set hasPack once they own one. */
  showPack(on) { this.body.pack.visible = on; for (const s of this.body.straps) s.visible = this.hasPack; }

  /** Sit at a steering wheel. The caller has put the player's object inside the vehicle. legs: how far the thighs and the shins are bent, wheel: what the hands hold. */
  sit(dt, steer, legs = [-1.45, 1.1], wheel = null) {
    const b = this.body; this.time += dt;
    this.showPack(this.hasPack && !settings.firstPerson); for (const h of Object.values(this.hands)) if (h) h.mesh.visible = false; b.hips.position.y = 0.88; b.hips.rotation.y = 0;
    b.chest.rotation.set(-0.06, 0, -steer * 0.12); b.head.rotation.set(0.05, -steer * 0.9 + Math.sin(this.time * 0.5) * 0.08, 0);
    for (const l of Object.values(b.limbs)) {
      [l.leg.rotation.x, l.shin.rotation.x] = legs; l.foot.rotation.x = 0; l.arm.rotation.y = 0; l.arm.position.set(l.s * 0.215, 0.45, 0);
      l.arm.rotation.x = -0.95 + l.s * steer * 0.35; l.arm.rotation.z = -l.s * 0.1; l.fore.rotation.x = -0.5;
    }
    if (!wheel) return;
    wheel.parent.updateWorldMatrix(true, false); const tilt = wheel.rotation.x, turn = Math.max(-0.7, Math.min(0.7, wheel.rotation.z * 0.3));
    for (const l of Object.values(b.limbs)) { const a = (l.s > 0 ? 0.3 : Math.PI - 0.3) + turn, y = Math.sin(a) * 0.17; this.reachFor(l, wheel.parent.localToWorld(new THREE.Vector3(wheel.position.x + Math.cos(a) * 0.17, wheel.position.y + y * Math.cos(tilt), wheel.position.z + y * Math.sin(tilt) - 0.02))); }
  }
  /** Sits on a chair at a desk, with the hands on it. */
  write(dt) {
    this.sit(dt, 0); const b = this.body; b.hips.position.y = 0.6; b.chest.rotation.x = 0.06; b.head.rotation.x = 0.12;
    for (const l of Object.values(b.limbs)) { l.leg.rotation.x = -1.5; l.shin.rotation.x = 1.5; l.arm.rotation.x = -0.75 + (l.s > 0 ? 0 : Math.sin(this.time * 1.3) * 0.04); l.fore.rotation.x = -0.75; }
  }
  /** Sits on a bench with the hands on the knees and looks around. */
  rest(dt) {
    this.sit(dt, 0); const b = this.body; b.hips.position.y = 0.6; b.chest.rotation.x = 0.04 + Math.sin(this.time * 1.1) * 0.012; b.head.rotation.set(0.08 + Math.sin(this.time * 0.23) * 0.07, Math.sin(this.time * 0.31) * 0.55 * Math.abs(Math.sin(this.time * 0.13)), 0);
    for (const l of Object.values(b.limbs)) { l.leg.rotation.x = -1.5; l.shin.rotation.x = 1.5; l.arm.rotation.x = -0.55; l.fore.rotation.x = -0.55; }
  }
  /** Astride a horse. lean: how much it turns, -1 to 1. fast: 0 to 1. */
  ride(dt, lean, fast) {
    this.sit(dt, 0); const b = this.body; b.chest.rotation.set(0.05 + fast * 0.32, 0, lean * 0.12); b.head.rotation.x = -fast * 0.25;
    for (const l of Object.values(b.limbs)) { l.leg.rotation.x = -0.55; l.leg.rotation.z = l.s * 0.62; l.shin.rotation.x = 0.75; l.arm.rotation.x = -0.75 - fast * 0.2; l.fore.rotation.x = -0.6; }
  }
  /** Stand up again at a point on the ground. */
  stand(x, z, facing) {
    for (const l of Object.values(this.body.limbs)) l.leg.rotation.z = 0;
    this.sneaks = false; this.low = 0; this.showPack(this.hasPack); this.pos.set(x, groundAt(x, z), z); this.vel.set(0, 0, 0); this.facing = facing; this.grounded = true;
    this.air = this.land = 0; this.animate(0);
  }

  animate(dt) {
    const b = this.body, v = this.speed, go = Math.min(1, v / MOVE.walk);
    const fast = Math.min(1, Math.max(0, (v - MOVE.walk) / (MOVE.run - MOVE.walk)));
    this.time += dt; this.pouring = Math.min(1, (this.pouring ?? 1) + dt / 0.55); this.air = ease(this.air, this.grounded ? 0 : 1, 12, dt); this.land = ease(this.land, 0, 9, dt); this.low = this.crank ? 0 : ease(this.low, this.sneaks ? 1 : 0, 10, dt); const { low } = this, head = this.headless;
    // Quick steps: about four and a half a second at full speed.
    if (this.grounded) this.phase += (this.back ? -1 : 1) * v / (1.65 + fast * 1.2) * Math.PI * 2 * dt;
    const p = this.phase, turn = p / (Math.PI * 2), swing = go * 0.52, onFoot = 1 - this.air, breath = Math.sin(this.time * 1.7);
    const run = fast * fast * (3 - 2 * fast);                      // 0 walking, 1 running: blends two different gaits

    for (const l of Object.values(b.limbs)) {
      const a = Math.sin(p) * l.s, lift = Math.max(0, Math.cos(p) * l.s), crouch = this.land * 0.55;
      const t = turn + (l.s > 0 ? 0.55 : 0.05), pump = Math.cos((t - 0.8) * Math.PI * 2);   // arm back while its own knee is up
      l.leg.rotation.x = mix(-a * swing, -RUN.thigh(t), run) * onFoot - this.air * (l.s > 0 ? 0.75 : 0.1) - crouch - low * 1.15;
      l.shin.rotation.x = mix(lift * go * 0.7 + go * 0.08, RUN.knee(t), run) * onFoot + this.air * (l.s > 0 ? 1.1 : 0.55) + crouch * 1.9 + low * 1.75;
      l.foot.rotation.x = mix(0, RUN.foot(t), run) * onFoot + this.air * 0.35 - low * 0.6;
      l.arm.rotation.x = mix(a * swing * 0.85, 0.12 + pump * 0.85, run) * onFoot - this.air * 0.35 + breath * 0.02;
      l.arm.rotation.y = -l.s * 0.3 * run * onFoot;                 // elbows out, hands in
      l.arm.rotation.z = l.s * (0.12 + this.air * 0.55 + run * 0.06);
      l.fore.rotation.x = -mix(0.18 + go * 0.12, 1.6 - pump * 0.25, run * onFoot) - this.air * 0.35;
    }
    // A full hand is carried in front. In first person it is lifted into view.
    for (const [name, l] of Object.entries(b.limbs)) {
      const h = this.hands[name], up = this.headless ? 1 : 0, r = h ? h.raise = ease(h.raise, 1, 10, dt) : 0;
      l.arm.position.y = 0.45 + 0.09 * r * up; l.arm.position.z = 0.13 * r * up;
      if (!h) continue;
      h.mesh.visible = true; if (KINDS[h.kind]?.gun) { h.mesh.rotation.x = up ? 3.27 : 3.35; h.mesh.scale.setScalar(up ? 0.72 : 1); } else if (isTool(h.kind)) { const spade = baseOf(h.kind) === 'shovel'; h.mesh.rotation.x = spade ? up ? 2.1 : 1.9 : up ? 1.75 : 1.15; h.mesh.scale.setScalar(up ? spade ? 0.62 : 0.8 : 1); } else if (h.kind === 'sapling' || h.kind === 'berry' || h.kind === 'arrow' || h.kind === 'wheat' || h.kind === 'corn' || h.kind === 'carrot') { h.mesh.rotation.x = up ? 1.75 : 1.5; h.mesh.scale.setScalar(up ? 0.55 : 1); } else if (h.kind === 'bottle' || h.kind === 'waterbottle' || h.kind === 'medicine' || h.kind === 'mushroom') { h.mesh.rotation.x = up ? 1.7 : 1.5; h.mesh.scale.setScalar(up ? 0.75 : 1); } else if (h.kind === 'bucket' || h.kind === 'waterbucket') { h.mesh.rotation.x = up ? 1.7 : 1.5; h.mesh.scale.setScalar(up ? 0.62 : 0.9); } else if (h.kind === 'can' || h.kind === 'canister') { h.mesh.rotation.x = (up ? 1.7 : 1.5) + Math.sin(Math.min(1, this.pouring) * Math.PI) * 0.75; h.mesh.scale.setScalar(up ? 0.6 : 0.85); } else if (h.kind === 'seeds' || h.kind === 'cornseed' || h.kind === 'potato' || h.kind === 'berries' || h.kind === 'baked') h.mesh.scale.setScalar(up ? 0.6 : 0.85);
      l.arm.rotation.x = mix(l.arm.rotation.x, (up ? -1.2 : -0.45) + Math.sin(p) * l.s * 0.07 * go, r); l.arm.rotation.y *= 1 - r; l.arm.rotation.z = mix(l.arm.rotation.z, l.s * 0.05, r);
      l.fore.rotation.x = mix(l.fore.rotation.x, up ? -0.5 : -1.05, r);
    }
    this.stretch(b, dt); this.level(b, dt);
    if (this.loosed > 0) {
      const k = Math.min(1, this.loosed * 1.6); this.loosed -= dt / 0.7;
      for (const [name, l] of Object.entries(b.limbs)) { const h = this.hands[name], bow = h?.kind === 'bow'; if (this.headless) { if (bow) { h.mesh.rotation.x += k * 0.12; l.arm.rotation.x -= k * 0.1; } else l.arm.position.z -= k * 0.08; continue; }
        l.arm.rotation.x = mix(l.arm.rotation.x, bow ? -1.5 : -1.35, k); l.arm.rotation.z = mix(l.arm.rotation.z, l.s * (bow ? 0 : 0.35), k); l.fore.rotation.x = mix(l.fore.rotation.x, bow ? -0.05 : -1.7, k); if (bow) h.mesh.rotation.x = mix(h.mesh.rotation.x, 1.55, k); }
    }
    if (this.headless && !this.both) {
      const kinds = Object.values(this.hands).map(h => h?.kind), bow = kinds.includes('bow'); if (bow || kinds.some(k => KINDS[k]?.gun)) this.follow(...Object.entries(b.limbs).filter(([name]) => this.hands[name] || kinds.includes('rifle') || bow && (this.tension || this.loosed > 0)).map(([, l]) => l));
    }
    if (this.both) for (const l of Object.values(b.limbs)) {      // both arms under it
      l.arm.position.set(l.s * 0.215, 0.45, 0); l.arm.rotation.set(-0.72, 0, l.s * 0.1); l.fore.rotation.x = -0.75;
    }
    if (this.pulling) for (const l of Object.values(b.limbs)) {    // a shaft in each hand, down beside the hips
      l.arm.position.set(l.s * 0.215, 0.45, 0); l.arm.rotation.set(0.12 - b.chest.rotation.x, 0, l.s * 0.2); l.fore.rotation.x = -0.3;
    }
    if (this.crank) this.land = 0.6;      // bent over it
    let twist = 0;
    if (this.swinging) {      // back over the shoulder, down fast, and up again
      const u = this.swinging = this.swinging + dt / 0.72; if (u >= 0.5 && u - dt / 0.72 < 0.5) this.hit = true;
      const w = u < 0.34 ? Math.sin(u / 0.34 * Math.PI / 2) : u < 0.5 ? 1 - ((u - 0.34) / 0.16) ** 2 * 1.45 : -0.45 * (1 - Math.min(1, (u - 0.5) / 0.5)) ** 1.5;
      const l = b.limbs[this.arm]; twist = -l.s * w * (this.digs ? 0.4 : 1);
      if (this.digs) { l.arm.rotation.x -= w * 0.4; l.fore.rotation.x -= w * 0.5; if (w < 0) this.land = Math.max(this.land, -w * 0.9); const h = this.hands[this.arm]; if (h) h.mesh.rotation.x += w > 0 ? -w * 0.3 : -w * 4; }      // up a little, down into the ground and out again
      else if (this.cuts && this.headless) { const s = w < 0 ? w * 2.2 : w, h = this.hands[this.arm]; twist *= 0.3; l.arm.rotation.x -= s * 0.12; l.arm.rotation.y -= l.s * s * 0.3; if (h) { h.mesh.rotation.x -= s * 0.5; h.mesh.rotation.z = -l.s * s * 1.1; } }      // seen from the eyes the hand stays in view, and the blade goes from one side to the other
      else { l.arm.rotation.x -= w * 1.35; l.fore.rotation.x -= w > 0 ? w * 0.35 : w * 0.8; l.arm.rotation.z -= l.s * w * (this.cuts ? 0.4 : 0.1); }      // a sword comes across from the side
      if (u >= 1 && this.cuts && this.hands[this.arm]) this.hands[this.arm].mesh.rotation.z = 0;
      if (u >= 1) this.swinging = 0;
    }
    const walkY = 0.88 - 0.83 * (1 - Math.cos(swing * Math.sin(p))) * 0.7;
    b.hips.position.y = mix(0.88, mix(walkY, runHeight(turn + 0.05), run), onFoot) - this.land * 0.16 - low * 0.34;
    b.hips.rotation.y = Math.sin(p) * mix(0.1, -0.16, run) * go; b.chest.rotation.y = -Math.sin(p) * mix(0.2, -0.34, run) * go;
    b.chest.rotation.x = 0.03 + go * 0.05 + run * 0.2 + this.land * 0.25 + breath * 0.008 + low * (head ? 0.1 : 0.42);
    b.chest.rotation.y += twist * -0.4; if (this.heavy) b.chest.rotation.x -= 0.1;
    b.chest.rotation.z = ease(b.chest.rotation.z, -Math.max(-1, Math.min(1, this.turn || 0)) * 0.12 * go, 8, dt);
    b.head.rotation.x = -b.chest.rotation.x * 0.7; b.head.rotation.y = -(b.hips.rotation.y + b.chest.rotation.y) * 0.9 + Math.sin(this.time * 0.43) * 0.22 * (1 - go);
    b.pack.position.y = 0.3 + Math.sin(p * 2 + 0.8) * (0.012 * go + 0.022 * run);
    if (this.crank) b.chest.rotation.x += (0.3 + (1 - this.crank.up) * 0.26) * (this.headless ? 0.25 : 1);      // in first person the chest would be in the way
    this.object.position.copy(this.pos); this.object.rotation.y = this.facing;
    if (this.crank) this.reachFor(b.limbs[this.crank.hand], this.crank.at);
    if (this.typing) { for (const h of Object.values(this.hands)) if (h) h.mesh.visible = false; this.typing.visible = !this.headless; this.typing.updateWorldMatrix(true, false); for (const l of Object.values(b.limbs)) this.reachFor(l, this.typing.localToWorld(new THREE.Vector3(-l.s * 0.15, -0.01, 0.05))); }
  }
  /** Holds the laptop open in front, with both hands, or closes it. */
  useLaptop(on) {
    if (on && !this.typing) { this.typing = new THREE.Mesh(OPEN_LAPTOP, handItem('laptop').material); this.typing.castShadow = true; this.typing.position.set(0, 0.14, 0.4); this.typing.rotation.set(0.12, Math.PI, 0); this.body.chest.add(this.typing); }
    else if (!on && this.typing) { this.typing.removeFromParent(); this.typing = null; }
  }
  /** Stretches an arm so that its hand is at a place in the world. */
  reachFor(l, at, wide = 0.215) {
    const { chest } = this.body, upper = 0.27, fore = 0.245; l.arm.position.set(l.s * wide, this.headless ? 0.36 : 0.45, this.headless ? 0.24 : 0); chest.updateWorldMatrix(true, false);
    const to = chest.worldToLocal(new THREE.Vector3(at.x, at.y, at.z)).sub(l.arm.position), far = Math.min(upper + fore - 0.005, Math.max(0.1, to.length()));
    const bend = Math.acos((far * far - upper * upper - fore * fore) / (2 * upper * fore)); l.fore.rotation.x = -bend;
    l.arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, -upper - fore * Math.cos(bend), fore * Math.sin(bend)).normalize(), to.normalize());
  }
}
