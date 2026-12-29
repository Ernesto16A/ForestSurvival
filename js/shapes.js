// Simple shapes with colours, for what has to do with electricity and oil: see power.js and oil.js.
import * as THREE from 'three';
import { join } from './world.js';

export const box = (w, h, l, x, y, z) => { const g = new THREE.BoxGeometry(w, h, l); g.translate(x, y, z); return g; };
export const drum = (r, h, x, y, z, n = 10, way = 'y', top = r) => { const g = new THREE.CylinderGeometry(top, r, h, n); if (way === 'x') g.rotateZ(Math.PI / 2); if (way === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
/** A square bar from one point to another. */
export const bar = (a, b, w, l = w) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = new THREE.BoxGeometry(w, v.length(), l); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; };
/** Joins [shape, colour] pairs into one. */
export function merge(parts) {
  const g = join(parts.map(p => p[0]), parts.map(p => p[1])), color = []; for (const [geo, c] of parts) { const { r, g, b } = new THREE.Color(c); for (let i = 0; i < (geo.index ?? geo.attributes.position).count; i++) color.push(r, g, b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); return g;
}
export const CREAM = '#efe0bb', SOLID = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
/** What a wire is fixed to. KNOB: how far above its foot. */
export const knob = (x, y, z) => [[drum(0.05, 0.06, x, y + 0.03, z, 8), CREAM], [drum(0.032, 0.05, x, y + 0.085, z, 8), CREAM], [drum(0.05, 0.04, x, y + 0.13, z, 8), CREAM]], KNOB = 0.12;
