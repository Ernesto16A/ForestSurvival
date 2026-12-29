// A standing trunk with a wedge cut out of it by the axe.
import * as THREE from 'three';

const SIDES = 7, HIGH = 4.2, LOW_R = 0.34, TOP_R = 0.17;      // the trunk's shape in world.js, before it is stretched
const PALE = new THREE.Color('#d8b27c'), PALER = new THREE.Color('#e6c793'), material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

/** Cuts away what lies in front of a plane, out of a solid without dents. faces: [{ points, color }]. The cut gets a face of its own. */
function clip(faces, normal, point, color) {
  const out = [], rim = [], ahead = p => p.clone().sub(point).dot(normal);
  for (const f of faces) {
    const pts = [];
    f.points.forEach((a, i) => {
      const b = f.points[(i + 1) % f.points.length], da = ahead(a), db = ahead(b); if (da <= 0) pts.push(a);
      if (da * db < 0) { const c = a.clone().lerp(b, da / (da - db)); pts.push(c); rim.push(c); }
    });
    if (pts.length > 2) out.push({ points: pts, color: f.color });
  }
  if (rim.length > 2) {      // the points around the cut, in order
    const mid = rim.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(rim.length), u = rim[0].clone().sub(mid).normalize(), v = normal.clone().cross(u), turn = p => { const d = p.clone().sub(mid); return Math.atan2(d.dot(v), d.dot(u)); };
    out.push({ points: rim.sort((a, b) => turn(a) - turn(b)), color });
  }
  return out;
}
/** trunk: { m: its matrix, x, z: what to add to it, color }. dir: the side that is cut, y: how high, deep: from 0 to 1, how far through. */
export function notched(trunk, dir, y, deep) {
  const m = new THREE.Matrix4().fromArray(trunk.m), ring = v => Array.from({ length: SIDES }, (_, i) => { const a = i / SIDES * Math.PI * 2, r = LOW_R + (TOP_R - LOW_R) * v; return new THREE.Vector3(Math.sin(a) * r, v * HIGH, Math.cos(a) * r).applyMatrix4(m); });
  const foot = ring(0)[0].y, top = ring(1)[0].y, [low, middle, high] = [ring(0), ring((y - foot) / (top - foot)), ring(1)], tube = (a, b) => a.map((p, i) => { const j = (i + 1) % SIDES; return { points: [p, a[j], b[j], b[i]], color: trunk.color }; });
  // The solid is open at both ends, where it can't be seen. Its middle is given a face, so that the cut has a whole rim.
  const lid = (pts, up) => ({ points: up ? pts : [...pts].reverse(), color: PALE });
  const axis = new THREE.Vector3(m.elements[12], y, m.elements[14]), out = new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)), radius = Math.max(...middle.map(p => p.clone().sub(axis).dot(out)));
  const depth = radius * 2 * deep, half = 0.05 + depth * 0.42, bottom = axis.clone().addScaledVector(out, radius - depth);
  const faces = [];
  for (const s of [-1, 1]) {      // below and above the cut
    const normal = out.clone().multiplyScalar(half).setY(-s * depth * 1.12).normalize();
    faces.push(...clip([...(s < 0 ? tube(low, middle) : tube(middle, high)), lid(middle, s < 0)], normal, bottom, s < 0 ? PALER : PALE));
  }
  const pos = [], tint = [];
  for (const f of faces) for (let i = 1; i < f.points.length - 1; i++) for (const p of [f.points[0], f.points[i], f.points[i + 1]]) { pos.push(p.x - axis.x, p.y, p.z - axis.z); tint.push(f.color.r, f.color.g, f.color.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material); mesh.position.set(axis.x + trunk.x, 0, axis.z + trunk.z); mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
