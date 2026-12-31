// The endless world: forests and meadows, ground, plants, sky and sunlight.
import * as THREE from 'three';
import { CHUNK } from './grid.js';

// The world is divided in chunks of 16 by 16 metres, see grid.js. The forest grows and is drawn in squares of 4 by 4 chunks: a different size would
// put other trees in saved games, and drawing every chunk by itself would be slow. REACH: how many squares out from the player there are.
export const SQUARE = 64; const REACH = 6, SIDE = SQUARE / CHUNK;

// ---------- time of day ----------
const DAWN = 6, DUSK = 20;        // the sun is up between these hours, the moon the rest of the time
const col = c => new THREE.Color(c);
/** What the sky shader, the mountains and the lights read. Set by setHour. */
const day = { sun: { value: new THREE.Vector3() }, moon: { value: new THREE.Vector3() }, haze: { value: col('#fff') }, mid: { value: col('#fff') }, zenith: { value: col('#fff') },
  light: { value: 1 }, glow: { value: 0 }, cover: { value: 0 }, mist: { value: 0 }, flash: { value: 0 }, lamp: new THREE.Vector3(), lampColor: col('#fff'), lampPower: 0, above: col('#fff'), below: col('#fff'), fill: 1 };
const LOOKS = {      // colours at noon, with the sun near the horizon, and at night
  haze: [col('#e3dfc6'), col('#f0b06c'), col('#1b2a47')], mid: [col('#93c4e2'), col('#a99bb0'), col('#12203f')], zenith: [col('#5a92c4'), col('#4d6a9c'), col('#070d20')],
  above: [col('#bcd8f2'), col('#c9b6c4'), col('#6f8fd0')], below: [col('#94845a'), col('#8a6a4c'), col('#2a3550')] };
/** hour: 0 to 24, with fractions. */
function setHour(hour) {
  const up = hour >= DAWN && hour < DUSK, long = DUSK - DAWN;
  const a = Math.PI * (up ? (hour - DAWN) / long : 1 + ((hour - DUSK + 24) % 24) / (24 - long));
  day.sun.value.set(Math.cos(a), Math.sin(a) * 0.85, 0.3).normalize(); day.moon.value.copy(day.sun.value).negate();
  const e = day.sun.value.y, light = day.light.value = smooth(-0.22, 0.12, e), glow = day.glow.value = smooth(-0.24, 0.02, e) * (1 - smooth(0.12, 0.5, e));
  for (const k in LOOKS) (day[k].value ?? day[k]).copy(LOOKS[k][2]).lerp(LOOKS[k][0], light).lerp(LOOKS[k][1], glow * 0.85);
  // One lamp is both sun and moon. It is out for a moment at the horizon, which is when they trade places.
  day.lamp.copy(e > 0 ? day.sun.value : day.moon.value); day.lamp.y = Math.max(day.lamp.y, 0.1); day.lamp.normalize();
  if (e > 0) { day.lampColor.set('#ffb367').lerp(day.white, smooth(0.05, 0.6, e)); day.lampPower = 3.6 * smooth(0, 0.13, e) * (1 - 0.2 * smooth(0.5, 0.9, e)); }
  else { day.lampColor.set('#9dbcff'); day.lampPower = 1.5 * smooth(0, 0.2, -e); }
  day.fill = lerp(1.5, 2.2, light);
}
day.white = col('#ffe6bd');
const CLEAR_SKY = { cloud: 0, fog: 0, flash: 0 }, GREY = { haze: [col('#a9b1b5'), col('#141b28')], mid: [col('#8d979f'), col('#0f1622')], zenith: [col('#737e88'), col('#0a101a')], above: [col('#b4bfc9'), col('#5d74a0')] }, MIST = [col('#cfd3d1'), col('#1f2a3b')], tint = col('#fff');
/** What clouds and fog do to the light: greyer, and hardly any sun. Each from 0 to 1. */
function setWeather({ cloud, fog, flash }) {
  const light = day.light.value, dull = Math.max(cloud, fog * 0.75); day.cover.value = cloud; day.mist.value = fog; day.flash.value = flash; if (!dull && !flash) return;
  for (const k in GREY) (day[k].value ?? day[k]).lerp(tint.copy(GREY[k][1]).lerp(GREY[k][0], light), cloud * 0.9); for (const k of ['haze', 'mid']) day[k].value.lerp(tint.copy(MIST[1]).lerp(MIST[0], light), fog * 0.85);
  day.glow.value *= 1 - dull * 0.9; day.lampPower *= 1 - dull * lerp(0.4, 0.82, light); day.lampColor.lerp(tint.set('#dfe6ee'), dull * 0.8 * light); day.fill *= 1 + 0.12 * dull; day.fill += flash * 3.2;
}

// ---------- maths shared by the ground, props and physics ----------
export function seeded(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
function hash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3) * 0.15;

// There used to be a dirt track here, and no trees grew along it. The squares are still made with it, so that every tree keeps its place in saved games. Others fill the gap, see overgrow.
const trackX = z => 18 * Math.sin(z * 0.018) + 7 * Math.sin(z * 0.041);

/** Where a new game begins: in the forest. */
export const SPAWN = { x: 39, z: 24 };
/** The clearing in the middle of the big forest, where the first games began. The shape of the forest hangs on it, so moving it changes every saved world. */
export const START = { x: 290, z: 0 };
/** How much a point is in the forest, 0 to 1. The GLSL below repeats this formula too: change both. */
export function forest(x, z) {
  const edge = 230 + 26 * Math.sin(x * 0.031 + z * 0.017) + 14 * Math.sin(z * 0.052 - x * 0.023);
  const home = 1 - smooth(edge - 18, edge + 12, Math.hypot(x - START.x, z - START.z));
  const others = Math.sin(x * 0.0093 + 1.3) * Math.sin(z * 0.0081 + 0.4) + 0.3 * Math.sin(x * 0.021 + z * 0.017);
  return Math.max(home, smooth(0.5, 0.68, others));
}
/** The same with the gap where the track was. */
const oldForest = (x, z) => forest(x, z) * smooth(5, 12, Math.abs(x - trackX(z)));

// Streams used to run north to south, one every 620 m, and east to west, one every 240 m. The water is gone, but no trees grow where it was:
// that way every tree, stick and bush stays where saved games know it.
const STREAMS = 620, ACROSS = 240;
/** The same for the pond that was close to where a new game begins. */
const pondDist = (x, z) => Math.max(0, Math.hypot(x - 27, z + 6) - 2.6);
function riverDist(x, z) {
  const d = x - 322 - 10 * Math.sin(z * 0.021) - 5 * Math.sin(z * 0.057 + 1) + STREAMS / 2;
  return Math.abs(d - Math.floor(d / STREAMS) * STREAMS - STREAMS / 2);
}

/** Where the middle of an east to west stream lies at x, for the one that is number k. */
const crossZ = (k, x) => 150 + k * ACROSS + 12 * Math.sin(x * 0.019) + 5 * Math.sin(x * 0.051 + 2);
function crossDist(x, z) { const d = z - crossZ(0, x) + ACROSS / 2; return Math.abs(d - Math.floor(d / ACROSS) * ACROSS - ACROSS / 2); }

/** The same for the map, with the lanes where no trees grow. */
export const woods = (x, z) => crossDist(x, z) < 4.4 || riverDist(x, z) < 4 || Math.hypot(x - START.x, z - START.z) < 9 ? 0 : forest(x, z);

