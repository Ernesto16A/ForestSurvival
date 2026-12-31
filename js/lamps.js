// Light poles: what they look like and how they light up what is around them at night. They stand in the list of power.js like the wooden poles, carry cables too, and each takes one coal, or 10 L of fuel, out of a generator every evening when it goes on. One that gets nothing stays dark until there is some. E switches one off and on, which makes no difference for its cables.
// The light is worked out in the shader that nearly everything is drawn with, for the few lamps closest to the player. By day, and where there are none, that costs nothing. It casts no shadows.
import * as THREE from 'three';
import { bar, box, drum, knob, merge } from './shapes.js';

/** cost: what one is built from. AT: where its light is, before it is turned. */
export const LAMP = { beam: 1, glass: 1, wire: 1 };
const AT = [0, 3.56, 0.85], FROM = 19.5, TO = 6.5, MOST = 12, FAR = 13, STEEL = '#4a555d', DARK = '#33393f', PALE = '#c9d3d6', COPPER = '#c46a3c';
export const LAMP_PIECES = {
  beam: [[[drum(0.085, 3.72, 0, 1.8, 0, 8, 'y', 0.055), STEEL], [box(0.3, 0.05, 0.3, 0, 0.025, 0), DARK], [box(0.2, 0.24, 0.2, 0, 0.17, 0), DARK], [box(1, 0.07, 0.07, 0, 2.98, 0.1), STEEL], ...[-0.42, 0.42].flatMap(x => knob(x, 3.02, 0.1)),
    [box(0.06, 0.06, 0.9, 0, 3.66, 0.42), STEEL], [bar([0, 3.32, 0], [0, 3.64, 0.36], 0.04), STEEL], [box(0.34, 0.09, 0.5, 0, 3.655, 0.86), DARK]]],
  glass: [[[box(0.28, 0.05, 0.42, 0, 3.59, 0.86), PALE]]],
  wire: [[[drum(0.012, 2.8, 0.07, 1.62, 0.05, 5), COPPER]]],
};
const LENS = merge([[box(0.3, 0.06, 0.44, 0, 3.583, 0.86), '#ffffff']]), SHINING = new THREE.MeshBasicMaterial({ color: '#fff0c4', toneMapped: false });
let halo = null;
export function haze() {
  if (halo) return halo; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,224,160,.6)'); r.addColorStop(0.3, 'rgba(255,205,130,.16)'); r.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return halo = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
}
/** What shines on a finished one: hidden until it is on. */
export function dressLamp(o) { o.shine = new THREE.Group(); const lens = new THREE.Mesh(LENS, SHINING), s = new THREE.Sprite(haze()); s.position.set(AT[0], AT[1], AT[2]); s.scale.setScalar(2.6); o.shine.add(lens, s); o.shine.visible = false; o.group.add(o.shine); }

