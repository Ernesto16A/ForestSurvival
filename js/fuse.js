// Joins the pieces of a thing that never move by themselves into one shape with colours. Every separate shape takes the computer about as long as
// any other, however small it is, and it is drawn twice: once for the picture and once for the shadows. So a mine out of 23 pieces costs as much as 23 mines out of one.
import * as THREE from 'three';

const mats = new Map(), made = new Map();
/** Pieces can only be joined when nothing but their colour is different. Gives what they have to share, or null for one that has to stay by itself: see-through, glowing, or with something on it. */
function likeness(o) {
  const m = o.material; if (!o.isMesh || o.isInstancedMesh || o.children.length || !o.visible || !m.isMeshLambertMaterial || m.transparent || m.map || m.vertexColors || m.emissive.getHex() || !m.visible) return null;
  return [m.flatShading, m.side, o.castShadow, o.receiveShadow].join();
}
function material(m) {
  const key = m.flatShading + ',' + m.side; if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: m.flatShading, side: m.side })); return mats.get(key);
}
function shape(list) {
  const position = [], normal = [], color = [];
  for (const o of list) {
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix), { r, g: green, b } = o.material.color;
    for (const v of g.attributes.position.array) position.push(v); for (const v of g.attributes.normal.array) normal.push(v); for (let i = g.attributes.position.count; i--;) color.push(r, green, b);
  }
  const g = new THREE.BufferGeometry(); for (const [name, all] of Object.entries({ position, normal, color })) g.setAttribute(name, new THREE.Float32BufferAttribute(all, 3)); return g;
}
/** Joins what is right inside a group. but: pieces that stay as they are, because they move or change colour. once: its shapes are made new every time, so there is no use in keeping the result for the next one that looks the same. */
export function fuse(group, but = [], once = false) {
  const sets = new Map(); for (const o of group.children) { const key = but.includes(o) ? null : likeness(o); if (key) sets.set(key, [...(sets.get(key) ?? []), o]); }
  for (const list of sets.values()) {
    if (list.length < 2) continue; for (const o of list) o.updateMatrix();
    const key = once ? null : list.map(o => o.geometry.uuid + o.material.color.getHex() + o.matrix.elements.map(v => Math.round(v * 1e4)).join()).join('|'); let g = made.get(key); if (!g) { g = shape(list); if (key) made.set(key, g); }
    const one = new THREE.Mesh(g, material(list[0].material)); one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow; group.remove(...list); group.add(one);
  }
  return group;
}
