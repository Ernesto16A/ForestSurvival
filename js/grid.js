// The grid that everything from the build menu stands on: cells of 1 by 1 metre, in chunks of 16 by 16 cells.
import * as THREE from 'three';

export const CELL = 1, CHUNK = 16;
const QUARTER = Math.PI / 2;
/** The middle of a stretch of so many cells that is closest to a place. */
const middle = (v, cells, cell = CELL) => cells / cell & 1 ? Math.floor(v / cell) * cell + cell / 2 : Math.round(v / cell) * cell;
/** Fits something to the grid. size: how many cells it takes, from left to right and from back to front. ahead: how far the middle of those is ahead of its own middle.
 *  cell: 2 for what has to meet the foundations, which lie in tiles of 2 by 2.
 *  Gives { x, z, turn, cells }, where cells is the ground it covers: its middle and half its size. */
export function fit(x, z, yaw, [w, l], ahead = 0, cell = CELL) {
  const q = Math.round(yaw / QUARTER), turn = q * QUARTER, sin = Math.round(Math.sin(turn)), cos = Math.round(Math.cos(turn)), [wx, wz] = q & 1 ? [l, w] : [w, l];
  const cx = middle(x + sin * ahead, wx, cell), cz = middle(z + cos * ahead, wz, cell);
  return { x: cx - sin * ahead, z: cz - cos * ahead, turn, cells: { x: cx, z: cz, hw: wx / 2 * CELL, hl: wz / 2 * CELL } };
}

/** The lines on the ground while something is being placed, with thicker ones between chunks. The cells it would cover are filled. */
export function gridLines() {
  const uniforms = { uCells: { value: new THREE.Vector4() }, uNo: { value: 0 } }, geo = new THREE.PlaneGeometry(26, 26); geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vXZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vXZ = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec4 uCells; uniform float uNo; varying vec2 vXZ;
      float line(vec2 p, float every, float wide){ vec2 d = abs(fract(p / every + .5) - .5) * every, w = fwidth(p); vec2 a = (1. - smoothstep(vec2(wide), vec2(wide) + w * 1.2, d)) * min(vec2(1.), wide * 2. / w + .25); return max(a.x, a.y); }
      void main(){
        float fade = 1. - smoothstep(5., 12., distance(vXZ, uCells.xy)); vec2 off = abs(vXZ - uCells.xy) - uCells.zw; float inside = 1. - step(0., max(off.x, off.y));
        float a = max(line(vXZ, ${CELL.toFixed(1)}, .012) * .5, line(vXZ, ${CHUNK.toFixed(1)}, .045) * .95) * fade;
        vec3 tint = mix(vec3(.49,.78,1.), vec3(1.,.35,.28), uNo); a = max(a, inside * .32);
        gl_FragColor = vec4(mix(vec3(1.,.96,.86), tint, inside), a);
        #include <colorspace_fragment>
      }` }));
  mesh.renderOrder = 2;
  return { mesh, show(cells, no, y = 0) { mesh.position.set(cells.x, y + 0.045, cells.z); uniforms.uCells.value.set(cells.x, cells.z, cells.hw, cells.hl); uniforms.uNo.value = no ? 1 : 0; } };
}