// ---------- the light in the shader ----------
// The first four numbers: which way is up as the camera sees it, and how many lamps follow. Then for each: where it is as the camera sees it, and how bright. The array is the same one for every material: three.js only copies plain lists.
const lit = new Float32Array((MOST + 1) * 4), { lambert } = THREE.ShaderLib;
// The flashlight of the phone: where it is as the camera sees it, and how bright. It shines the way the camera looks.
const torch = new Float32Array(4), REACH = 34;
lambert.uniforms.uLamps = { value: lit }; lambert.uniforms.uTorch = { value: torch };
lambert.fragmentShader = `uniform vec4 uLamps[${MOST + 1}]; uniform vec4 uTorch;\n` + lambert.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  for (int i = 1; i <= ${MOST}; i++) {
    if (float(i) > uLamps[0].w) break;
    vec3 way = uLamps[i].xyz + vViewPosition; float far = dot(way, way); if (far > ${(FAR * FAR).toFixed(1)}) continue;
    way /= sqrt(far); float edge = 1. - far / ${(FAR * FAR).toFixed(1)};
    reflectedLight.directDiffuse += vec3(1., .78, .47) * uLamps[i].w * edge * edge / (1. + .06 * far) * smoothstep(.12, .6, dot(way, uLamps[0].xyz)) * (.25 + .75 * max(0., dot(way, normal))) * diffuseColor.rgb;
  }
  if (uTorch.w > 0.) {
    vec3 way = uTorch.xyz + vViewPosition; float far = length(way), edge = max(0., 1. - far / ${REACH}.); way /= max(far, .01);
    reflectedLight.directDiffuse += vec3(.93, .97, 1.) * uTorch.w * edge * edge / (1. + .004 * far * far) * (smoothstep(.8, .93, way.z) + .5 * smoothstep(.95, .995, way.z)) * (.3 + .7 * max(0., dot(way, normal))) * diffuseColor.rgb;
  }`);

const v = new THREE.Vector3(), place = o => v.set(...(o.plan.at ?? AT)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, o.turn).add(o.group.position);
/** Every light pole of the power net. */
export class Lamps {
  /** beam: the flashlight, { at: where it is, or null for in front of the camera }, or null when it is off. */
  constructor(power) { this.beam = null; this.power = power; this.hour = 12; this.wait = 0; this.list = []; this.near = []; }
  get dark() { return this.hour >= FROM || this.hour < TO; }
  /** Why one gives no light, or null. */
  lacks(o) { return !this.power.gensOf(o).length ? 'it needs a cable from a generator' : o.lit ? null : this.power.lacks(o); }
  text(o) { const no = this.lacks(o); return `${o.plan.serves ? 'Light' : 'Light pole'}: ${o.off ? 'switched off' : no ? `no power, ${no}` : this.dark ? 'it is on' : 'it lights up in the evening'}`; }
  /** Switches one off or on. */
  flip(o) { o.off = !o.off; this.power.nets = null; }
  /** Whether it can be on now. lit: what it needs for this night was taken already. */
  feed(o) { const { power } = this; if (o.off || this.lacks(o)) return false; if (!o.lit) { power.burn(o, 1); o.lit = true; } power.use(o); return true; }
  update(dt, pos, far) {
    if ((this.wait -= dt) <= 0) { this.wait = 0.4; this.list = this.power.list.filter(o => o.plan.light && this.power.done(o)); const off = o => Math.hypot(o.x - pos.x, o.z - pos.z); this.near = this.list.length > MOST ? [...this.list].sort((a, b) => off(a) - off(b)).slice(0, MOST - 2) : this.list; }
    const { dark } = this; for (const o of this.list) { if (!dark) o.lit = false; const on = dark && this.feed(o); o.bright += ((on ? 1 : 0) - o.bright) * (1 - Math.exp(-5 * dt)); if (o.bright < 0.01) o.bright = 0; o.share += ((this.near.includes(o) ? 1 : 0) - o.share) * (1 - Math.exp(-4 * dt)); if (o.share < 0.01) o.share = 0; if (o.shine) o.shine.visible = o.bright > 0.3; }
  }
  /** Hands the lights to the shader, right before everything is drawn. */
  show(camera) {
    const { beam } = this; torch[3] = 0;
    if (beam) { const h = this.hour, day = Math.min(1, Math.max(0, Math.min(h - 5.5, 19.5 - h) / 1.5)); if (beam.at) { camera.updateMatrixWorld(); v.copy(beam.at).applyMatrix4(camera.matrixWorldInverse); } else v.set(0.22, -0.2, -0.3); v.toArray(torch); torch[3] = 1.7 - 1.2 * day; }
    let n = 0; for (const o of this.list) { const w = o.bright * o.share; if (!w || n === MOST || !this.power.list.includes(o)) continue; if (!n) camera.updateMatrixWorld(); n++; place(o).applyMatrix4(camera.matrixWorldInverse).toArray(lit, n * 4); lit[n * 4 + 3] = w * (o.plan.strong ?? 1.5); }
    if (n) v.set(0, 1, 0).transformDirection(camera.matrixWorldInverse).toArray(lit, 0); lit[3] = n;
  }
}