/** The houses, see houses.js: { tiles: where foundations are, surface(x, z, y), collide(pos, vel, r) }. */
let house = null; const TEXELS = 256, TEXEL = 0.5;      // the map that keeps plants away from foundations: how many texels wide, and how large one is in metres
const covered = new Set(), tileOf = v => Math.floor(v / 2);
/** The solid things around a point, with the walls and the furniture upstairs too. */
export const allNear = (x, z) => house?.upstairs.length || aloft.length ? [...obstaclesNear(x, z), ...(house?.upstairs ?? []), ...aloft] : obstaclesNear(x, z);
/** Furniture on the upper floors: { x, z, r, low, top }. It is kept apart, since most of the game only happens on the ground. */
export let aloft = [];
export function setAloft(list) { aloft = list; }
export const houseCollide = (pos, vel, r) => house?.collide(pos, vel, r);
/** No plant comes up through a foundation. */
export function setHouse(h) {
  house = h; const now = new Set(h.tiles.map(t => tileOf(t.x) + ',' + tileOf(t.z))), changed = [...now].filter(k => !covered.has(k)).concat([...covered].filter(k => !now.has(k)));
  covered.clear(); for (const k of now) covered.add(k); if (!changed.length) return;
  mapX = NaN;
}
let mapX = NaN, mapZ = NaN, sites = [], sitesKey = '', strips = [];
/** Other ground where nothing grows, such as under conveyor belts. what: whose it is. list: { x, z, hw, hl }. */
export function setStrips(what, list) { strips = strips.filter(s => s.what !== what).concat(list.map(s => ({ ...s, what }))); mapX = NaN; }
/** Draws the map around a place: for every texel how far it is outside the closest foundation or factory yard, from -1 (or deeper inside) to 2 metres. */
function mapHouses(x, z) {
  if (Math.hypot(x - mapX, z - mapZ) < 6) return; mapX = x; mapZ = z; const { data } = plants.uHouse.value.image, wrap = i => (i % TEXELS + TEXELS) % TEXELS; data.fill(255);
  const block = (mx, mz, hw, hl) => {
    if (Math.abs(mx - x) - hw > 56 || Math.abs(mz - z) - hl > 56) return;
    for (let j = Math.floor(Math.max(mz - hl - 2, z - 60) / TEXEL); j * TEXEL < Math.min(mz + hl + 2, z + 60); j++) for (let i = Math.floor(Math.max(mx - hw - 2, x - 60) / TEXEL); i * TEXEL < Math.min(mx + hw + 2, x + 60); i++) {
      const dx = Math.abs((i + 0.5) * TEXEL - mx) - hw, dz = Math.abs((j + 0.5) * TEXEL - mz) - hl, off = Math.hypot(Math.max(0, dx), Math.max(0, dz)) + Math.min(0, Math.max(dx, dz)), at = wrap(j) * TEXELS + wrap(i);
      data[at] = Math.min(data[at], Math.max(0, (off + 1) / 3 * 255));
    }
  };
  for (const k of covered) { const [i, j] = k.split(',').map(Number); block(i * 2 + 1, j * 2 + 1, 1, 1); }
  for (const h of sites) { const s = Math.abs(Math.sin(h.turn)), c = Math.abs(Math.cos(h.turn)), { wide, deep } = h.plan.site; block(h.x, h.z, (wide * c + deep * s) / 2, (wide * s + deep * c) / 2); }
  for (const s of strips) block(s.x, s.z, s.hw, s.hl);
  plants.uHouse.value.needsUpdate = true;
}
/** Raised yards, as high as a foundation: { x, z, turn, hw, hl, high }, see halls.js. */
let pads = [];
export const setPads = list => { pads = list; };
export const onPad = (p, x, z) => { const dx = x - p.x, dz = z - p.z, s = Math.sin(p.turn), c = Math.cos(p.turn); return Math.abs(dx * c - dz * s) <= p.hw && Math.abs(dx * s + dz * c) <= p.hl; };
/** How high a wheel stands at a place: up against the edge of something higher it already rolls onto it. sin, cos: the way it rolls, r: its radius. */
export function wheelAt({ x, z }, sin, cos, r, floor = groundAt) {
  let high = -Infinity; for (let i = -4; i <= 4; i++) { const d = i / 4 * r * 0.98; high = Math.max(high, floor(x + sin * d, z + cos * d) - r + Math.sqrt(r * r - d * d)); } return high;
}
/** Height of the ground, in metres, at a point. The world is flat and has no edge.
 *  In a house it is the highest floor that is no more than a step above y. */
export function groundAt(x, z, y = 0) {
  const inside = house ? house.surface(x, z, y) : -Infinity; if (inside > -Infinity) return inside;
  if (y > -0.15) for (const p of pads) if (onPad(p, x, z)) return p.high;
  return 0;
}

const GLSL = /* glsl */`
float hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash2(i), hash2(i+vec2(1,0)), f.x), mix(hash2(i+vec2(0,1)), hash2(i+vec2(1,1)), f.x), f.y); }
vec3 meadow(vec2 p){
  float a = vnoise(p * .035), b = vnoise(p * .16 + 9.);
  vec3 c = mix(vec3(.135,.225,.035), vec3(.30,.31,.06), smoothstep(.25,.8,a));
  return c * (.82 + .36 * b);
}
const vec2 START = vec2(${START.x.toFixed(1)}, ${START.z.toFixed(1)});
float forest(vec2 p){
  float edge = 230. + 26.*sin(p.x*.031 + p.y*.017) + 14.*sin(p.y*.052 - p.x*.023);
  float home = 1. - smoothstep(edge - 18., edge + 12., distance(p, START));
  float others = sin(p.x*.0093 + 1.3) * sin(p.y*.0081 + .4) + .3*sin(p.x*.021 + p.y*.017);
  return max(home, smoothstep(.5, .68, others));
}
// Bare forest floor: 0 in meadows, in the first clearing and on mossy patches.
float litter(vec2 p, float wood){ return wood <= 0. ? 0. : wood * smoothstep(4., 10., distance(p, START)) * (.25 + .75*smoothstep(.62, .4, vnoise(p*.11 + 17.))); }`;

// ---------- sky ----------
function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: day.sun, uMoon: day.moon, uHaze: day.haze, uMid: day.mid, uZenith: day.zenith, uLight: day.light, uGlow: day.glow, uCover: day.cover, uMist: day.mist, uFlash: day.flash, uTime: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uSun, uMoon, uHaze, uMid, uZenith; uniform float uTime, uLight, uGlow, uCover, uMist, uFlash; varying vec3 vDir; ${GLSL}
      float fb(vec2 p){ return vnoise(p)*.5 + vnoise(p*2.1+4.)*.27 + vnoise(p*4.3)*.15 + vnoise(p*8.7)*.08; }
      void main(){
        vec3 d = normalize(vDir); float y = max(d.y, 0.);
        float s = max(dot(d, uSun), 0.), m = dot(d, uMoon);
        vec3 c = mix(uHaze, uMid, smoothstep(0., .28, y));
        c = mix(c, uZenith, smoothstep(.2, .9, y));
        c += vec3(.9,.28,.06) * uGlow * pow(s, 3.) * (1. - smoothstep(0., .45, y)) * .55;       // sunrise and sunset, on the sun's side
        float open = (1. - uCover) * (1. - uMist * .9), dark = (1. - smoothstep(.05, .8, uLight)) * open;
        vec3 cell = floor(d * 70.), at = fract(d * 70.) - .5; float pick = hash2(cell.xy + cell.z * 17.3);
        c += vec3(.85,.9,1.) * step(.965, pick) * smoothstep(.2, .05, length(at)) * (.35 + .9*fract(pick*911.)) * smoothstep(.02, .25, y) * dark;
        float disc = smoothstep(.99905, .99925, m);
        c = mix(c, vec3(.92,.94,1.) * (.8 + .25*vnoise(d.xy*120.)), disc * dark);
        c += vec3(.35,.48,.8) * pow(max(m, 0.), 220.) * .35 * dark;
        vec2 q = d.xz / (y + .16) * 1.5 + uTime * .006;
        float n = fb(q), lit = fb(q + uSun.xz * .22);
        float cloud = smoothstep(.5, .72, n) * smoothstep(.03, .2, y) * open;
        vec3 puff = mix(vec3(.66,.62,.66), mix(vec3(1.,.95,.84), vec3(1.,.62,.36), uGlow), clamp(.65 + (n - lit) * 3.5, 0., 1.)) * mix(.045, 1., uLight);
        c = mix(c, puff + uHaze * .35 * (1. - uLight), cloud * mix(.6, .92, uLight));
        c += (vec3(1.,.72,.36) * (pow(s, 6.) * .16 + pow(s, 90.) * .4) + vec3(1.,.9,.7) * smoothstep(.9988,.9993,s) * 3.) * smoothstep(-.12, .04, uSun.y) * smoothstep(-.02, .015, d.y) * open * open;
        c *= 1. - uCover * (.34 * (1. - smoothstep(.3, .75, n)) - .1) * smoothstep(.02, .3, y);       // a closed cover with darker and lighter parts
        c = mix(c, uHaze, uMist * (1. - smoothstep(.1, .8, y) * .55)); c += vec3(.55,.6,.75) * uFlash * (.35 + .65 * n);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), mat);
  sky.renderOrder = 4; sky.frustumCulled = false;
  return sky;
}

