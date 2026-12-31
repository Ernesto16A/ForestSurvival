// The weather: mostly sun, sometimes rain, fog in the morning or a thunderstorm. What comes on which day follows from a number that belongs to the game, so the forecast is always right and nothing has to be saved but that number.
// This file knows when it rains and draws the drops. What the rain does to fields, troughs, fires and workers is in main.js (soak), how the sky looks in world.js.
import * as THREE from 'three';

const DAY = 1440, TEN = 10, GAP = 7, QUIET = 2;      // GAP: after how many days at most it rains again, QUIET: how many days at the start of a game are sunny
/** How the days are shared out, of ten. */
const SHARE = ['rain', 'rain', 'storm', 'fog', 'fog', 'sun', 'sun', 'sun', 'sun', 'sun'];
/** AHEAD: how many minutes earlier the clouds come up. LASTS: how long what a command calls stays. */
const AHEAD = 30, LASTS = { rain: 240, storm: 120, fog: 180 };
export const KINDS = ['sun', 'rain', 'fog', 'storm'];
const wetKind = k => k === 'rain' || k === 'storm', step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function chance(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; }

// ---------- the drops ----------
const WIDE = 26, TALL = 13, CELLS = 40;      // the box around the camera that they fall in, and how many metres of roofs around it are known
function makeDrops(count) {
  const seeds = new Float32Array(count * 4), geo = new THREE.InstancedBufferGeometry(); for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4)); geo.instanceCount = count;
  const roofs = new THREE.DataTexture(new Float32Array(CELLS * CELLS), CELLS, CELLS, THREE.RedFormat, THREE.FloatType); roofs.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uEye: { value: new THREE.Vector3() }, uTime: { value: 0 }, uMuch: { value: 0 }, uLight: { value: 1 }, uCab: { value: 0 }, uRoofs: { value: roofs }, uCorner: { value: new THREE.Vector2() } },
    vertexShader: `attribute vec4 seed; uniform vec3 uEye; uniform float uTime, uMuch, uCab; uniform sampler2D uRoofs; uniform vec2 uCorner; varying float vSoft; varying float vUp;
      void main(){
        float speed = 10. + 3. * seed.w; vec3 p = vec3(seed.x * ${WIDE}., seed.y * ${TALL}. - uTime * speed, seed.z * ${WIDE}.); p.x += uTime * 1.2;
        vec3 low = uEye - vec3(${WIDE / 2}., 5., ${WIDE / 2}.), box = vec3(${WIDE}., ${TALL}., ${WIDE}.); p = low + mod(p - low, box);
        vec2 at = (p.xz - uCorner) / ${CELLS}.; float roof = texture2D(uRoofs, at).r, far = distance(p.xz, uEye.xz);
        bool gone = seed.w * .999 > uMuch || p.y < roof || far < uCab || far < .35;
        vec3 side = normalize(vec3(uEye.z - p.z, 0., p.x - uEye.x)); p += side * position.x * (.0035 + .0011 * far) + vec3(-.045, .42, 0.) * position.y;
        vSoft = gone ? 0. : 1. - smoothstep(${(WIDE * 0.3).toFixed(1)}, ${WIDE / 2}., far); vUp = position.y; gl_Position = gone ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `uniform float uLight; varying float vSoft; varying float vUp; void main(){ gl_FragColor = vec4(mix(vec3(.16,.2,.3), vec3(.78,.85,.92), uLight), vSoft * .42 * (1. - vUp * .7)); 
        #include <colorspace_fragment>
      }` });
  const drops = new THREE.Mesh(geo, mat); drops.frustumCulled = false; drops.visible = false; drops.renderOrder = 6; return drops;
}

// ---------- lightning ----------
function makeBolt() { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#e9eeff', fog: false, side: THREE.DoubleSide, transparent: true, toneMapped: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; return m; }
/** A new jagged line from the clouds to the ground, with a few branches. */
function forge(bolt, eye) {
  const pos = [], idx = [], turn = Math.random() * Math.PI * 2, run = (x, y, wide, end) => {
    let from = null; for (let i = 0; y > end; i++) { const n = pos.length / 3; pos.push(x - wide, y, 0, x + wide, y, 0); if (from !== null) idx.push(from, from + 1, n, from + 1, n + 1, n); from = n; if (wide > 1 && Math.random() < 0.22) run(x, y, wide * 0.45, y - 40 - Math.random() * 60); x += (Math.random() - 0.5) * 26; y -= 9 + Math.random() * 13; wide *= 0.97; }
  };
  run(0, 260, 1.7, -8); bolt.geometry.dispose(); bolt.geometry = new THREE.BufferGeometry(); bolt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bolt.geometry.setIndex(idx);
  bolt.position.set(eye.x + Math.sin(turn) * 430, 0, eye.z + Math.cos(turn) * 430); bolt.rotation.y = turn + Math.PI;
}

export class Weather {
  /** small: a phone, with fewer drops. calm: somebody who wants little movement gets no bright flashes. covers(x, z, far): what keeps the rain off around a place, as { x0, x1, z0, z1, y }. */
  constructor(scene, saved, minutes, { small, calm, covers }) {
    Object.assign(this, { calm, covers, time: 0, cloud: 0, wet: 0, fog: 0, flash: 0, bolt: 6, late: [], looked: 0 }); this.drops = makeDrops(small ? 1500 : 4000); this.strike = makeBolt(); scene.add(this.drops, this.strike); this.reset(saved, minutes);
  }
  reset(saved, minutes) { this.plans = new Map(); this.seed = saved?.seed ?? Math.floor(Math.random() * 1e9); this.forced = saved?.forced ?? null; this.blocks = []; this.last = minutes; this.late = []; this.flash = 0; Object.assign(this, this.sky(minutes)); }
  save() { return { seed: this.seed, ...(this.forced && { forced: this.forced }) }; }

  // ---------- what comes when ----------
  /** The kinds of ten days. Never rain or a storm two days in a row, and never too long without. */
  block(b) {
    while (this.blocks.length <= b) {
      const n = this.blocks.length, before = this.blocks[n - 1], last = before ? before.findLastIndex(wetKind) - TEN : -99; let days = null;
      for (let k = 0; !days; k++) {
        const mix = SHARE.map((kind, i) => [chance(`${this.seed} ${n} ${k} ${i}`), kind]).sort((x, y) => x[0] - y[0]).map(o => o[1]), wets = mix.flatMap((kind, i) => wetKind(kind) ? [i] : []);
        const fits = wets.every((d, i) => { const gap = d - (i ? wets[i - 1] : last); return gap > 1 && (gap <= GAP || !i && !n); }) && TEN - wets.at(-1) < GAP - 1 && (n || mix.slice(0, QUIET).every(kind => kind === 'sun')); if (fits || k > 4000) days = mix;
      }
      this.blocks.push(days);
    }
    return this.blocks[b];
  }
  /** What a day brings, with its times in game minutes, or null for sun. */
  plan(day) { if (!this.plans.has(day)) { if (this.plans.size > 200) this.plans.clear(); this.plans.set(day, day < 0 ? null : this.make(day)); } return this.plans.get(day); }
  make(day) {
    const kind = this.block(Math.floor(day / TEN))[day % TEN], r = k => chance(`${this.seed} day ${day} ${k}`), night = r('night') < 0.25; if (kind === 'sun') return null;
    const [start, long] = kind === 'fog' ? [300, 180] : kind === 'rain' ? [night ? 1200 + r('from') * 120 : 420 + r('from') * 480, 240 + r('long') * 120] : [night ? 1230 + r('from') * 90 : 600 + r('from') * 540, 120], from = Math.round((day * DAY + start) / 10) * 10; return { kind, from, to: Math.round((from + long) / 10) * 10 };
  }
  /** Everything between two times. */
  events(a, b) {
    const list = [], f = this.forced; for (let d = Math.max(0, Math.floor(a / DAY) - 1); d <= Math.floor(b / DAY); d++) { const e = this.plan(d); if (e && e.to > a && e.from < b && !(f && e.from < f.to && e.to > f.from)) list.push(e); }
    if (f && f.kind !== 'sun' && f.to > a && f.from < b) list.push(f); return list;
  }
  /** What it is now: 'sun', 'cloud', 'rain', 'fog' or 'storm'. */
  now(minutes) { const e = this.events(minutes, minutes + AHEAD).sort((a, b) => a.from - b.from)[0]; return !e ? 'sun' : e.from <= minutes ? e.kind : wetKind(e.kind) ? 'cloud' : 'sun'; }
  storm(minutes) { return this.events(minutes, minutes + 0.01).find(e => e.kind === 'storm') ?? null; }
  /** Calls a kind of weather right now. */
  call(kind, minutes) { this.forced = { kind, from: minutes, to: kind === 'sun' ? (Math.floor(minutes / DAY) + 1) * DAY : minutes + LASTS[kind] }; return this.forced; }
  /** Rain and storms since the last call, as { kind, from, to }: the parts of them that have passed. After a night there can be several. */
  since(minutes) { const a = this.last; this.last = minutes; if (minutes <= a) return []; return this.events(Math.max(a, minutes - 7 * DAY), minutes).filter(e => wetKind(e.kind)).map(e => ({ kind: e.kind, from: Math.max(a, e.from), to: Math.min(minutes, e.to) })); }

  /** The first thing that a day brings. */
  first(day) { return this.events(day * DAY, (day + 1) * DAY).filter(e => e.from >= day * DAY).sort((a, b) => a.from - b.from)[0]?.kind ?? 'sun'; }
  /** The weather of a day in words, with its times. */
  told(day, clock) { const list = this.events(day * DAY, (day + 1) * DAY).filter(e => e.from >= day * DAY).sort((a, b) => a.from - b.from); return list.length ? list.map(e => `${{ rain: 'Rain', fog: 'Fog', storm: 'Thunderstorm' }[e.kind]} from ${clock(e.from)} to ${clock(e.to)}`).join(', ') : 'Sunny all day'; }

  // ---------- how it looks ----------
  /** How much cloud, rain and fog there should be, each from 0 to 1. */
  sky(minutes) {
    let cloud = 0, wet = 0, fog = 0;
    for (const { kind, from, to } of this.events(minutes - AHEAD, minutes + AHEAD)) {
      const quick = this.forced?.from === from ? 1 : AHEAD, gone = 1 - step(to, to + AHEAD, minutes); if (kind === 'fog') { fog = Math.max(fog, Math.min(step(from - AHEAD, from + AHEAD, quick === 1 ? 1e9 : minutes), 1 - step(to - AHEAD, to + AHEAD, minutes))); continue; }
      const much = kind === 'storm' ? 1 : 0.62; cloud = Math.max(cloud, Math.min(step(from - quick, from, minutes + (quick === 1 ? 1 : 0)), gone) * (kind === 'storm' ? 1 : 0.85)); if (minutes >= from) wet = Math.max(wet, much * Math.min(quick === 1 ? 1 : step(from, from + 6, minutes + 1), 1 - step(to - 5, to, minutes)));
    }
    return { cloud, wet, fog };
  }
  /** eye: the camera, cab: whether it is inside a vehicle, light: how bright the day is, rumble(far): thunder that far away. */
  update(dt, minutes, eye, cab, light, rumble) {
    if (this.forced && minutes > this.forced.to + AHEAD) this.forced = null;
    const aim = this.sky(minutes), k = 1 - Math.exp(-dt * 0.7); for (const n in aim) { this[n] += (aim[n] - this[n]) * k; if (Math.abs(aim[n] - this[n]) < 0.002) this[n] = aim[n]; }
    this.time += dt; this.flash = Math.max(0, this.flash - dt * 2.6); const { drops } = this, u = drops.material.uniforms;
    if (dt && this.storm(minutes)) { if ((this.bolt -= dt) <= 0) { const far = 250 + Math.random() * 1600; this.bolt = 7 + Math.random() * 12; if (!this.calm) { this.flash = 1 - far / 2600; forge(this.strike, eye); } this.late.push({ t: far / 340, far }); } } else this.bolt = 5;
    this.strike.visible = this.flash > 0.12; this.strike.material.opacity = Math.min(1, this.flash * 2);
    for (const l of [...this.late]) if ((l.t -= dt) <= 0) { this.late.splice(this.late.indexOf(l), 1); rumble(l.far); }
    drops.visible = this.wet > 0.01; if (!drops.visible) return; u.uEye.value.copy(eye); u.uTime.value = this.time % 5200; u.uMuch.value = this.wet; u.uLight.value = light; u.uCab.value = cab ? 1.7 : 0;
    if ((this.looked -= dt) > 0) return; this.looked = 0.4; const tex = u.uRoofs.value, { data } = tex.image, x = Math.floor(eye.x) - CELLS / 2, z = Math.floor(eye.z) - CELLS / 2; data.fill(-99); u.uCorner.value.set(x, z);
    for (const c of this.covers(eye.x, eye.z, CELLS / 2 + 2)) for (let i = Math.max(0, Math.round(c.x0 - x)); i < Math.min(CELLS, Math.round(c.x1 - x)); i++) for (let j = Math.max(0, Math.round(c.z0 - z)); j < Math.min(CELLS, Math.round(c.z1 - z)); j++) data[j * CELLS + i] = Math.max(data[j * CELLS + i], c.y);
    tex.needsUpdate = true;
  }
}
