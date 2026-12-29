// Screens on a silo, and on the back of a tanker, see gauge in vehicle.js. On a silo one can hang above the way through on each of the two sides, big enough to read from a cab. It shows what is in the silo and how much.
import * as THREE from 'three';
import { massOf } from './bulk.js';
import { fuse } from './fuse.js';

export const WIDE = 1.7, TALL = 0.85;
const W = 512, H = 256, CASE = new THREE.MeshLambertMaterial({ color: '#2b2f36', flatShading: true }), GLASS = new THREE.PlaneGeometry(WIDE - 0.1, TALL - 0.1), BODY = new THREE.BoxGeometry(WIDE, TALL, 0.08), ROD = new THREE.BoxGeometry(0.06, 0.2, 0.06);
const TINTS = { stone: '#b3aea2', ore: '#c8703f', copperore: '#6fb39a', zincore: '#9db3d6', sand: '#e6cb84', coal: '#8b8d99', oil: '#9a8468', fuel: '#e2a72e', bitumen: '#b9bec4', sulfur: '#f0e04a', water: '#4f9fc4' };
const see = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), FAINT = see('#7cc8ff', 0.45), CLEAR = see('#a9deff', 0.8);

/** hung: with the two rods that it hangs from. */
function body(group, mat, hung) { for (const [g, x, y] of [[BODY, 0, 0], ...hung ? [[ROD, -0.6, TALL / 2 + 0.08], [ROD, 0.6, TALL / 2 + 0.08]] : []]) { const m = new THREE.Mesh(g, mat); m.position.set(x, y, 0); m.castShadow = mat === CASE; group.add(m); } return group; }
/** The blueprint of one. bright(yes) shows whether it is the one that is aimed at. */
export function ghostDisplay(hung = true) { const object = body(new THREE.Group(), FAINT, hung); return { object, bright(yes) { for (const m of object.children) m.material = yes ? CLEAR : FAINT; } }; }
/** The picture that all screens of a silo show. */
export function makePicture() {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return { ctx: canvas.getContext('2d'), map, mat: new THREE.MeshBasicMaterial({ map }), shown: null };
}
export function dropPicture(p) { p.map.dispose(); p.mat.dispose(); }
export function makeDisplay(picture, hung = true) { const group = fuse(body(new THREE.Group(), CASE, hung)), glass = new THREE.Mesh(GLASS, picture.mat); glass.position.z = 0.055; group.add(glass); return group; }
/** Draws it again when something has changed. name: what it is called, unit: behind the numbers. */
export function draw(p, kind, n, full, name, unit = '') {
  const key = n ? `${kind} ${n}` : 'empty'; if (p.shown === key) return; p.shown = key;
  const { ctx } = p, tint = TINTS[kind] ?? '#d8cfba', write = (text, x, y, size, color, align, most) => { ctx.textAlign = align; ctx.fillStyle = color; do ctx.font = `700 ${size}px "Barlow Condensed", Impact, sans-serif`; while (ctx.measureText(text).width > most && --size > 14); ctx.fillText(text, x, y); };
  ctx.fillStyle = '#10222b'; ctx.fillRect(0, 0, W, H);
  if (!n) { write('EMPTY', W / 2, 142, 96, '#7f98a3', 'center', 460); write(`Room for ${full.toLocaleString('en')}${unit}`, W / 2, 200, 40, '#7f98a3', 'center', 460); }
  else {
    ctx.fillStyle = tint; ctx.fillRect(28, 26, 38, 38); write((name ?? massOf(kind)).toUpperCase(), 80, 62, 50, '#e9f3f5', 'left', 400);
    write(n.toLocaleString('en'), 28, 176, 124, '#ffffff', 'left', 300); write(`of ${full.toLocaleString('en')}${unit}`, W - 28, 176, 46, '#9fb6bf', 'right', 160);
    ctx.fillStyle = '#29414c'; ctx.fillRect(28, 204, W - 56, 28); ctx.fillStyle = tint; ctx.fillRect(28, 204, Math.max(4, (W - 56) * Math.min(1, n / full)), 28);
  }
  p.map.needsUpdate = true;
}