// Far mountains, drawn as two hazy bands on the horizon. They keep their distance.
function makeMountains() {
  const g = new THREE.Group();
  [[560, 62, '#a9b3a6', 3], [480, 40, '#8f9f82', 11]].forEach(([r, h, color, seed], layer) => {
    const pos = [], high = [], idx = [], n = 160;
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
      const y = h * (0.35 + fbm(x * 3.2 + seed + 10, z * 3.2 + seed + 10) * 1.3);
      pos.push(x * r, 0, z * r, x * r, y, z * r); high.push(0, 1);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('high', new THREE.Float32BufferAttribute(high, 1)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTop: { value: col(color) }, uCover: day.cover, uMist: day.mist, uHaze: day.haze, uLight: day.light },
      vertexShader: 'attribute float high; varying float vHigh; void main(){ vHigh = high; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 uTop, uHaze; uniform float uLight, uCover, uMist; varying float vHigh;
        void main(){ gl_FragColor = vec4(mix(uHaze, uTop * mix(vec3(.035,.05,.10), vec3(1.), uLight), vHigh * (1. - uCover * .72) * (1. - min(1., uMist * 1.3))), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    m.renderOrder = 3 - layer; g.add(m);
  });
  return g;
}

// ---------- ground ----------
// One big sheet that travels with the player. Its pattern comes from world positions, so it seems to stand still.
function makeGround() {
  const geo = new THREE.PlaneGeometry(1000, 1000); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = s => {
    s.vertexShader = 'varying vec2 vXZ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvXZ = (modelMatrix * vec4(position, 1.)).xz;');
    s.fragmentShader = 'varying vec2 vXZ;\n' + GLSL + '\n' + s.fragmentShader.replace('#include <color_fragment>', `
      float wood = forest(vXZ), bare = litter(vXZ, wood);
      vec3 turf = meadow(vXZ) * (.72 + .5*vnoise(vXZ*3.));
      turf *= 1. - .25*wood;
      if (bare > 0.) turf = mix(turf, mix(vec3(.15,.095,.045), vec3(.27,.17,.075), vnoise(vXZ*1.7 + 5.)) * (.7 + .6*vnoise(vXZ*11.)), bare);
      diffuseColor.rgb = turf;`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 1;
  return mesh;
}

// ---------- grass and flowers: one patch of plants that wraps around the player ----------
const plants = { uTime: { value: 0 }, uCenter: { value: new THREE.Vector2() }, uFeet: { value: new THREE.Vector3() }, uTruck: { value: new THREE.Vector4(0, 9999, 0, 1) }, uTrailer: { value: new THREE.Vector4(0, 9999, 0, 1) }, uSizes: { value: new THREE.Vector4(1, 2.8, 1.15, 1.75) }, uWind: { value: 1 }, uHouse: { value: new THREE.DataTexture(new Uint8Array(TEXELS * TEXELS).fill(255), TEXELS, TEXELS, THREE.RedFormat) }, uYards: { value: Array.from({ length: 2 }, () => new THREE.Vector4(1e7, 1e7, 0, 1)) }, uItems: { value: Array.from({ length: 16 }, () => new THREE.Vector3(1e7, 1e7, 1)) } };
plants.uHouse.value.wrapS = plants.uHouse.value.wrapT = THREE.RepeatWrapping; plants.uHouse.value.unpackAlignment = 1; plants.uHouse.value.minFilter = plants.uHouse.value.magFilter = THREE.LinearFilter; plants.uHouse.value.needsUpdate = true;
/** Keeps the grass low around up to sixteen points. wide: how much larger than usual the patch is. */
export function setClearings(points) { plants.uItems.value.forEach((v, i) => points[i] ? v.set(points[i].x, points[i].z, points[i].wide ?? 1) : v.set(1e7, 1e7, 1)); }

/** The parking areas closest to the player, the same way: no grass grows there. */
export function setYards(list) { plants.uYards.value.forEach((v, i) => list[i] ? v.set(list[i].x, list[i].z, Math.sin(list[i].turn), Math.cos(list[i].turn)) : v.set(1e7, 1e7, 0, 1)); }

/** The yards of the factories: they go on the same map as the foundations. */
export function setSites(list) { const key = list.map(h => [h.x, h.z, h.turn].join()).sort().join(' '); if (key === sitesKey) return; sitesKey = key; sites = [...list]; mapX = NaN; }

/** cells: the patch is cut into cells x cells pieces, and only the ones in sight are drawn. */
function makePlants(template, count, tile, kind, cells) {
  const rnd = seeded(tile * 13 + count), seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
  const parts = Array.from({ length: cells * cells }, () => []), cell = v => Math.min(cells - 1, v * cells | 0);
  for (let i = 0; i < count; i++) parts[cell(seeds[i * 4]) * cells + cell(seeds[i * 4 + 1])].push(...seeds.subarray(i * 4, i * 4 + 4));
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, plants);
    s.vertexShader = `attribute vec4 aSeed; varying vec3 vTint;
      uniform float uTime, uWind; uniform vec2 uCenter; uniform vec3 uFeet; uniform vec4 uTruck, uTrailer, uSizes, uYards[2]; uniform vec3 uItems[16]; uniform sampler2D uHouse;
      ${GLSL}
      // 1 under a vehicle, 0 away from it. v is its x, z and the sine and cosine of its heading; r is half its width and length.
      float under(vec2 p, vec4 v, vec2 r){ vec2 t = p - v.xy, b = abs(vec2(t.x*v.w - t.y*v.z, t.x*v.z + t.y*v.w));
        return (1. - smoothstep(r.x, r.x + .25, b.x)) * (1. - smoothstep(r.y, r.y + .3, b.y)); }\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>', `
        const float T = ${tile.toFixed(1)};
        vec2 root = mod(aSeed.xy * T - uCenter + T*.5, T) - T*.5 + uCenter;
        float y = position.y;
        float grow = (1. - smoothstep(T*.34, T*.49, length(root - uCenter)));
        float a = aSeed.z * 6.2832; mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
        vec3 base = meadow(root); float wood = forest(root), bare = litter(root, wood);
        ${kind === 'fern' ? `
        grow *= wood * smoothstep(5., 8., distance(root, START)) * step(.5, vnoise(root*.13 + 60.)) * (.6 + .75*aSeed.w);
        float tall = grow * .52;
        vTint = mix(vec3(.05,.10,.02), mix(vec3(.13,.25,.045), vec3(.22,.31,.06), aSeed.w), y);
        vec2 local = turn * position.xz * grow;` : kind === 'flower' ? `
        grow *= (1. - .85*wood) * step(.56, vnoise(root*.09 + 40.)) * (.75 + .5*aSeed.w);
        float tall = grow;
        vec3 petal = aSeed.w < .45 ? vec3(.95,.9,.78) : aSeed.w < .8 ? vec3(.93,.55,.05) : vec3(.72,.10,.07);
        vTint = mix(base * 1.1, petal, step(.5, y));
        vec2 local = turn * position.xz * grow;` : `
        grow *= 1. - .8*bare;
        float tall = grow * (.55 + .75*aSeed.w) * (.6 + .8*vnoise(root*.12 + 3.));
        vTint = mix(base * .62, base * 1.55 + vec3(.05,.035,0.), y) * (.86 + .28*aSeed.w);
        vec2 local = turn * vec2(position.x * grow, position.z);`}
        tall *= 1. - .85 * max(under(root, uTruck, uSizes.xy), under(root, uTrailer, uSizes.zw));
        tall *= 1. - max(under(root, uYards[0], vec2(${(YARD.wide / 2).toFixed(1)}, ${(YARD.deep / 2).toFixed(1)})), under(root, uYards[1], vec2(${(YARD.wide / 2).toFixed(1)}, ${(YARD.deep / 2).toFixed(1)})));
        // How far it stands from a foundation or a factory yard. Where its leaves would reach over the edge there is none, and close to it the blades don't lean over.
        float clear = texture2D(uHouse, mod(root, ${(TEXELS * TEXEL).toFixed(1)}) / ${(TEXELS * TEXEL).toFixed(1)}).r * 3. - 1.;
        tall *= step(${kind === 'fern' ? '.62 * grow + .1' : '.09'}, clear);
        float open = 9.; for (int i = 0; i < 16; i++) open = min(open, distance(root, uItems[i].xy) / uItems[i].z);
        tall *= mix(.1, 1., smoothstep(.45, 1., open));
        float gust = vnoise(root*.09 - vec2(uTime*.75, uTime*.45));
        vec2 lean = vec2(.75,.5) * (gust*.75 - .12 + sin(uTime*2.6 + root.x*1.7 + root.y + aSeed.z*5.)*.07) * uWind;
        lean += turn * vec2(0., .28);
        vec2 off = root - uFeet.xz; float near = length(off);
        float press = (1. - smoothstep(.15, .85, near)) * (1. - smoothstep(.1, .7, uFeet.y));
        lean += off / max(near, .05) * press * 1.1;
        lean *= ${kind === 'fern' ? '1.' : 'smoothstep(.05, .7, clear)'};
        vec3 transformed = vec3(root.x + local.x + lean.x*y*y*tall*.6, -.03 + y*tall*(1. - press*.55), root.y + local.y + lean.y*y*y*tall*.6);`);
    s.fragmentShader = 'varying vec3 vTint;\n' + s.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vTint;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  mat.customProgramCacheKey = () => kind + tile;
  const group = new THREE.Group(), wide = tile / cells, reach = wide * 0.71 + 1.2, ball = new THREE.Sphere(new THREE.Vector3(), reach);
  parts.forEach((part, i) => {
    const geo = new THREE.InstancedBufferGeometry(); geo.index = template.index;
    geo.setAttribute('position', template.attributes.position); geo.setAttribute('normal', template.attributes.normal);
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(part), 4)); geo.instanceCount = part.length / 4;
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
    mesh.userData = { full: part.length / 4, x: ((i / cells | 0) + 0.5) * wide, z: (i % cells + 0.5) * wide }; group.add(mesh);
  });
  /** Hides the pieces that the camera can't see. A piece on the seam of the patch has a half on either side. */
  group.userData.cull = (x, z, frustum) => {
    const wrap = v => ((v % tile) + tile) % tile - tile / 2;
    for (const m of group.children) {
      const dx = wrap(m.userData.x - x + tile / 2), dz = wrap(m.userData.z - z + tile / 2), seam = tile / 2 - wide / 2; let seen = false;
      for (const ax of Math.abs(dx) > seam ? [dx, dx - Math.sign(dx) * tile] : [dx]) for (const az of Math.abs(dz) > seam ? [dz, dz - Math.sign(dz) * tile] : [dz]) {
        if (seen || Math.hypot(ax, az) > tile * 0.49 + reach) continue;
        ball.center.set(x + ax, 0.3, z + az); seen = frustum.intersectsSphere(ball);
      }
      m.visible = seen;
    }
  };
  return group;
}
function bladeGeometry(w, h) {
  const g = new THREE.BufferGeometry(), p = [-w, 0, 0, w, 0, 0, -w * 0.7, 0.5 * h, 0, w * 0.7, 0.5 * h, 0, 0, h, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); g.computeVertexNormals();
  return g;
}
function flowerGeometry() {
  const p = [-.012, 0, 0, .012, 0, 0, 0, .49, 0], idx = [0, 1, 2], n = 6;
  p.push(0, .52, 0);
  for (let i = 0; i < n * 2; i++) {
    const a = i / n * Math.PI, r = i % 2 ? .028 : .062;
    p.push(Math.cos(a) * r, .55, Math.sin(a) * r);
    idx.push(3, 4 + i, 4 + (i + 1) % (n * 2));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function fernGeometry() {
  const p = [], idx = [], fronds = 7, spine = [[0.02, 0, 0.012], [0.22, 0.72, 0.085], [0.42, 1, 0.07], [0.6, 0.78, 0.004]];
  for (let f = 0; f < fronds; f++) {
    const a = f / fronds * Math.PI * 2 + (f % 2) * 0.25, c = Math.cos(a), s = Math.sin(a), k = f % 2 ? 0.82 : 1, at = p.length / 3;
    for (const [r, y, w] of spine) p.push(c * r * k - s * w, y * k, s * r * k + c * w, c * r * k + s * w, y * k, s * r * k - c * w);
    for (let i = 0; i < 3; i++) { const b = at + i * 2; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------- trees ----------
export function lumpy(geo, amount, seed) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = noise(v.x * 1.9 + seed + 30, v.y * 1.9 + v.z * 2.3 + seed + 30) - 0.5;
    v.multiplyScalar(1 + n * amount); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}
/** Moving things with box-shaped parts, such as the truck. */
export const solids = [];
/** The loading area of one of those, if it has any, that a place is above, or null. bed: { along: where its middle is, hw, hl: half its size, high: its floor, rim: the top of its rails, back: whether it is open there, top(side, along): how high the load is }. */
const above = (t, x, z) => { if (!t.bed) return null; const dx = x - t.pos.x, dz = z - t.pos.z, side = dx * t.cos - dz * t.sin, along = dx * t.sin + dz * t.cos - t.bed.along; return Math.abs(side) < t.bed.hw && Math.abs(along) < t.bed.hl ? { side, along } : null; };
/** The one with a loading area that something at a place is on, or null. Someone on the floor of a house above it isn't. */
export const bedUnder = (x, z, y) => solids.filter(t => above(t, x, z) && y > t.pos.y + t.bed.high - 0.25 && groundAt(x, z, y) < t.pos.y + 1.8).reduce((best, t) => best && best.pos.y >= t.pos.y ? best : t, null);      // a truck can stand on a trailer

// Every square is worked out from its own coordinates, so it looks the same each time you come back.
const chunks = new Map(), dummy = new THREE.Object3D();
function chunkAt(cx, cz) {
  const key = cx + ',' + cz;
  let c = chunks.get(key);
  if (!c) chunks.set(key, c = growChunk(cx, cz));
  return c;
}
const BARK = ['#5a4030', '#6b4c33', '#755a40'].map(c => new THREE.Color(c)), BIRCH = new THREE.Color('#cfc6b2'), DEAD = new THREE.Color('#6d5b45');
// ---------- felled trees ----------
let felled = new Set(), scenery = null; const crowns = {};      // crowns: shapes of a trunk and of the two kinds of crown, set by makeScenery
/** Takes a tree out of its square and leaves a stump. What it was made of stays in c.cut. */
function strip(c, id) {
  const o = c.obstacles.find(o => o.tree === id); if (!o) return; if (quick) { c.obstacles.splice(c.obstacles.indexOf(o), 1); return; }
  const ox = o.x - c.cx * SQUARE, oz = o.z - c.cz * SQUARE, mine = kind => c[kind].filter(it => it.tree === id), trunk = mine('trunks')[0];
  const crown = ['leaves', 'pines'].flatMap(kind => mine(kind).map(it => { const m = [...it.m]; m[12] -= ox; m[14] -= oz; return { geo: crowns[kind], m, color: it.color }; }));
  (c.cut ??= {})[id] = { x: o.x, z: o.z, high: o.high, thick: Math.hypot(trunk.m[0], trunk.m[2]) * 0.34, color: trunk.color, crown };
  for (const kind of ['trunks', 'leaves', 'pines', 'farTrunks', 'farLeaves', 'farPines']) c[kind] = c[kind].filter(it => it.tree !== id);
  const r = c.cut[id].thick; dummy.position.set(ox, 0.16, oz); dummy.rotation.set(0, o.x, 0); dummy.scale.set(r, 0.5, r); dummy.updateMatrix();
  c.logs.push({ m: dummy.matrix.toArray(), color: trunk.color, stump: id }); c.obstacles[c.obstacles.indexOf(o)] = { x: o.x, z: o.z, r: o.r, top: 0.41, stump: id }; c.chunks = null;
}
/** Stumps that the axe has been at, those of felled trees and the old ones: how much is left of each, from 1 down to 0. */
let worn = new Map();
function trim(c, id) {
  const left = worn.get(id), sunk = (1 - left) * 0.34, log = c.logs.find(l => l.stump === id), o = c.obstacles.find(o => o.stump === id);
  if (left > 0) { if (log) log.m[13] = 0.16 - sunk; if (o) o.top = 0.41 - sunk; return; }
  c.logs = c.logs.filter(l => l !== log); c.obstacles = c.obstacles.filter(b => b !== o); c.chunks = null;
}
/** Pieces that were cut off the old fallen trunks, by their ids. */
let sawn = new Set();
function takePiece(c, id) { c.logs = c.logs.filter(l => l.trunk !== id); c.obstacles = c.obstacles.filter(o => o.trunk !== id); c.chunks = null; }
export function cutTrunk(id) { sawn.add(id); const c = chunkAt(...squareOf(id)); takePiece(c, id); nearKey = ''; scenery?.renew(c); }
export function wearStump(id, left) { worn.set(id, left); const c = chunkAt(...squareOf(id)); trim(c, id); nearKey = ''; scenery?.renew(c); }
const squareOf = id => id.split(',').slice(0, 2).map(Number);
/** Trees with a cut in them: their trunks are drawn by trees.js. */
const notched = new Set();
/** Leaves out the drawing of a standing trunk, or brings it back. Gives { m, x, z, color }: its matrix, what to add to that, and its colour. */
export function setNotched(id, on) {
  const c = chunkAt(...squareOf(id)), t = c.trunks.find(t => t.tree === id); if (notched.has(id) !== on) { if (on) notched.add(id); else notched.delete(id); scenery?.renew(c); }
  return t && { m: t.m, x: c.cx * SQUARE, z: c.cz * SQUARE, color: t.color };
}
export function treeParts(id) { return chunkAt(...squareOf(id)).cut?.[id]; }
export function cutDown(id) { felled.add(id); const c = chunkAt(...squareOf(id)); strip(c, id); regrove(id); nearKey = ''; scenery?.renew(c); }
/** Sets which trees are down, which stumps are gone and which pieces of old trunks are cut off, for a new or a loaded game. */
export function setFelled(ids, gone, cut) {
  const same = !felled.size && !ids.size && !worn.size && !gone.size && !sawn.size && !cut.size; felled = ids; sawn = cut; worn = new Map([...gone].map(id => [id, 0])); if (same) return; regrove();
  for (const c of chunks.values()) scenery?.drop(c); chunks.clear(); nearKey = ''; scenery?.again();
}

/** Places where no tree may come up on the old track, because a saved game had something there: { x, z }. */
let open = [];
export function setOpen(list) { if (!open.length && !list.length) return; open = list; regrove(); for (const c of chunks.values()) scenery?.drop(c); chunks.clear(); nearKey = ''; scenery?.again(); }

// ---------- one tree ----------
/** Adds a piece to a list of a square. Matrices are measured from the square's corner, which keeps them exact however far out it is. tree: the id of the tree it belongs to, or null. */
function piece(c, list, tree, x, y, z, rx, ry, rz, sx, sy, sz, color) {
  if (quick && tree) return;
  dummy.position.set(x - c.cx * SQUARE, y, z - c.cz * SQUARE); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
  list.push({ m: dummy.matrix.toArray(), color, tree });
}
const green = (h, s, l) => new THREE.Color().setHSL(h, s, l);
function growPine(c, tree, x, z, s, rnd) {
  const put = (list, ...how) => piece(c, list, tree, ...how), color = green(0.27 + rnd() * 0.07, 0.38, 0.15 + rnd() * 0.07), turn = rnd() * 6, tall = s * (0.9 + rnd() * 0.25), bark = BARK[rnd() * 2 | 0];
  put(c.trunks, x, -0.3, z, 0, turn, 0, s * 0.9, tall * 1.55, s * 0.9, bark); put(c.farTrunks, x, -0.3, z, 0, turn, 0, s, tall * 1.55, s, bark);
  put(c.pines, x, 0, z, 0, turn, 0, s, tall, s, color); put(c.farPines, x, 0, z, 0, turn, 0, s, tall, s, color);
  c.obstacles.push({ x, z, r: 0.3 * s, top: Infinity, crown: 2.7 * tall, wide: 1.75 * s, pine: true, tree, high: 6.51 * tall - 0.3 });
}
/** tall stretches the trunk: trees in a forest reach up for light. */
function growLeafy(c, tree, x, z, s, tall, rnd) {
  const put = (list, ...how) => piece(c, list, tree, ...how), hue = 0.19 + rnd() * 0.07, birch = tall > 1 && rnd() < 0.35, w = birch ? 0.7 : 1, bark = birch ? BIRCH : BARK[1], turn = rnd() * 6;
  put(c.trunks, x, -0.3, z, 0, turn, 0, s * w, s * tall, s * w, bark); put(c.farTrunks, x, -0.3, z, 0, turn, 0, s * w, s * tall, s * w, bark);
  for (let k = 0; k < 4; k++) {
    const a = k * 2.2 + rnd(), d = k ? 1.15 * s * w : 0, r = (k ? 1.35 : 1.75) * s * w * (0.85 + rnd() * 0.3);
    put(c.leaves, x + Math.cos(a) * d, ((k ? 3.4 + rnd() * 0.9 : 4.9) + (tall - 1) * 4.2) * s, z + Math.sin(a) * d, 0, rnd() * 6, 0, r, r * 0.85, r, green(hue, 0.5, 0.27 + rnd() * 0.07));
  }
  put(c.farLeaves, x, (4.2 + (tall - 1) * 4.2) * s, z, 0, turn, 0, 2.3 * s * w, 2.1 * s, 2.3 * s * w, green(hue, 0.5, 0.3));
  c.obstacles.push({ x, z, r: 0.32 * s * w, top: Infinity, crown: (2.2 + (tall - 1) * 4.2) * s, wide: 2.3 * s * w, tree, high: 4.2 * s * tall - 0.3 });
}
// ---------- trees the player planted ----------
/** The ones that are fully grown: { id, x, z, seed }. The seed decides what a tree looks like. From here on they are like any other tree. */
let planted = [];
const bare = (cx, cz) => ({ cx, cz, trunks: [], leaves: [], pines: [], farTrunks: [], farLeaves: [], farPines: [], obstacles: [] });
function raise(c, { id, x, z, seed }) {
  const rnd = seeded(seed), kind = rnd(), size = rnd();
  if (kind < 0.6) growPine(c, id, x, z, 0.95 + size * 0.75, rnd); else growLeafy(c, id, x, z, 0.8 + size * 0.75, 1.4 + rnd() * 0.35, rnd);
}
/** What a planted tree will look like once it is grown: { pieces: [{ geo, m, color }] around its foot, solid: how thick it is and so on }. */
export function treeModel(seed) {
  const c = bare(0, 0); raise(c, { id: 'model', x: 0, z: 0, seed });
  return { pieces: ['trunks', 'leaves', 'pines'].flatMap(kind => c[kind].map(it => ({ geo: crowns[kind], m: it.m, color: it.color }))), solid: c.obstacles[0] };
}
/** A new id for a planted tree. n: a number that no other one has. */
export const plantedId = (x, z, n) => `${Math.floor(x / SQUARE)},${Math.floor(z / SQUARE)},p${n}`;
export function setPlanted(list) { if (!planted.length && !list.length) return; planted = [...list]; regrove(); for (const c of chunks.values()) scenery?.drop(c); chunks.clear(); nearKey = ''; scenery?.again(); }
/** One more is fully grown. */
export function addPlanted(t) { planted.push(t); const c = chunks.get(squareOf(t.id).join()); if (c) raise(c, t); regrove(t.id); if (!c) return; c.chunks = null; nearKey = ''; scenery?.renew(c); }
/** The size of a parking area in metres, see markets.js. */
export const YARD = { wide: 15, deep: 5 };
/** Whether a place is on a parking area { x, z, turn }, or no more than so far from it. */
export const inYard = (y, x, z, more = 0) => { const dx = x - y.x, dz = z - y.z, s = Math.sin(y.turn), c = Math.cos(y.turn); return Math.abs(dx * c - dz * s) < YARD.wide / 2 + more && Math.abs(dx * s + dz * c) < YARD.deep / 2 + more; };
function growChunk(cx, cz) {
  let rnd = seeded(hash(cx, cz) * 4294967296 | 0), ox = cx * SQUARE, oz = cz * SQUARE;
  // The far lists hold simpler shapes of the same trees, for squares further off.
  const c = { cx, cz, trunks: [], leaves: [], pines: [], logs: [], farTrunks: [], farLeaves: [], farPines: [], obstacles: [], items: [], bushes: [] };
  // Where the pond was is left out here, since nothing grew there: a different answer would change which trees are where in saved worlds.
  const clear = (x, z, gap) => Math.abs(x - trackX(z)) > gap && Math.hypot(x - START.x, z - START.z) > 5 + gap && riverDist(x, z) > gap;
  let trees = 0, stumps = 0, trunks = 0;
  const put = (list, ...how) => piece(c, list, null, ...how);
  const free = (x, z, gap) => !c.obstacles.some(o => Math.abs(o.x - x) < gap && Math.hypot(o.x - x, o.z - z) < gap);
  const pine = (x, z, s) => growPine(c, `${cx},${cz},${trees++}`, x, z, s, rnd), leafy = (x, z, s, tall) => growLeafy(c, `${cx},${cz},${trees++}`, x, z, s, tall, rnd);

  /** Trees, undergrowth, sticks and stones where the track was. They have their own random numbers and come after the rest, so that nothing else changes. */
  function overgrow() {
    if (Math.abs(ox + SQUARE / 2 - trackX(oz + SQUARE / 2)) > SQUARE) return;
    const luck = seeded(hash(cx - 3571, cz + 6101) * 4294967296 | 0), dry = (x, z, gap) => Math.min(pondDist(x, z), riverDist(x, z), crossDist(x, z)) > gap && !open.some(o => Math.hypot(o.x - x, o.z - z) < 4.5);
    rnd = luck;
    const spot = () => { const x = ox + luck() * SQUARE, z = oz + luck() * SQUARE, gap = Math.abs(x - trackX(z)); return { x, z, gap, chance: luck(), size: luck(), now: forest(x, z), was: gap > 4 ? oldForest(x, z) : 0 }; };
    for (let i = 0; i < 210; i++) {
      const { x, z, gap, chance, size, now, was } = spot();
      if (gap > 12 || chance > now || chance <= was || !dry(x, z, 4.4) || !free(x, z, 3 + size * 1.1)) continue;
      if (luck() < smooth(0.3, 0.6, noise(x * 0.02 + 90, z * 0.02 + 20)) * 0.75 + 0.15) pine(x, z, 0.95 + size * 0.75); else leafy(x, z, 0.8 + size * 0.75, 1.4 + luck() * 0.35);
    }
    for (let i = 0; i < 46; i++) {
      const { x, z, gap, chance, size, now } = spot(), s = 0.3 + size * 0.32;
      if (gap > 9 || now < 0.35 + chance * 0.5 || !dry(x, z, 4) || !free(x, z, 0.75)) continue;
      for (let k = 0; k < 3; k++) luck();      // a bush without berries stood here
    }
    for (let i = 0; i < 44; i++) {
      const { x, z, gap, chance, size, now, was } = spot();
      if (gap > 12 || chance > now * 0.85 || chance <= was * 0.85 || !dry(x, z, 3) || !free(x, z, 0.75)) continue;
      c.items.push({ id: `${cx},${cz},t${i}`, kind: size < 0.66 ? 'stick' : 'stone', x, z, y: 0, turn: luck() * 6.28 });
    }
  }

  // Open country: a tree here and there, and small groves.
  for (let i = 0; i < 20; i++) {
    const x = ox + rnd() * SQUARE, z = oz + rnd() * SQUARE, chance = rnd(), size = rnd();
    const grove = smooth(0.52, 0.68, fbm(x * 0.0085 + 50, z * 0.0085 + 50));
    if (oldForest(x, z) > 0.02 || chance > 0.06 + grove * 0.8 || !clear(x, z, 4) || !free(x, z, 3.2)) continue;
    leafy(x, z, 0.85 + size * 0.95, 1);
  }
  // Fallen trunks first, so that the standing trees leave room for them.
  for (let i = 0; i < 5; i++) {
    const x = ox + rnd() * SQUARE, z = oz + rnd() * SQUARE, long = 3 + rnd() * 4, r = 0.2 + rnd() * 0.13, a = rnd() * 6.28;
    if (oldForest(x, z) < 0.8 || !clear(x, z, 5) || !free(x, z, 9)) continue;
    // Drawn in pieces of about 2 m, which the axe cuts off one by one. Every other one is turned round, so that thick ends meet.
    const n = Math.max(2, Math.round(long / 2)), id = `${cx},${cz},l${trunks++}`;
    for (let k = 0; k < n; k++) { const s = ((k + 0.5) / n - 0.5) * long; put(c.logs, x + Math.cos(a) * s, r * 0.8, z - Math.sin(a) * s, 0, a, k & 1 ? -Math.PI / 2 : Math.PI / 2, r, long / n, r, DEAD); Object.assign(c.logs.at(-1), { trunk: `${id},${k}`, mx: x, mz: z }); }
    for (let d = -long / 2 + r; d <= long / 2 - r + 0.01; d += (long - 2 * r) / Math.ceil((long - 2 * r) / (r * 1.1))) c.obstacles.push({ x: x + Math.cos(a) * d, z: z - Math.sin(a) * d, r, top: r * 1.75, mx: x, mz: z, trunk: `${id},${Math.min(n - 1, Math.floor((d / long + 0.5) * n))}`, way: a + Math.PI / 2 });
  }
  // The forest itself, thinner towards its edge, with stands of pine and of leafy trees.
  for (let i = 0; i < 210; i++) {
    const x = ox + rnd() * SQUARE, z = oz + rnd() * SQUARE, chance = rnd(), size = rnd(), f = oldForest(x, z);
    if (chance > f || !clear(x, z, 4) || !free(x, z, 3 + size * 1.1)) continue;
    if (rnd() < smooth(0.3, 0.6, noise(x * 0.02 + 90, z * 0.02 + 20)) * 0.75 + 0.15) pine(x, z, 0.95 + size * 0.75);
    else leafy(x, z, 0.8 + size * 0.75, 1.4 + rnd() * 0.35);
  }
  // Undergrowth to push through, and stumps.
  for (let i = 0; i < 46; i++) {
    const x = ox + rnd() * SQUARE, z = oz + rnd() * SQUARE, s = 0.3 + rnd() * 0.32, kind = rnd();
    if (oldForest(x, z) < 0.35 + rnd() * 0.5 || !clear(x, z, 3) || !free(x, z, 0.75)) continue;
    if (kind < 0.08) { put(c.logs, x, 0.16, z, 0, kind * 60, 0, 0.27, 0.5, 0.27, DEAD); c.obstacles.push({ x, z, r: 0.27, top: 0.41, stump: c.logs.at(-1).stump = `${cx},${cz},s${stumps++}` }); }
    else for (let k = 0; k < 8; k++) rnd();      // a bush without berries stood here: the random numbers go on as before, so that every tree stays where it is
  }
  // There used to be boulders here. Trees, sticks and stones left room for them, so they are still worked out, and taken away again further down.
  for (let i = 0; i < 6; i++) {
    const x = ox + rnd() * SQUARE, z = oz + rnd() * SQUARE, s = 0.25 + rnd() ** 3 * 1.3;
    if (!clear(x, z, 2.6 + s) || !free(x, z, s + 0.9)) continue;
    for (let k = 0; k < 4; k++) rnd(); if (s > 0.4) c.obstacles.push({ x, z, r: s * 0.95, top: s * 0.85, boulder: true });
  }
  // Sticks and stones to pick up. They have their own random numbers, so adding more never moves a tree.
  const luck = seeded(hash(cx + 7919, cz - 104729) * 4294967296 | 0);
  const lay = (kind, x, z) => c.items.push({ id: `${cx},${cz},${c.items.length}`, kind, x, z, y: 0, turn: luck() * 6.28 });
  for (let i = 0; i < 44; i++) {
    const x = ox + luck() * SQUARE, z = oz + luck() * SQUARE, kind = luck() < 0.66 ? 'stick' : 'stone', chance = luck();
    if (chance > (kind === 'stick' ? 0 : 0.15) + oldForest(x, z) * 0.85 || !clear(x, z, 2.5) || !free(x, z, 0.75)) continue;
    lay(kind, x, z);
  }
  // A few in the first clearing, so that a new game shows them straight away.
  if (cx === Math.floor(START.x / SQUARE) && cz === Math.floor(START.z / SQUARE))
    for (const [kind, x, z] of [['stick', -1.3, -4.2], ['stone', 2.1, -5], ['stick', 4.4, 1.2], ['stone', -4.6, 2.3], ['stick', 0.8, 5.1]]) lay(kind, START.x + x, START.z + z);
  for (let i = 0; i < 7; i++) {
    const x = ox + luck() * SQUARE, z = oz + luck() * SQUARE, chance = luck();
    if (chance < oldForest(x, z) * 0.8 && clear(x, z, 4) && free(x, z, 1.5)) c.bushes.push({ id: `${cx},${cz},b${i}`, x, z, turn: luck() * 6.28, size: 0.85 + luck() * 0.4 });
  }
  if (cx === Math.floor((START.x - 5.8) / SQUARE) && cz === Math.floor((START.z - 3.4) / SQUARE)) c.bushes.push({ id: 'first', x: START.x - 5.8, z: START.z - 3.4, turn: 1, size: 1.1 });
  // The same for where new games begin. These come last, so that nothing else changes.
  if (cx === Math.floor(SPAWN.x / SQUARE) && cz === Math.floor(SPAWN.z / SQUARE))
    for (const [kind, x, z] of [['stick', -1.6, -3.2], ['stone', 2.1, -2.6], ['stick', 3, 1.2], ['stone', -2.6, 2.3], ['stick', 0.8, 3.1]]) lay(kind, SPAWN.x + x, SPAWN.z + z);
  overgrow(); c.obstacles = c.obstacles.filter(o => !o.boulder);
  for (const t of planted) if (Math.floor(t.x / SQUARE) === cx && Math.floor(t.z / SQUARE) === cz) raise(c, t);
  for (const id of felled) if (id.startsWith(`${cx},${cz},`)) strip(c, id);
  for (const id of worn.keys()) if (id.startsWith(`${cx},${cz},`)) trim(c, id);
  for (const id of sawn) if (id.startsWith(`${cx},${cz},`)) takePiece(c, id);
  flood(c);
  return c;
}
/** Takes away what stands where an east to west stream was, see above. Those came later than the forests, so the squares are made as before and cleared afterwards: that keeps every other tree and stone where saved games know it. */
function flood(c) {
  const wet = (x, z, gap) => crossDist(x, z) < gap, gone = new Set(c.obstacles.filter(o => o.tree && wet(o.x, o.z, 4.4)).map(o => o.tree));
  c.obstacles = c.obstacles.filter(o => o.tree ? !gone.has(o.tree) : !wet(o.mx ?? o.x, o.mz ?? o.z, 5));
  for (const kind of ['trunks', 'leaves', 'pines', 'logs', 'farTrunks', 'farLeaves', 'farPines']) c[kind] = c[kind].filter(it => it.tree ? !gone.has(it.tree) : !wet(it.mx ?? it.m[12] + c.cx * SQUARE, it.mz ?? it.m[14] + c.cz * SQUARE, 5));
  c.items = c.items.filter(it => !wet(it.x, it.z, 3)); c.bushes = c.bushes.filter(b => !wet(b.x, b.z, 4));
}
// ---------- where the trees stand, for the map ----------
/** The standing trees of a square: { pines, leafy }, each [x, z, how wide, …]. Far squares are only worked out for this, without their shapes, and are not kept with the others. */
const groves = new Map(); let quick = false;
export function groveAt(cx, cz) {
  const key = cx + ',' + cz; let g = groves.get(key); if (g) return g;
  let c = chunks.get(key); if (!c) { quick = true; try { c = growChunk(cx, cz); } finally { quick = false; } }
  const of = pine => Float32Array.from(c.obstacles.filter(o => o.tree && !o.pine === !pine).flatMap(o => [o.x - cx * SQUARE, o.z - cz * SQUARE, o.wide]));
  groves.set(key, g = { pines: of(true), leafy: of(false) }); if (groves.size > 9000) groves.delete(groves.keys().next().value); return g;
}
export const hasGrove = (cx, cz) => groves.has(cx + ',' + cz);
/** Told when trees went or came: with the square, or with nothing for all of them. */
let onGrove = () => {}; export const watchGroves = f => { onGrove = f; };
function regrove(id) { if (id === undefined) groves.clear(); else groves.delete(squareOf(id).join()); onGrove(id === undefined ? null : squareOf(id)); }
export const bushesOf = (cx, cz) => chunkAt(cx, cz).bushes;
export const itemsOf = (cx, cz) => chunkAt(cx, cz).items;
/** The old fallen trunks of a square whose first piece is still there: { id of that piece, x, z: near its end, r, way: along the trunk }. */
export function trunksOf(cx, cz) {
  const out = new Map(); for (const o of chunkAt(cx, cz).obstacles) if (o.trunk?.endsWith(',0') && !out.has(o.trunk)) out.set(o.trunk, { id: o.trunk, x: o.x, z: o.z, r: o.r, way: o.way }); return [...out.values()];
}

/** Round things near a point that can't be walked or driven through: {x, z, r, top}. */
let nearKey = '', nearList = []; const placed = {};
/** Round things that came later, such as what the player has built. owner: whose list this replaces. */
/** The top of what is too high to climb on, but stands under the floor of a storey: someone up there walks over it. */
export const TALL = 2.5;
export function setPlaced(owner, list) { placed[owner] = list; nearKey = ''; }
function chunkObstacles(cx, cz) {
  const s = chunkAt(Math.floor(cx / SIDE), Math.floor(cz / SIDE)), at = (v, side) => Math.min(SIDE - 1, Math.max(0, Math.floor(v / CHUNK) - side * SIDE));
  if (!s.chunks) { s.chunks = Array.from({ length: SIDE * SIDE }, () => []); for (const o of s.obstacles) s.chunks[at(o.x, s.cx) * SIDE + at(o.z, s.cz)].push(o); }
  return s.chunks[(cx - s.cx * SIDE) * SIDE + cz - s.cz * SIDE];
}
/** Everything solid in the chunk of a point and the eight around it, so at least 16 m far. */
export function obstaclesNear(x, z) {
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK), key = cx + ',' + cz;
  if (key !== nearKey) {
    nearKey = key; nearList = Object.values(placed).flat().filter(o => Math.hypot(o.x - x, o.z - z) < CHUNK * 3);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) nearList.push(...chunkObstacles(cx + i, cz + j));
  }
  return nearList;
}

/** The same for a place that is not near the player. It is worked out anew every time, so ask only once in a while. */
export function obstaclesAt(x, z) {
  const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK), out = Object.values(placed).flat().filter(o => Math.hypot(o.x - x, o.z - z) < CHUNK * 2);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...chunkObstacles(cx + i, cz + j)); return out;
}

const STEP = 0.0015;
/** Shapes of different colours whose sides lie in the same plane flicker where they overlap, because neither is in front. This moves such a side of the later shape out by a hair. colors: anything that is different for a different colour. */
function apart(shapes, colors) {
  const planes = new Map(), keyOf = (n, d) => Math.round(n[0] * 40) * 1e10 + Math.round(n[1] * 40) * 1e8 + Math.round(n[2] * 40) * 1e6 + d, SLOT = 0.01;
  const cut = (P, Q) => {      // how much two triangles in a plane share
    let out = P; for (let i = 0; i < 3 && out.length; i++) { const a = Q[i], b = Q[(i + 1) % 3], side = q => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]), list = out; out = []; list.forEach((c, j) => { const e = list[(j + 1) % list.length], u = side(c), v = side(e); if (u >= 0) out.push(c); if (u * v < 0) { const r = u / (u - v); out.push([c[0] + (e[0] - c[0]) * r, c[1] + (e[1] - c[1]) * r]); } }); }
    return Math.abs(out.reduce((sum, a, i) => { const b = out[(i + 1) % out.length]; return sum + a[0] * b[1] - a[1] * b[0]; }, 0) / 2);
  };
  const turned = P => (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]) < 0 ? [P[0], P[2], P[1]] : P;
  shapes.forEach((shape, s) => {
    const p = shape.attributes.position.array, sides = [], read = t => {
      const v = [0, 3, 6].map(k => [p[t + k], p[t + k + 1], p[t + k + 2]]), a = v[1].map((q, k) => q - v[0][k]), b = v[2].map((q, k) => q - v[0][k]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n); if (l < 2e-5) return null;
      for (let k = 0; k < 3; k++) n[k] /= l; const w = Math.abs(n[0]) > 0.6 ? [1, 2] : Math.abs(n[1]) > 0.6 ? [2, 0] : [0, 1]; return { n, d: n[0] * v[0][0] + n[1] * v[0][1] + n[2] * v[0][2], flat: turned(v.map(q => [q[w[0]], q[w[1]]])), color: colors[s] };
    };
    for (let t = 0; t < p.length; t += 9) { const f = read(t); if (!f) continue; const on = sides.find(o => Math.abs(o.d - f.d) < 1e-4 && o.n[0] * f.n[0] + o.n[1] * f.n[1] + o.n[2] * f.n[2] > 0.99999); if (on) on.at.push(t); else sides.push({ n: f.n, d: f.d, at: [t] }); }
    if (s) for (const { n, at } of sides) for (let tries = 0; tries < 6; tries++) {
      const meets = at.some(t => { const f = read(t); if (!f) return false; const slot = Math.round(f.d / SLOT); return [slot - 1, slot, slot + 1].some(k => planes.get(keyOf(f.n, k))?.some(o => o.color !== f.color && Math.abs(o.d - f.d) < 0.001 && cut(o.flat, f.flat) > 1e-5)); });
      if (!meets) break; const ends = at.flatMap(t => [0, 3, 6].map(k => [p[t + k], p[t + k + 1], p[t + k + 2]]));
      for (let i = 0; i < p.length; i += 3) if (ends.some(e => Math.abs(e[0] - p[i]) + Math.abs(e[1] - p[i + 1]) + Math.abs(e[2] - p[i + 2]) < 1e-5)) for (let k = 0; k < 3; k++) p[i + k] += n[k] * STEP;
    }
    for (let t = 0; t < p.length; t += 9) { const f = read(t); if (!f) continue; const key = keyOf(f.n, Math.round(f.d / SLOT)); if (!planes.has(key)) planes.set(key, []); planes.get(key).push(f); }
  });
}
/** The shapes as they are drawn, clear of each other: see apart. */
export function clear(shapes, colors) { const own = shapes.map(s => s.index ? s.toNonIndexed() : s.clone()); apart(own, colors); return own; }
/** Joins shapes into one, so that a whole crown is a single instance. colors: of each one, if they are not all the same. */
export function join(shapes, colors) {
  const flat = colors ? clear(shapes, colors) : shapes.map(s => s.index ? s.toNonIndexed() : s), all = flat.flatMap(s => [...s.attributes.position.array]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(all, 3)); g.computeVertexNormals();
  return g;
}
const tier = (y, r, h, sides, turn) => { const g = new THREE.ConeGeometry(r, h, sides); g.rotateY(turn); g.translate(Math.sin(turn * 5) * 0.07, y + h / 2, Math.cos(turn * 3) * 0.07); return g; };

function makeScenery() {
  const group = new THREE.Group();
  const trunk = sides => { const g = new THREE.CylinderGeometry(0.17, 0.34, 4.2, sides, 1, sides < 5); g.translate(0, 2.1, 0); return g; };
  const bark = new THREE.MeshLambertMaterial({ flatShading: true });
  const shape = (geo, shadows = false) => ({ geo, shadows });
  const shapes = {
    trunks: shape(trunk(7), true), leaves: shape(lumpy(new THREE.IcosahedronGeometry(1, 1), 0.5, 1), true),
    pines: shape(join([tier(2.7, 1.75, 2.5, 9, 0), tier(4.0, 1.45, 2.3, 8, 0.7), tier(5.3, 1.1, 2.1, 8, 1.6), tier(6.6, 0.72, 2.0, 7, 2.4)]), true),
    logs: shape(new THREE.CylinderGeometry(0.92, 1.08, 1, 9), true),
    farTrunks: shape(trunk(3)), farLeaves: shape(new THREE.IcosahedronGeometry(1, 0)),
    farPines: shape(join([tier(2.7, 1.7, 3.8, 5, 0), tier(5.0, 1.15, 3.6, 5, 0.7)])),
  };
  crowns.trunks = shapes.trunks.geo; crowns.leaves = shapes.leaves.geo; crowns.pines = shapes.pines.geo;
  const NEAR = ['trunks', 'leaves', 'pines', 'logs'], FAR = ['farTrunks', 'farLeaves', 'farPines'];
  const white = new THREE.Color('#fff'), around = new THREE.Sphere(new THREE.Vector3(SQUARE / 2, 4, SQUARE / 2), 54);
  let hereX = NaN, hereZ = NaN, jobs = [];

  /** Every square has its own meshes, so that the ones out of sight are skipped and a new one never touches the rest. */
  function build(c, kinds) {
    const g = new THREE.Group(); g.position.set(c.cx * SQUARE, 0, c.cz * SQUARE); g.matrixAutoUpdate = false; g.updateMatrix();
    for (const kind of kinds) {
      const list = kind === 'trunks' && notched.size ? c.trunks.filter(t => !notched.has(t.tree)) : c[kind], { geo, shadows } = shapes[kind]; if (!list.length) continue;
      const mesh = new THREE.InstancedMesh(geo, bark, list.length); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
      list.forEach((it, i) => { mesh.instanceMatrix.array.set(it.m, i * 16); (it.color || white).toArray(mesh.instanceColor.array, i * 3); });
      mesh.castShadow = mesh.receiveShadow = shadows; mesh.boundingSphere = around; mesh.matrixAutoUpdate = false; g.add(mesh);
    }
    group.add(g); return g;
  }
  const far = c => c.far ??= build(c, FAR), near = c => c.near ??= build(c, NEAR);
  const isNear = c => Math.abs(c.cx - hereX) < 2 && Math.abs(c.cz - hereZ) < 2;
  function show(c) {
    const close = isNear(c); if (close) near(c); else far(c);
    if (c.near) c.near.visible = close; if (c.far) c.far.visible = !close;
  }
  function drop(c) { for (const g of [c.near, c.far]) if (g) { group.remove(g); g.children.forEach(m => m.dispose()); } c.near = c.far = null; }
  scenery = { drop, renew(c) { if (c.near || c.far) { drop(c); show(c); } }, again() { hereX = hereZ = NaN; } };
  /** Called every frame. New squares are made one a frame, far out in the haze, so that running never stutters. */
  function refresh(x, z) {
    const cx = Math.floor(x / SQUARE), cz = Math.floor(z / SQUARE);
    if (cx !== hereX || cz !== hereZ) {
      const jump = !(Math.abs(cx - hereX) < 2 && Math.abs(cz - hereZ) < 2); hereX = cx; hereZ = cz;
      for (const [key, c] of chunks) {
        if (Math.hypot(c.cx - cx, c.cz - cz) > REACH + 1.5) { drop(c); chunks.delete(key); }
        else if (c.near || c.far) show(c);
      }
      jobs = [];
      for (let i = -REACH; i <= REACH; i++) for (let j = -REACH; j <= REACH; j++) {
        const d = Math.hypot(i, j); if (d > REACH + 0.3) continue;
        const c = chunks.get((cx + i) + ',' + (cz + j)), next = Math.abs(i) < 3 && Math.abs(j) < 3;   // the ones next to the near squares are readied
        if (!c?.near && !c?.far || next && !c.near) jobs.push([d, cx + i, cz + j, next]);
      }
      jobs.sort((a, b) => b[0] - a[0]);
      if (jump) while (jobs.length) work();
    }
    if (jobs.length) work();
  }
  function work() { const [, i, j, next] = jobs.pop(), c = chunkAt(i, j); if (next) near(c); show(c); }
  const count = (which, kind) => [...chunks.values()].reduce((n, c) => n + (c[which]?.visible ? c[kind].length : 0), 0);
  return { group, refresh, stats: () => ({ chunks: chunks.size, trees: count('near', 'trunks') + count('far', 'farTrunks'), near: count('near', 'trunks'), leaves: count('near', 'leaves'), logs: count('near', 'logs') }) };
}

// ---------- put it together ----------
export function createWorld(scene, { small, calm }) {
  setHour(12); scene.fog = new THREE.Fog('#fff', 60, 375);
  const sky = makeSky(), mountains = makeMountains(), ground = makeGround(), nature = makeScenery();
  scene.add(sky, mountains, ground, nature.group);

  plants.uWind.value = calm ? 0.25 : 1;
  const k = small ? 0.4 : 1;
  const greenery = [
    makePlants(bladeGeometry(0.026, 0.62), 52000 * k | 0, 30, 'grass', 6),
    makePlants(bladeGeometry(0.06, 0.72), 62000 * k | 0, 104, 'grass', 8),
    makePlants(flowerGeometry(), 5200 * k | 0, 60, 'flower', 4),
    makePlants(fernGeometry(), 3000 * k | 0, 64, 'fern', 4),
  ];
  scene.add(...greenery);

  const ambient = new THREE.HemisphereLight('#bcd8f2', '#94845a', 2.2); scene.add(ambient);
  const sight = new THREE.Frustum(), m4 = new THREE.Matrix4();
  let shade = null;   // eases between open country (0) and deep forest (1)
  const sun = new THREE.DirectionalLight('#ffdca0', 3.6);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  const BOX = 68, right = new THREE.Vector3(), over = new THREE.Vector3(), from = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), pin = { x: 1e9, z: 0 };      // BOX: how wide the part of the world with shadows is. pin: the place that its steps are counted from
  const c = sun.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.near = 1; c.far = 190;
  scene.add(sun, sun.target);

  return {
    stats: nature.stats,
    /** Makes the shadow picture coarser, as a part of its full size. */
    setShadows(part) { const { shadow } = sun, size = (small ? 1024 : 2048) * part; if (shadow.mapSize.x === size) return; shadow.mapSize.setScalar(size); shadow.map?.dispose(); shadow.map = null; },
    setDensity(f) { for (const g of greenery) for (const m of g.children) m.geometry.instanceCount = m.userData.full * f | 0; },
    /** truck and trailer are null while the player has none. */
    update(time, hour, camera, feet, airborne, truck, trailer, air = CLEAR_SKY) {
      setHour(hour); setWeather(air);
      scene.fog.color.copy(day.haze.value); ambient.color.copy(day.above); ambient.groundColor.copy(day.below); sun.color.copy(day.lampColor); sun.intensity = day.lampPower;
      const wood = forest(feet.x, feet.z); shade = shade === null || Math.abs(wood - shade) > 0.9 ? wood : shade + (wood - shade) * 0.02;
      scene.fog.near = lerp(60, 12, shade); scene.fog.far = lerp(375, 170, shade); ambient.intensity = day.fill * lerp(1, 0.8, shade); if (air.cloud) scene.fog.far *= 1 - 0.38 * air.cloud; if (air.fog) { scene.fog.near = lerp(scene.fog.near, 2, air.fog); scene.fog.far = lerp(scene.fog.far, 50, air.fog); }
      const sizes = plants.uSizes.value;      // half the width and length of both
      if (trailer) { const { model } = trailer, more = trailer.open && model.gate?.ramp ? model.gate.long / 2 + 0.3 : 0, mid = model.mid - more, hl = model.hl + more, hw = model.hw + (more && 0.15), at = trailer.point(0, mid);      // a ramp that is down lies on the grass too
        plants.uTrailer.value.set(at.x, at.z, trailer.sin, trailer.cos); sizes.z = hw; sizes.w = hl; }
      else plants.uTrailer.value.set(1e7, 1e7, 0, 1);
      if (truck) { const { mid, hw, hl } = truck.model, at = truck.point(0, mid); plants.uTruck.value.set(at.x, at.z, truck.sin, truck.cos); sizes.x = hw; sizes.y = hl; }
      else plants.uTruck.value.set(1e7, 1e7, 0, 1);
      sky.material.uniforms.uTime.value = plants.uTime.value = time;
      sky.position.copy(camera.position); mountains.position.set(camera.position.x, 0, camera.position.z);
      ground.position.set(feet.x, 0, feet.z); nature.refresh(feet.x, feet.z); mapHouses(feet.x, feet.z);
      plants.uCenter.value.set(feet.x, feet.z);
      plants.uFeet.value.set(feet.x, airborne, feet.z);
      camera.updateMatrixWorld(); sight.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const g of greenery) g.userData.cull(feet.x, feet.z, sight);
      // The shadow box moves in whole dots of the shadow picture, as the sun sees it, so that the edges of shadows don't shimmer.
      // The steps are counted from a place close by: from far away the turning of the sun alone would shift them in every frame.
      if (Math.abs(feet.x - pin.x) > 24 || Math.abs(feet.z - pin.z) > 24) { pin.x = Math.round(feet.x / 16) * 16; pin.z = Math.round(feet.z / 16) * 16; }
      const dot = BOX / sun.shadow.mapSize.x, whole = (v, s) => Math.round(v / s) * s; right.crossVectors(UP, day.lamp).normalize(); over.crossVectors(day.lamp, right); from.set(feet.x - pin.x, feet.y, feet.z - pin.z);
      sun.target.position.set(pin.x, 0, pin.z).addScaledVector(right, whole(from.dot(right), dot)).addScaledVector(over, whole(from.dot(over), dot)).addScaledVector(day.lamp, whole(from.dot(day.lamp), 1));
      sun.position.copy(sun.target.position).addScaledVector(day.lamp, 95);
    },
  };
}
