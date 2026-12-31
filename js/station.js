// The gas station: 10 by 18 metres on stone foundations, with a lane for trucks on both sides. In the middle two pumps carry the roof, and behind them lies a big tank for fuel, with a tap on both sides
// for a hose from a tanker, a barrel or a refinery. Every pump has a hose for each lane, which is taken into the hand and put on a fuel tank: see hoses.js, where 'nozzle' is one of those and 'depot' the big tank.
// Building it, its cable and its light are in power.js, where it is one of the KINDS. Before turning, the lanes run along z, the pumps are at +z and the tank is at -z. Fuel is counted in litres.
import * as THREE from 'three';
import { bar, box, CREAM, drum, knob, KNOB, merge, SOLID } from './shapes.js';
import { haze } from './lamps.js';

/** What it is built from, the middles of its foundations, half its size, and how many litres fit in. */
export const STATION = { beam: 6, steel: 12, hose: 4, screen: 2 }, STATION_TILES = [-4, -2, 0, 2, 4].flatMap(x => [-8, -6, -4, -2, 0, 2, 4, 6, 8].map(z => [x, z])), STATION_HALF = [5, 9], DEPOT = 10000;
/** ROOF: how high the roof is, MID: its middle along it, WIDE and LONG: half its size. It ends 1 m inside the foundations, so nothing sticks through a wall beside it. PUMPS: where the pumps are, along it. BIG: the middle of the tank along it, how high that is, how wide, and half its length. */
const PUMPS = [1.2, 5.2], BIG = [-3.9, 1.32, 0.95, 2.5], ROOF = 4.75, MID = 3.2, WIDE = 4, LONG = 3, CURB = 0.07;
/** Whether a place is under the roof, before turning. */
export const covered = p => Math.abs(p.x) < WIDE && Math.abs(p.z - MID) < LONG;
const RED = '#97402c', DARK = '#2d3238', STEEL = '#8b98a3', GRAY = '#6c757c', PALE = '#c9cfd2', STONE = '#b9b3a6', YELLOW = '#e2a72e', COPPER = '#c46a3c', RUBBER = '#26252a';
/** Its four hoses, numbered from 1: which pump and which side. */
export const SPOUTS = PUMPS.flatMap(z => [-1, 1].map(side => ({ z, side })));
const rest = ({ z, side: s }) => { const curve = new THREE.CatmullRomCurve3([[0.42, 1.02, 0.28], [0.6, 0.6, 0.2], [0.64, 0.36, 0], [0.58, 0.6, -0.25], [0.44, 0.92, -0.28]].map(([a, b, c]) => new THREE.Vector3(a * s, b, z + c))); return new THREE.TubeGeometry(curve, 20, 0.035, 6).toNonIndexed(); };
const pump = z => [[box(0.8, 1.7, 1, 0, 0.92, z), RED], [box(0.84, 0.5, 0.8, 0, 1.35, z), DARK], [box(0.84, 0.06, 1.04, 0, 1.78, z), DARK]], post = z => [[box(0.5, 2.84, 0.5, 0, 3.2, z), STEEL]];
const ends = [-1, 1].flatMap(s => [[box(0.1, 0.42, LONG * 2 + 0.1, s * WIDE, ROOF, MID), RED], [box(WIDE * 2 + 0.1, 0.42, 0.1, 0, ROOF, MID + s * LONG), RED]]);
/** For every material the shapes that each piece of it adds, as in power.js. */
export const STATION_PIECES = {
  beam: [post(PUMPS[0]), post(PUMPS[1]), ...[-1, 1].map(s => [[box(0.16, 0.2, LONG * 2 - 0.1, s * 2.4, ROOF - 0.1, MID), STEEL]]), ...PUMPS.map(z => [[box(WIDE * 2 - 0.1, 0.2, 0.16, 0, ROOF - 0.1, z), STEEL]])],
  steel: [
    [[box(1.4, CURB, 13.6, 0, CURB / 2, 0), STONE], ...[-1, 1].map(s => [box(0.09, CURB + 0.01, 13.6, s * 0.68, CURB / 2, 0), '#e0b93a'])], pump(PUMPS[0]), pump(PUMPS[1]),
    ...[-WIDE / 2, WIDE / 2].flatMap(x => [-LONG / 2, LONG / 2].map(d => [[box(WIDE - 0.02, 0.16, LONG - 0.02, x, ROOF + 0.06, MID + d), CREAM]])), ends,
    [-1.6, 1.6].flatMap(d => [[box(1.3, 0.5, 0.3, 0, 0.3, BIG[0] + d), GRAY]]),
    [[drum(BIG[2], BIG[3] * 2, 0, BIG[1], BIG[0], 16, 'z'), PALE], ...[-1.6, 1.6].map(d => [drum(BIG[2] + 0.02, 0.18, 0, BIG[1], BIG[0] + d, 16, 'z'), YELLOW])],
    [[drum(0.2, 0.12, 0, BIG[1] + BIG[2] + 0.04, BIG[0] + 0.7, 12), DARK], ...knob(0, BIG[1] + BIG[2] - 0.01, BIG[0] - 2.1)],
    [-1, 1].flatMap(s => [[drum(0.07, 0.3, s * (BIG[2] + 0.02), 0.85, BIG[0], 10, 'x'), GRAY], [box(0.14, 0.2, 0.2, s * (BIG[2] + 0.12), 0.85, BIG[0]), DARK], [drum(0.12, 0.035, s * (BIG[2] + 0.12), 1.08, BIG[0], 10), '#b8432c'], [drum(0.085, 0.12, s * (BIG[2] + 0.24), 0.85, BIG[0], 10, 'x'), COPPER]]),
  ],
  hose: SPOUTS.map(p => [[rest(p), RUBBER], [box(0.1, 0.3, 0.12, p.side * 0.46, 0.95, p.z + 0.28), YELLOW]]),
  screen: PUMPS.map(z => [-1, 1].map(s => [box(0.03, 0.3, 0.68, s * 0.425, 1.42, z), '#10222b'])),
};
/** Where its cable goes to. */
export const STATION_PLUG = [0, BIG[1] + BIG[2] - 0.01 + KNOB, BIG[0] - 2.1];
/** What stands in the way of the player and of vehicles: { x, z, r }, before turning. */
export const STATION_SOLID = [...PUMPS.flatMap(z => [-0.25, 0.25].map(d => [0, z + d, 0.45])), ...[-2, -1, 0, 1, 2].map(d => [0, BIG[0] + d * 0.8, BIG[2] - 0.05])];
/** Where it can be looked at. */
export const STATION_POINTS = [...PUMPS.flatMap(z => [0.4, 0.9, 1.4, 1.9, 2.6].flatMap(y => [-0.3, 0, 0.3].map(d => [0, y, z + d]))), ...[0.6, 1.2, 1.8].flatMap(y => [-2, -1, 0, 1, 2].map(d => [0, y, BIG[0] + d]))];
/** How far a place is from what can be used, before turning. */
export const toStation = p => Math.min(...[[PUMPS[0] - 0.4, PUMPS[1] + 0.4, 0.4], [BIG[0] - BIG[3], BIG[0] + BIG[3], BIG[2]]].map(([z0, z1, w]) => Math.hypot(Math.max(0, Math.abs(p.x) - w), Math.max(0, z0 - p.z, p.z - z1))));
/** Which part of it a place is at: the number of a hose, or 0 for the tank. */
export const partAt = p => p.z < -1 ? 0 : SPOUTS.findIndex(o => o.side === (p.x < 0 ? -1 : 1) && Math.abs(o.z - p.z) <= 2.05 + (p.z > 3 ? 9 : 0)) + 1;
/** Where the hose of a pump leaves it, and where one goes on the tank: { x, y, z, dx }. */
export const spoutAt = n => { const { z, side } = SPOUTS[n - 1]; return { x: side * 0.46, y: 1.02, z: z + 0.28, dx: side }; }, tapOf = s => ({ x: s * (BIG[2] + 0.28), y: 0.85, z: BIG[0], dx: s });

