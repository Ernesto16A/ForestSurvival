// What the crosshair is right on: a look at the real shape of every thing, not at how close it passes to the middle.
import * as THREE from 'three';
import { KINDS } from './items.js';

const ray = new THREE.Ray(), own = new THREE.Ray(), back = new THREE.Matrix4(), ball = new THREE.Sphere(), box = new THREE.Box3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at = new THREE.Vector3(), MARGIN = 0.02;
/** How far along the look a shape is hit, as { t, solid }, or null. solid: the shape itself, and not just the box around it, such as between the boards of a pallet. */
export function strike(geo, matrix, from, look) {
  if (!geo.boundingSphere) geo.computeBoundingSphere(); if (!geo.boundingBox) geo.computeBoundingBox();
  ray.origin.copy(from); ray.direction.copy(look); if (!ray.intersectsSphere(ball.copy(geo.boundingSphere).applyMatrix4(matrix).set(ball.center, ball.radius + MARGIN))) return null;
  own.copy(ray).applyMatrix4(back.copy(matrix).invert()); if (!own.intersectBox(box.copy(geo.boundingBox).expandByScalar(MARGIN), at)) return null;
  const t = at.applyMatrix4(matrix).distanceTo(from), p = geo.attributes.position, { index } = geo, n = index ? index.count : p.count; let first = Infinity;
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, index ? index.getX(i) : i); b.fromBufferAttribute(p, index ? index.getX(i + 1) : i + 1); c.fromBufferAttribute(p, index ? index.getX(i + 2) : i + 2);
    if (own.intersectTriangle(a, b, c, false, at)) first = Math.min(first, at.applyMatrix4(matrix).distanceTo(from));
  }
  return first < Infinity ? { t: first, solid: true } : { t, solid: false };
}
/** The first thing on the look out of a list of { it, matrix, ground }, as { it, x, y, z, ground }, or null. counts: whether a point is one to look at. A shape that is hit goes before one whose box is only passed through. */
export function strikes(list, from, look, counts) {
  let best = null;
  for (const o of list) {
    const { it, matrix } = o;
    const hit = strike(KINDS[it.kind].geo, matrix, from, look); if (!hit || best && (best.solid && !hit.solid || best.solid === hit.solid && best.t <= hit.t)) continue;
    const x = from.x + look.x * hit.t, y = from.y + look.y * hit.t, z = from.z + look.z * hit.t; if (counts(x, y, z, o)) best = { ...hit, it, x, y, z, ground: !!o.ground };
  }
  return best;
}