// ---------- what shows once it is finished ----------
const W = 512, H = 128, SMALL = [0, 0.5], LARGE = [0.5, 1];
/** A plane that looks to the side s, or with s 0 to +z, and shows a strip of the picture. */
function plate(wide, high, x, y, z, s, [v0, v1]) { const g = new THREE.PlaneGeometry(wide, high), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) ? v1 : v0); if (s) g.rotateY(s * Math.PI / 2); g.translate(x, y, z); return g; }
const bold = (ctx, size, text = '', most = 480) => { ctx.textAlign = 'center'; do ctx.font = `700 ${size}px "Barlow Condensed", Impact, sans-serif`; while (ctx.measureText(text).width > most && --size > 14); };
let sign = null;
function title() {
  if (sign) return sign; const c = document.createElement('canvas'); c.width = 640; c.height = 84; const g = c.getContext('2d'); g.fillStyle = RED; g.fillRect(0, 0, 640, 84); g.fillStyle = CREAM; bold(g, 70, 'GAS STATION', 610); g.fillText('GAS STATION', 320, 67); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return sign = new THREE.MeshLambertMaterial({ map });
}
const BULBS = merge(PUMPS.flatMap(z => [-2.9, 2.9].map(x => [box(1.6, 0.05, 0.4, x, ROOF - 0.225, z), '#ffffff']))), SHINING = new THREE.MeshBasicMaterial({ color: '#fff0c4', toneMapped: false }), LENS = new THREE.MeshLambertMaterial({ color: '#d5dadb' });
export function dressStation(o) {
  const c = document.createElement('canvas'); c.width = W; c.height = H * 2; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const mat = new THREE.MeshBasicMaterial({ map });
  o.screens = { ctx: c.getContext('2d'), map, mat, shown: null }; for (const s of [-1, 1]) { for (const z of PUMPS) o.group.add(new THREE.Mesh(plate(0.64, 0.26, s * 0.443, 1.42, z, s, LARGE), mat)); o.group.add(new THREE.Mesh(plate(2.2, 0.55, s * (BIG[2] + 0.03), BIG[1] + 0.16, BIG[0], s, SMALL), mat)); }
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.42), title()); m.position.set(0, ROOF, MID + s * (LONG + 0.055)); if (s < 0) m.rotation.y = Math.PI; o.group.add(m); }
  o.rests = SPOUTS.map(p => { const m = new THREE.Mesh(merge([[rest(p), RUBBER], [box(0.1, 0.3, 0.12, p.side * 0.46, 0.95, p.z + 0.28), YELLOW]]), SOLID); m.castShadow = true; o.group.add(m); return m; });
  const lens = new THREE.Mesh(BULBS, LENS); o.shine = new THREE.Group(); const glow = new THREE.Mesh(BULBS, SHINING); glow.position.y = -0.006; o.shine.add(glow); for (const z of PUMPS) for (const x of [-2.9, 2.9]) { const s = new THREE.Sprite(haze()); s.position.set(x, ROOF - 0.3, z); s.scale.set(2.6, 1.4, 1); o.shine.add(s); } o.shine.visible = false; o.group.add(lens, o.shine); write(o);
}
export function dropStation(o) { if (!o.screens) return; o.screens.map.dispose(); o.screens.mat.dispose(); o.screens = null; }
const litres = n => Math.round(n).toLocaleString('en-US');
function write(o) {
  const p = o.screens, n = Math.round(o.fuel); if (p.shown === n) return; p.shown = n; const { ctx } = p; ctx.fillStyle = '#10222b'; ctx.fillRect(0, 0, W, H * 2);
  ctx.fillStyle = n ? '#8fe3b0' : '#e08a72'; bold(ctx, 100, `${litres(n)} L`); ctx.fillText(n ? `${litres(n)} L` : 'EMPTY', W / 2, 98); bold(ctx, 62, `FUEL ${litres(n)} of ${litres(DEPOT)} L`); ctx.fillText(`FUEL ${litres(n)} of ${litres(DEPOT)} L`, W / 2, H + 60); ctx.fillStyle = '#29414c'; ctx.fillRect(26, H + 80, W - 52, 28); ctx.fillStyle = YELLOW; ctx.fillRect(26, H + 80, (W - 52) * Math.min(1, n / DEPOT), 28); p.map.needsUpdate = true;
}
/** used(n): whether hose n is in the hand or on something now. */
export function runStation(o, used) { if (!o.screens) return; write(o); o.rests.forEach((m, i) => { m.visible = !used(i + 1); }); }
export const stationText = o => `${litres(o.fuel)} of ${litres(DEPOT)} L of fuel`;
/** What it looks like on the map, in metres: the lanes, the island with the tank and the pumps, and the roof as a line. */
export function drawStation(g) { g.fillStyle = '#b9b2a2'; g.fillRect(-5, -9, 10, 18); g.fillStyle = PALE; g.fillRect(-BIG[2], BIG[0] - BIG[3], BIG[2] * 2, BIG[3] * 2); g.fillStyle = RED; for (const z of PUMPS) g.fillRect(-0.6, z - 0.6, 1.2, 1.2); g.strokeStyle = RED; g.lineWidth = 0.4; g.strokeRect(-WIDE + 0.2, MID - LONG + 0.2, WIDE * 2 - 0.4, LONG * 2 - 0.4); }
