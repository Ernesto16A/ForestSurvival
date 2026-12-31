// Houses, put together from parts by the player: foundations, walls, floors, stairs and roofs. Every part fits a grid of tiles of
// 2 by 2 metres, so that they always meet. A tile's middle has odd coordinates, and a wall stands on the edge between two tiles.
// A level is a storey: level 0 is the top of the foundations, and every next one is a wall higher.
import * as THREE from 'three';
import { aloft, groundAt, join, obstaclesNear, setHouse, setPlaced } from './world.js';
import { BLOCKED, GHOST } from './fires.js';

export const BASE = 0.3, STOREY = 2.6;                    // how high a foundation and a storey are
const GATE = 2.3;      // how high a gate is, enough for a forklift
const RISE = 1.2, THICK = 0.12, HEAD = 1.72, STEP = 0.45, LEVELS = 4;      // RISE: how much a roof climbs over a tile. HEAD: the room a player needs. STEP: how high they step up
const WOOD = ['#a8743f', '#96683a', '#b07c46'], BARK = '#6b4c33', POST = '#8a6238', STICK = '#b98a58';

// ---------- what the parts look like ----------
// Every log, plank and stick that is brought turns into a few pieces: boxes [width, height, length, x, y, z, colour, tilt], or flat shapes { points, thick, color }.
const boards = (n, make) => Array.from({ length: n }, (_, i) => make(i, WOOD[i * 2 % 3]));
const WALL = STOREY, LOW = WALL / 3, YARD = BASE + LOW, post = (x, y0, y1, w = 0.14) => [w, y1 - y0, w, x, (y0 + y1) / 2, 0, POST];
// LOW: how high a low wall is, a third of a whole one. YARD: a fence, which ends as high as a low wall on a foundation. A fence gate on a foundation is only as high as the low walls beside it.
/** Boards on top of each other between two heights and two sides. */
const cladding = (y0, y1, x0, x1, first = 0) => { const n = Math.max(1, Math.round((y1 - y0) / 0.21)), h = (y1 - y0) / n; return boards(n, i => [x1 - x0, h, i & 1 ? THICK - 0.03 : THICK, (x0 + x1) / 2, y0 + (i + 0.5) * h, 0, WOOD[(i + first) * 2 % 3]]); };
/** The door itself, measured from its hinges: upright boards with two across, and a handle on both sides. */
const LEAF = { x: -0.46, wide: 0.92, high: 2.06, open: 1.5 }, leaf = [
  ...boards(4, i => [LEAF.wide / 4 + 0.002, LEAF.high, i & 1 ? 0.04 : 0.05, LEAF.wide * (i + 0.5) / 4, LEAF.high / 2 + 0.02, 0, WOOD[(i * 2 + 1) % 3]]),
  ...[0.4, 1.66].flatMap(y => [[LEAF.wide - 0.08, 0.13, 0.085, LEAF.wide / 2, y, 0, POST], [0.2, 0.06, 0.1, 0.09, y, 0, '#4a4640']]), [0.035, 0.2, 0.15, LEAF.wide - 0.1, 1.04, 0, '#4a4640'],
];
/** The wing of a gate, which fills a whole wall section, measured from its hinges: upright boards, three across and a brace. Above it is the beam that carries what is on top. */
const WING = { x: -0.92, wide: 1.91, high: 2.36, open: 1.5 }, TOP = 2.42, wing = [
  ...boards(8, i => [WING.wide / 8 + 0.002, WING.high, i & 1 ? 0.045 : 0.055, WING.wide * (i + 0.5) / 8, WING.high / 2 + 0.03, 0, WOOD[(i * 2 + 1) % 3]]),
  ...[0.36, 1.2, 2.06].flatMap(y => [[WING.wide - 0.08, 0.15, 0.095, WING.wide / 2, y, 0, POST], [0.34, 0.07, 0.115, 0.16, y, 0, '#4a4640']]), [0.04, 0.26, 0.17, WING.wide - 0.12, 0.86, 0, '#4a4640'],
];
/** The wing of a fence gate, measured from its hinges: rails between two uprights, and a brace. */
const RAILS = [0.32, 0.67, 1.02], HURDLE = { x: -0.92, wide: 1.84, high: 1.13, open: 1.5 }, hurdle = [
  ...RAILS.map((y, i) => [HURDLE.wide, 0.11, 0.045, HURDLE.wide / 2, y, 0, WOOD[i]]),
  ...[0.09, HURDLE.wide - 0.08].map(x => [0.1, 0.93, 0.075, x, 0.67, 0, POST]), { points: [[0.14, 0.25], [0.26, 0.25], [HURDLE.wide - 0.13, 1.09], [HURDLE.wide - 0.25, 1.09]], thick: 0.062, color: POST }, ...[RAILS[0], RAILS[2]].map(y => [0.26, 0.05, 0.095, 0.1, y, 0, '#4a4640']), [0.035, 0.12, 0.13, HURDLE.wide - 0.08, 1.05, 0, '#4a4640'],
];
const HUNG = { leaf: LEAF, swing: WING, wicket: HURDLE }, WINGS = { leaf, swing: wing, wicket: hurdle }, SEEN = { swing: [0.2, 0.6, 1, 1.4, 1.75], leaf: [0.2, 0.46, 0.72], wicket: [0.2, 0.55, 0.9, 1.25, 1.65] };      // SEEN: where on it one can aim.
const shifted = (pieces, by) => pieces.map(p => p.points ? { ...p, points: p.points.map(([x, y]) => [x + by, y]) } : [p[0], p[1], p[2], p[3] + by, ...p.slice(4)]);
// what swings on hinges, by the type of its part
// Where two parts would end in the same plane, one of them is OVER the other, so that the colours don't flicker: floors over the tops of walls, gables over the walls below them, and every other roof over the next one.
const OVER = 0.002;
const deck = (s, y) => boards(4, i => [2, 0.06, 0.238, 0, y - 0.03, s * (0.125 + i * 0.25), WOOD[(i * 2 + (s > 0 ? 1 : 0)) % 3]]);
const slope = Math.atan(RISE / 2), along = 2 / Math.cos(slope);
/** A box lying on the slope of a roof. t: how far up, from 0 to 1, lift: how far above it. */
const onSlope = (w, h, l, x, t, lift, color) => [w, h, l, x, t * RISE - 0.03 + lift * Math.cos(slope), t * 2 - 1 - lift * Math.sin(slope), color, -slope];
const HOLE = 0.42, PARTS = {
  base: { name: 'Foundation', slot: 'base', needs: { log: 2, plank: 2 }, make: {
    log: [-1, 1].map(s => [[1.98, 0.26, 0.22, 0, 0.11, s * 0.88, BARK], [0.22, 0.26, 1.54, s * 0.88, 0.11, 0, BARK]]),
    plank: [-1, 1].map(s => deck(s, BASE)) } },
  wall: { name: 'Wall', slot: 'wall', needs: { plank: 3 }, solid: [[-1, 1, 0, WALL]], make: {
    plank: [0, 1, 2].map(i => [...cladding(i * WALL / 3, (i + 1) * WALL / 3, -0.93, 0.93, i * 4), post(-1, i * WALL / 3, (i + 1) * WALL / 3), post(1, i * WALL / 3, (i + 1) * WALL / 3)]) } },
  door: { name: 'Door wall', slot: 'wall', needs: { plank: 3 }, solid: [[-1, -0.5, 0, WALL], [0.5, 1, 0, WALL], [-0.5, 0.5, 2.1, WALL]], make: {
    plank: [[...cladding(0, WALL, -0.93, -0.57), post(-1, 0, WALL), post(-0.53, 0, 2.1, 0.13)], [...cladding(0, WALL, 0.57, 0.93, 1), post(1, 0, WALL), post(0.53, 0, 2.1, 0.13)], [...cladding(2.2, WALL, -0.57, 0.57), [1.2, 0.12, 0.14, 0, 2.15, 0, POST]]] } },
  // The door in a door wall is a part of its own. Its hinges are on the side its turn says: half a turn further they are on the other one.
  leaf: { name: 'Door', slot: 'door', needs: { plank: 1 }, solid: [[-0.5, 0.5, 0, 2.1]], make: { plank: [leaf.map(([w, h, l, x, ...more]) => [w, h, l, x + LEAF.x, ...more])] } },
  window: { name: 'Window wall', slot: 'wall', needs: { plank: 3, stick: 1 }, solid: [[-1, 1, 0, WALL]], make: {
    plank: [[...cladding(0, 0.95, -0.93, 0.93), post(-1, 0, 0.95), post(1, 0, 0.95), [1.22, 0.08, 0.22, 0, 0.98, 0, POST]], [...cladding(0.95, 1.9, -0.93, -0.55, 1), ...cladding(0.95, 1.9, 0.55, 0.93, 2), post(-1, 0.95, 1.9), post(1, 0.95, 1.9), post(-0.53, 0.98, 1.9, 0.1), post(0.53, 0.98, 1.9, 0.1)], [...cladding(1.98, WALL, -0.93, 0.93, 2), post(-1, 1.9, WALL), post(1, 1.9, WALL), [1.88, 0.08, 0.14, 0, 1.94, 0, POST]]],
    stick: [[[0.045, 0.92, 0.045, 0, 1.45, 0, STICK], [1.02, 0.045, 0.045, 0, 1.47, 0, STICK]]] } },
  low: { name: 'Low wall', slot: 'wall', needs: { plank: 1, stick: 2 }, solid: [[-1, 1, 0, LOW]], make: {
    plank: [[...cladding(0.1, 0.7, -0.95, 0.95), [2.02, 0.07, 0.16, 0, LOW - 0.035, 0, POST]]],
    stick: [-1, 1].map(s => [post(s, 0, LOW - 0.05, 0.126), post(s * 0.33, 0, LOW - 0.05, 0.07)]) } },
  gate: { name: 'Gate', slot: 'wall', needs: { plank: 2 }, solid: [[-1, 1, GATE, WALL]], make: {      // open below, over the whole width, so that several beside each other are one wide opening
    plank: [[[2.02, 0.14, 0.17, 0, GATE + 0.07, 0, POST], ...[-0.94, 0.94].map(x => [0.1, 0.1, 0.13, x, GATE - 0.05, 0, POST])], cladding(GATE + 0.14, WALL, -1, 1)] } },
  // Only for the coop: a hole at the bottom that chickens fit through. The first box is what shuts it, see barns.js.
  hatch: { name: 'Wall with a hatch', slot: 'wall', needs: { plank: 3 }, solid: [[-HOLE, HOLE, 0, 0.8], [-1, -HOLE, 0, WALL], [HOLE, 1, 0, WALL], [-HOLE, HOLE, 0.8, WALL]], make: {
    plank: [[...cladding(0, 0.8, -0.93, -HOLE), post(-1, 0, WALL), post(-HOLE, 0, 0.8, 0.1)], [...cladding(0, 0.8, HOLE, 0.93, 1), post(1, 0, WALL), post(HOLE, 0, 0.8, 0.1)], [...cladding(0.85, WALL, -0.93, 0.93, 2), [HOLE * 2 + 0.16, 0.1, 0.14, 0, 0.83, 0, POST]]] } },
  // A gate as big as a wall, in one piece with its frame. It has a post on the side of its hinges only, so that two that open away from each other make one wide gateway.
  swing: { name: 'Gate', slot: 'wall', needs: { plank: 4, stick: 2 }, solid: [[-1, 1, 0, TOP], [-1, -0.93, 0, TOP], [-1, 1, TOP, WALL]], make: {
    plank: [[post(-1, 0, TOP, 0.15), [2.02, WALL - TOP, 0.16, 0, (WALL + TOP) / 2, 0, POST]], ...[0, 1, 2].map(k => wing.filter((_, i) => i < 8 ? Math.floor(i * 3 / 8) === k : false).map(([w, h, l, x, ...more]) => [w, h, l, x + WING.x, ...more]))],
    stick: [0, 1].map(k => wing.filter((_, i) => i >= 8 && (i > 10) === !!k).map(([w, h, l, x, ...more]) => [w, h, l, x + WING.x, ...more])) } },
  // For animals, on the ground. On foundations low walls take the place of fences, and the fence gate fits between either.
  fence: { name: 'Fence', slot: 'wall', needs: { plank: 1, stick: 1 }, solid: [[-1, 1, 0, YARD]], make: {
    plank: [RAILS.map((y, i) => [2, 0.11, 0.045, 0, y, 0, WOOD[i]])],
    stick: [[post(-1, 0, YARD + 0.01, 0.12), post(1, 0, YARD + 0.01, 0.12), post(0, 0, YARD - 0.05, 0.08)]] } },
  wicket: { name: 'Fence gate', slot: 'wall', needs: { plank: 2, stick: 1 }, solid: [[-1, 1, 0, YARD], [-1, -0.93, 0, YARD]], make: {
    plank: [shifted(hurdle.slice(0, 3), HURDLE.x), shifted(hurdle.slice(3), HURDLE.x)],
    stick: [[post(-1, 0, YARD + 0.05, 0.15)]] } },
  pillar: { name: 'Pillar', slot: 'pillar', needs: { log: 1 }, make: { log: [[[0.24, WALL, 0.24, 0, WALL / 2, 0, BARK], [0.36, 0.12, 0.36, 0, 0.06, 0, POST], [0.36, 0.12, 0.36, 0, WALL - 0.06 - 0.2, 0, POST]]] } },
  gable: { name: 'Gable', slot: 'wall', needs: { plank: 2 }, solid: [[0, 1, 0, RISE * 0.6]], make: {
    plank: [[0, 1, 2], [3, 4, 5]].map(rows => [...rows.map(i => { const h = RISE / 6, y = i * h - 0.05, at = y => -1 + (y + 0.05) / RISE * 2; return { points: [[at(y), y], [1, y], [1, y + h], [Math.min(0.99, at(y + h)), y + h]], thick: (i & 1 ? THICK - 0.03 : THICK) + OVER * 2, color: WOOD[i * 2 % 3] }; })]) } },
  floor: { name: 'Floor', slot: 'floor', needs: { log: 1, plank: 2 }, make: {
    log: [[-0.72, 0, 0.72].map(x => [0.13, 0.13, 1.86, x, -0.125, 0, BARK])], plank: [-1, 1].map(s => deck(s, OVER)) } },
  stairs: { name: 'Stairs', slot: 'stairs', needs: { log: 1, plank: 3 }, make: {
    log: [[-0.52, 0.52].map(x => [0.1, 0.2, Math.hypot(2, STOREY) - 0.1, x, STOREY / 2 - 0.16, 0.02, BARK, -Math.atan(STOREY / 2)])],
    plank: [0, 1, 2].map(k => [0, 1, 2, 3].map(j => { const i = k * 4 + j; return [1.14, 0.05, 0.24, 0, (i + 1) / 12 * STOREY - 0.025, (i + 0.5) / 6 - 1, WOOD[i * 2 % 3]]; })) } },
  ramp: { name: 'Ramp', slot: 'stairs', needs: {}, make: {} },      // there is only one of stone
  roof: { name: 'Roof', slot: 'roof', needs: { plank: 3, stick: 2 }, make: {
    plank: [0, 1, 2].map(k => [0, 1, 2].map(j => { const i = k * 3 + j, t = -0.15 + (i + 0.5) / 9 * 1.165; return onSlope(2.03, 0.05, along * 1.165 / 9 + 0.05, 0, t, 0.075 + (i & 1) * 0.022, WOOD[i * 2 % 3]); })),
    stick: [-1, 1].map(s => [onSlope(0.07, 0.08, along * 1.1, s * 0.66, 0.46, 0.012, STICK)]) } },
};
// ---------- the same parts in stone ----------
// They fit the same places as the wooden ones, so that both can be mixed in a house. Blocks lie in front of darker mortar.
const ROCK = ['#a9a498', '#99948a', '#b5b0a4', '#a19c8f'], MORTAR = '#77726a', SILL = '#8d887d', SLATE = ['#6d747e', '#5f6670', '#7a818b'], JOINT = 0.014, ROW = 0.325;
const rock = (i, j) => ROCK[(i * 7 + j * 5 + (i * j) % 3) % 4];
/** Blocks in rows between two heights and two sides, half a block further on in every other row. first: the number of the lowest row. */
const masonry = (y0, y1, x0, x1, first = 0) => {
  const n = Math.max(1, Math.round((y1 - y0) / ROW)), h = (y1 - y0) / n, out = [[x1 - x0, y1 - y0, 0.09, (x0 + x1) / 2, (y0 + y1) / 2, 0, MORTAR]];
  for (let i = 0; i < n; i++) {
    const row = i + first, cuts = [x0]; for (let c = Math.floor(x0 / 0.56) * 0.56 + (row & 1) * 0.28; c < x1 - 0.12; c += 0.56) if (c > x0 + 0.12) cuts.push(c); cuts.push(x1);
    for (let j = 0; j < cuts.length - 1; j++) out.push([cuts[j + 1] - cuts[j] - JOINT, h - JOINT, (row + j) % 3 ? 0.14 : 0.125, (cuts[j] + cuts[j + 1]) / 2, y0 + (i + 0.5) * h, 0, rock(row, j)]);
  }
  return out;
};
/** Corner stones on top of each other, by turns a bit wider. */
const corner = (x, y0, y1) => { const n = Math.max(1, Math.round((y1 - y0) / ROW)), h = (y1 - y0) / n; return Array.from({ length: n }, (_, i) => { const row = Math.round(y0 / ROW) + i, w = row & 1 ? 0.2 : 0.24; return [w, h - 0.008, w, x, y0 + (i + 0.5) * h, 0, ROCK[row * 3 % 4]]; }); };
/** Flat stones that fill a tile from x0 to x1 and z0 to z1, seen from above: [x0, x1, z0, z1] for each. */
const paving = (list, y, first) => list.map(([a, b, c, d], i) => [b - a - JOINT, 0.045, d - c - JOINT, (a + b) / 2, y - 0.0225, (c + d) / 2, rock(first, i)]);
const cut = (y0, y1, first) => [...masonry(y0, y1, -0.93, 0.93, first), ...corner(-1, y0, y1), ...corner(1, y0, y1)];
const STONE = {
  base: { name: 'Stone foundation', needs: { stone: 4 }, make: {
    stone: [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v], k) => {
      const at = (x0, x1, z0, z1) => [Math.min(u * x0, u * x1), Math.max(u * x0, u * x1), Math.min(v * z0, v * z1), Math.max(v * z0, v * z1)];
      return [[0.96, 0.3, 0.96, u * 0.48, 0.12, v * 0.48, MORTAR], ...paving([at(0, 0.58, 0, 0.98), at(0.58, 0.98, 0, 0.42), at(0.58, 0.98, 0.42, 0.98)], BASE, k),
        ...[0, 1].flatMap(i => [[0.49 - JOINT, 0.27, 0.12, u * (0.245 + i * 0.49), 0.115, v * 0.92, rock(k, i + 1)], [0.12, 0.27, 0.49 - JOINT, u * 0.92, 0.115, v * (0.245 + i * 0.49), rock(k + 1, i)]])];
    }) } },
  wall: { name: 'Stone wall', needs: { stone: 4 }, make: { stone: [0, 1, 2, 3].map(i => cut(i * WALL / 4, (i + 1) * WALL / 4, i * 2)) } },
  door: { name: 'Stone door wall', needs: { stone: 3, plank: 1 }, make: {
    stone: [[...masonry(0, WALL, -0.93, -0.59), ...corner(-1, 0, WALL)], [...masonry(0, WALL, 0.59, 0.93, 1), ...corner(1, 0, WALL)], masonry(2.2, WALL, -0.59, 0.59)],
    plank: [[post(-0.53, 0, 2.1, 0.13), post(0.53, 0, 2.1, 0.13), [1.2, 0.12, 0.16, 0, 2.15, 0, POST]]] } },
  window: { name: 'Stone window wall', needs: { stone: 3, stick: 1 }, make: {
    stone: [[...cut(0, 0.95, 0), [1.24, 0.08, 0.24, 0, 0.99, 0, SILL]], [...masonry(0.95, 1.9, -0.93, -0.5, 3), ...masonry(0.95, 1.9, 0.5, 0.93, 4), ...corner(-1, 0.95, 1.9), ...corner(1, 0.95, 1.9)], [...masonry(1.98, WALL, -0.93, 0.93, 6), ...corner(-1, 1.9, WALL), ...corner(1, 1.9, WALL), [1.88, 0.09, 0.17, 0, 1.94, 0, SILL]]],
    stick: PARTS.window.make.stick } },
  low: { name: 'Low stone wall', needs: { stone: 2 }, make: { stone: [cut(0, (LOW - 0.09) / 2, 0), [...cut((LOW - 0.09) / 2, LOW - 0.09, 1), [2.04, 0.09, 0.25, 0, LOW - 0.045, 0, SILL]]] } },
  gate: { name: 'Stone gate', needs: { stone: 2 }, make: { stone: [[[2.02, 0.16, 0.19, 0, GATE + 0.08, 0, SILL]], masonry(GATE + 0.16, WALL, -1, 1)] } },
  pillar: { name: 'Stone pillar', needs: { stone: 2 }, make: { stone: [0, 1].map(k => corner(0, k * WALL / 2, (k + 1) * WALL / 2).map(([w, h, l, ...more]) => [w * 1.35, h, l * 1.35, ...more])) } },
  gable: { name: 'Stone gable', needs: { stone: 2 }, make: {
    stone: [0, 1].map(k => [0, 1].flatMap(j => {
      const i = k * 2 + j, h = RISE / 4, y = i * h - 0.05, at = y => Math.min(0.99, -1 + (y + 0.05) / RISE * 2), low = at(y), high = at(y + h), g = JOINT / 2, cuts = []; for (let c = 1 - 0.56 + (i & 1) * 0.28; c > high + 0.14; c -= 0.56) cuts.unshift(c);
      const ends = [...cuts, 1], block = (a, b, n) => ({ points: a === null ? [[low, y + g], [b - g, y + g], [b - g, y + h - g], [Math.min(high, b - g - 0.01), y + h - g]] : [[a + g, y + g], [b - g, y + g], [b - g, y + h - g], [a + g, y + h - g]], thick: ((i + n) % 3 ? 0.14 : 0.125) + OVER * 2, color: rock(i, n) });
      return [{ points: [[low, y], [1, y], [1, y + h], [high, y + h]], thick: 0.09, color: MORTAR }, ...ends.map((b, n) => block(n ? ends[n - 1] : null, b, n))];
    })) } },
  floor: { name: 'Stone floor', needs: { log: 1, stone: 3 }, make: { log: PARTS.floor.make.log,
    stone: [0, 1, 2].map(k => { const z = -1 + k * 2 / 3, w = 2 / 3, c = [-0.1, 0.3, -0.35][k]; return [[1.99, 0.03, w, 0, -0.05, z + w / 2, MORTAR], ...paving([[-1, c - 0.42, z, z + w], [c - 0.42, c + 0.3, z, z + w], [c + 0.3, 1, z, z + w]], OVER, k)]; }) } },
  stairs: { name: 'Stone stairs', needs: { stone: 4 }, make: {      // solid: every row of blocks reaches from its step to the back
    stone: [0, 1, 2, 3].map(k => [0, 1, 2].flatMap(j => {
      const i = k * 3 + j, h = STOREY / 12, z = i / 6 - 1, n = Math.max(1, Math.round((1 - z) / 0.55)), w = (1 - z) / n;
      return [[1.1, h - 0.03, 1 - z - 0.03, 0, (i + 0.5) * h, (z + 1) / 2, MORTAR], ...Array.from({ length: n }, (_, m) => [1.14, h - 0.01, w - JOINT, 0, (i + 0.5) * h + 0.005, z + (m + 0.5) * w, rock(i, m)])];
    })) } },
  // As wide as its tile and a third of a storey high, so that three behind each other reach the next one. Rows of blocks below, seen from the side, and slabs on top.
  ramp: { name: 'Stone ramp', needs: { stone: 3 }, make: { stone: (() => {
    const out = [[], [], []], lean = Math.atan(LOW / 2), h = LOW / 3, up = z => (z + 1) / 2 * LOW - 0.03, at = y => (y + 0.03) / LOW * 2 - 1, to = z => out[Math.min(2, Math.max(0, Math.floor((z + 1) * 1.5)))];
    const block = (a, b, y, wide, color) => { const p = [[a, y]]; p.push([b, y], [b, Math.min(y + h - 0.01, up(b))]); if (up(b) > y + h - 0.01) p.push([Math.max(a, at(y + h - 0.01)), y + h - 0.01]); if (up(a) > y) p.push([a, Math.min(y + h - 0.01, up(a))]); return { points: p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 1e-4), thick: wide, color, side: true }; };
    for (let i = 0; i < 3; i++) { const y = i * h, low = Math.max(-0.99, at(y) + 0.02), cuts = []; for (let c = 0.99 - 0.56 + (i & 1) * 0.28; c > low + 0.2; c -= 0.56) cuts.unshift(c); [...cuts, 0.99].forEach((b, n, all) => { const a = n ? all[n - 1] : low; to((a + b) / 2).push(block(a + (n ? JOINT : 0), b, y, 1.96, rock(i, n)), ...(n ? [block(a - 0.001, a + JOINT + 0.001, y, 1.94, MORTAR)] : [])); }); }
    for (let i = 0; i < 6; i++) { const z = -1 + (i + 0.5) / 3, long = 1 / 3 / Math.cos(lean), cuts = i & 1 ? [-0.99, -0.62, 0.02, 0.6, 0.99] : [-0.99, -0.3, 0.34, 0.99]; out[i >> 1].push([1.97, 0.03, long, 0, (z + 1) / 2 * LOW - 0.03 * Math.cos(lean), z + 0.03 * Math.sin(lean), MORTAR, -lean], ...cuts.slice(1).map((b, n) => [b - cuts[n] - JOINT, 0.045, long - JOINT, (b + cuts[n]) / 2, (z + 1) / 2 * LOW - 0.0225 * Math.cos(lean) + OVER, z + 0.0225 * Math.sin(lean), rock(i, n), -lean])); }
    return out;
  })() } },
  roof: { name: 'Stone roof', needs: { stone: 3, stick: 2 }, make: {
    stone: [0, 1, 2].map(k => [0, 1].flatMap(j => {
      const i = k * 2 + j, t = -0.15 + (i + 0.5) / 6 * 1.165, cuts = i & 1 ? [-1.015, -0.75, -0.25, 0.25, 0.75, 1.015] : [-1.015, -0.5, 0, 0.5, 1.015];
      return cuts.slice(1).map((b, n) => onSlope(b - cuts[n] - 0.006, 0.045, along * 1.165 / 6 + 0.05, (b + cuts[n]) / 2, t, 0.072 + (i & 1) * 0.022 + ((n + i) % 3) * 0.004, SLATE[(i * 2 + n) % 3]));
    })),
    stick: PARTS.roof.make.stick } },
};
for (const [form, part] of Object.entries(STONE)) PARTS['stone ' + form] = { ...PARTS[form], ...part };
// ---------- and in glass, only for the greenhouse ----------
// A thin frame, with panes in it that are drawn by themselves (panes). The walls reach down to the ground, since there is soil inside instead of foundations.
const RIM = '#dfe5e2', SOLE = '#9aa3a3', AIR = '#d3efe8', bar = (x, y0, y1, w = 0.06) => [w, y1 - y0, w, x, (y0 + y1) / 2, 0, RIM], beam = (y, w = 0.06, l = 2) => [l, w, w, 0, y, 0, RIM];
const GLASS = {
  wall: { name: 'Glass wall', needs: { steel: 1, glass: 2 }, make: { steel: [[bar(-0.97, -BASE, WALL), bar(0.97, -BASE, WALL), [2, 0.42, 0.12, 0, -0.09, 0, SOLE], beam(WALL - 0.03)]], glass: [-0.32, 0.32].map((x, i) => [bar(x, 0.12, WALL, 0.045), beam(i ? 1.75 : 0.92, 0.045)]) }, panes: [[1.9, WALL - 0.18, 0.02, 0, WALL / 2 + 0.05, 0, AIR]] },
  low: { name: 'Low glass wall', needs: { glass: 1 }, make: { glass: [[bar(-0.97, 0, LOW), bar(0.97, 0, LOW), bar(-0.32, 0, LOW, 0.045), bar(0.32, 0, LOW, 0.045), beam(LOW - 0.03), beam(0.03)]] }, panes: [[1.9, LOW - 0.08, 0.02, 0, LOW / 2, 0, AIR]] },
  gable: { name: 'Glass gable', needs: { glass: 1 }, make: { glass: [[bar(0.97, 0, RISE), bar(0.32, 0, RISE * 0.66, 0.045), bar(-0.32, 0, RISE * 0.34, 0.045), { points: [[-1, 0], [-0.9, 0], [1, RISE - 0.08], [1, RISE]], thick: 0.06, color: RIM }]] }, panes: [{ points: [[-0.95, 0], [0.97, 0], [0.97, RISE - 0.02]], thick: 0.02, color: AIR }] },
  roof: { name: 'Glass roof', needs: { glass: 1 }, make: { glass: [[...[-0.97, -0.32, 0.32, 0.97].map((x, i) => onSlope(i % 3 ? 0.045 : 0.07, 0.07, along + 0.02, x, 0.5, 0.05, RIM)), ...[0.02, 0.5, 0.98].map(t => onSlope(2, 0.05, 0.06, 0, t, 0.05, RIM))]] }, panes: [onSlope(1.96, 0.02, along, 0, 0.5, 0.065, AIR)] },
  floor: { name: 'Glass ridge', needs: { steel: 1, glass: 1 }, make: { steel: [[...[-0.98, 0.98].map(x => [0.08, 0.1, 2, x, 0, 0, RIM])]], glass: [[[2, 0.06, 0.06, 0, 0, 0, RIM], ...[-0.32, 0.32].map(x => [0.045, 0.05, 2, x, 0, 0, RIM])]] }, panes: [[1.94, 0.02, 2, 0, 0.02, 0, AIR]] },
};
for (const [form, part] of Object.entries(GLASS)) PARTS['glass ' + form] = { ...PARTS[form], ...part };
const formOf = key => key.split(' ').at(-1), partOf = p => (p.tar ? 'asphalt ' : p.mat ? p.mat + ' ' : '') + p.type;      // a part keeps its form in type, and in mat what it is made of when it isn't wood
// These can't be built any more. The ones that stand in a saved game work until they are taken down.
export const FENCES = ['fence', 'wicket'];      // these have a list of their own
const RETIRED = ['gate', 'pillar'], menu = keys => keys.filter(k => !k.startsWith('glass ') && k !== 'swing' && k !== 'hatch' && k !== 'ramp' && k !== 'stone stairs' && !FENCES.includes(k) && !RETIRED.includes(formOf(k)));      // the gate has a row of its own, since it fits wood and stone
export const KINDS = menu(Object.keys(PARTS).filter(k => k === formOf(k))), STONES = menu(Object.keys(PARTS).filter(k => k !== formOf(k))).flatMap(k => k === 'stone door' ? [k, 'leaf'] : [k]);      // the same door fits both
// A stone foundation that bitumen was poured on. It counts as a stone one everywhere (mat), and has tar as well.
const TARMAC = ['#3c3e44', '#393b40', '#404248', '#3b3d43'];
PARTS['asphalt base'] = { ...PARTS['stone base'], name: 'Asphalt foundation', make: { stone: PARTS['stone base'].make.stone.map((list, k) => {
  const [u, v] = [[1, 1], [1, -1], [-1, -1], [-1, 1]][k]; return [...list.filter(([, high, , , y]) => y + high / 2 < BASE - 0.01), [1, 0.06, 1, u * 0.5, BASE - 0.03, v * 0.5, TARMAC[k]]];
}) } };
// The same for a stone floor. Its top stays where it was.
PARTS['asphalt floor'] = { ...PARTS['stone floor'], name: 'Asphalt floor', make: { ...PARTS['stone floor'].make, stone: PARTS['stone floor'].make.stone.map(([bed, [, high, , , y]], k) => [bed, [2, high, bed[2], 0, y, bed[5], TARMAC[k]]]) } };
const NOUN = { log: 'log', plank: 'plank', stick: 'stick', stone: 'stone', wool: 'wool', iron: 'iron bar', steel: 'steel bar', glass: 'glass' }, count = (n, k) => `${n} ${NOUN[k]}${n === 1 || k === 'wool' || k === 'glass' ? '' : 's'}`;
/** What a part is called and needs, by its kind in the menu, or for a part that stands somewhere by the part itself. */
export const nameOfPart = type => PARTS[typeof type === 'string' ? type : partOf(type)].name;
/** times: for so many of them. */
export const needsOfPart = (type, times = 1) => Object.entries(PARTS[type].needs).map(([k, n]) => count(n * times, k)).join(', ');

function shape(pieces) {
  const parts = [], tint = [], colors = [];
  for (const p of pieces.flat()) {
    let g, color;
    if (p.points) { g = new THREE.ExtrudeGeometry(new THREE.Shape(p.points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: p.thick, bevelEnabled: false }); g.translate(0, 0, -p.thick / 2); if (p.side) g.rotateY(-Math.PI / 2); if (g.index) g = g.toNonIndexed(); color = p.color; }
    else { const [w, h, l, x, y, z, c, tilt = 0] = p; g = new THREE.BoxGeometry(w, h, l).toNonIndexed(); g.rotateX(tilt); g.translate(x, y, z); color = c; }
    const c = new THREE.Color(color); parts.push(g); colors.push(color); for (let i = 0; i < g.attributes.position.count; i++) tint.push(c.r, c.g, c.b);
  }
  const g = join(parts, colors); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); return g;
}
const shapes = new Map();
/** What is there of a part, or what is still missing, as one shape. */
function look(type, have, real) {
  const { needs, make } = PARTS[type], key = [type, real, ...Object.keys(needs).map(k => have[k] ?? 0)].join();
  if (!shapes.has(key)) { const list = Object.keys(needs).flatMap(k => real ? make[k].slice(0, have[k] ?? 0) : make[k].slice(have[k] ?? 0)); shapes.set(key, list.length ? shape(list) : null); }
  return shapes.get(key);
}
// tall: the lower one of two gates that open as one. It has no beam over it, and its wing reaches up to the one above.
WINGS.tall = [...wing, ...boards(8, i => [WING.wide / 8 + 0.002, WALL - WING.high + 0.03, i & 1 ? 0.045 : 0.055, WING.wide * (i + 0.5) / 8, (WALL + WING.high) / 2 + 0.03, 0, WOOD[(i * 2 + 1) % 3]])];
const hungShapes = {}, hung = type => hungShapes[type] ??= shape([WINGS[type]]), frames = {}, frame = type => frames[type] ??= shape([type === 'tall' ? [post(-1, 0, WALL, 0.15)] : type === 'swing' ? PARTS.swing.make.plank[0] : PARTS.wicket.make.stick[0]]);      // frame: what stands still of a gate
/** The glass that can go in a finished window wall, one piece for each: two panes on both sides of the upright. */
const PANE = shape([[[0.98, 0.92, 0.02, 0, 1.44, 0, '#cfeee6'], [0.1, 0.5, 0.024, -0.3, 1.46, 0, '#ffffff'], [0.05, 0.36, 0.024, -0.19, 1.5, 0, '#ffffff']]]), CLEAR = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.34, depthWrite: false });
const clears = {}, clear = type => type === 'pane' ? PANE : clears[type] ??= shape([PARTS[type].panes]);
const NONE = {}, whole = type => look(type, PARTS[type].needs, true), empty = type => look(type, NONE, false);
/** A finished foundation without what is never seen of it: its underside, and the sides that lie against another of its stones. There are hundreds of them in a city. */
const bared = {}; function bare(type) {
  if (bared[type]) return bared[type]; const boxes = Object.values(PARTS[type].make).flat(2), g = whole(type), p = g.attributes.position, c = g.attributes.color, position = [], color = [];
  if (boxes.some(b => !Array.isArray(b) || b[7])) return bared[type] = g; const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2); n.subVectors(b, a).cross(q.subVectors(d, a)).normalize(); const mid = q.copy(a).add(b).add(d).divideScalar(3).clone();
    const within = v => { const x = v.x + (mid.x - v.x) * 0.03 + n.x * 0.002, y = v.y + (mid.y - v.y) * 0.03 + n.y * 0.002, z = v.z + (mid.z - v.z) * 0.03 + n.z * 0.002; return new Set(boxes.flatMap(([w, h, l, bx, by, bz], k) => Math.abs(x - bx) < w / 2 && Math.abs(y - by) < h / 2 && Math.abs(z - bz) < l / 2 ? [k] : [])); };
    if (n.y < -0.9) continue; const [A, B, D] = [a, b, d].map(within); if ([...A].some(k => B.has(k) && D.has(k))) continue;
    for (let k = i; k < i + 3; k++) { position.push(p.getX(k), p.getY(k), p.getZ(k)); color.push(c.getX(k), c.getY(k), c.getZ(k)); }
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); out.computeVertexNormals(); return bared[type] = out;
}
/** A plain block that throws the shadow of a stone foundation. It isn't seen itself. */
const BLOCK = (() => { const g = new THREE.BoxGeometry(1.95, BASE + 0.01, 1.95); g.translate(0, BASE / 2 - 0.015, 0); return g; })(), UNSEEN = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), sheer = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.16, depthWrite: false });

// ---------- where parts go ----------
// Low walls, and the floors and ramps they carry, also go a third and two thirds of a storey up: a level of 1/3 or 5/3. HIGH: how many thirds a part in a wall's place reaches up.
const floorOf = level => BASE + level * STOREY, QUARTER = Math.PI / 2, THIRDS = ['low', 'floor', 'ramp'], third = level => Math.round(level * 3), between = level => third(level) % 3 !== 0, HIGH = { low: 1, fence: 1, wicket: 1, gable: 2 };
const keyOf = (slot, x, z, level) => slot + x + ',' + z + ',' + third(level);
const odd = v => Math.abs(v % 2) === 1, tile = v => Math.floor(v / 2) * 2 + 1;
/** The tiles on both sides of an edge, and the edges around a tile. */
const sides = (x, z) => odd(x) ? [[x, z - 1], [x, z + 1]] : [[x - 1, z], [x + 1, z]], around = (x, z) => [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]], corners = (x, z) => [-1, 1].flatMap(a => [-1, 1].map(b => [x + a, z + b]));      // corners: of a tile, and the other way round the tiles that meet at one
/** Which way a part climbs, as a step on the ground: q counts quarter turns. */
const ahead = q => [[0, 1], [1, 0], [0, -1], [-1, 0]][(q % 4 + 4) % 4];

/** Whether it is a power pole where walls end, which is no trouble for them. */
const cornered = o => o.pole && !odd(o.x) && !odd(o.z);
export class Houses {
  constructor(scene, saved) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.pools = new Map(); this.seeThrough = new Set(); this.list = []; this.at = new Map();
    this.reset(saved);
  }
  reset(saved) {
    for (const p of this.list) this.undress(p); this.list = []; this.at.clear(); this.seeThrough.clear();
    for (const s of saved ?? []) if (PARTS[partOf(s)]) {
      const p = this.join(s); if (s.type === 'door' && !s.bare) this.join({ type: 'leaf', x: s.x, z: s.z, level: s.level, q: s.q, open: s.open, set: s.set, plank: this.done(p) ? 1 : 0 });      // in older games a door wall came with its door
    }
    this.settle();
  }
  join({ type, mat, x, z, level, q = 0, log = 0, plank = 0, stick = 0, stone = 0, steel = 0, open = 0, set, tar, glass }) { const p = { type, ...(mat && { mat }), ...(tar && { tar }), ...(mat === 'glass' ? { glass: glass ?? 0, steel } : glass && { glass }), ...(set && { set }), x, z, level, q, log, plank, stick, stone, ...(type in HUNG && { open, swing: open }) };      // open: 0, or the side a door is open to, 1 or -1. swing: how far it is on its way
    this.list.push(p); this.at.set(keyOf(PARTS[type].slot, x, z, level), p); return p; }
  save() { return this.list.map(({ type, mat, tar, glass, steel, set, x, z, level, q, log, plank, stick, stone, open, by }) => ({ type, ...(steel && { steel }), ...(mat && { mat, stone }), ...(tar && { tar }), ...(glass && { glass }), ...(set && { set }), ...(type === 'door' && { bare: true }), x, z, level, q, log, plank, stick, ...(open && !by && { open }) })); }
  has(slot, x, z, level, without) { const p = this.at.get(keyOf(slot, x, z, level)); return p && p !== without ? p : null; }
  /** What kind of floor carries something at a place, as in TOWERS in items.js: 'ground', 'wood', 'stone' or 'asphalt', the weakest one under it. from: how high who puts it there stands. */
  floorAt({ x, z, turn = 0 }, from) {
    const kinds = ['ground', 'wood', 'stone', 'asphalt'], one = (x, z) => { const y = groundAt(x, z, from); if (y < 0.1) return 0; const p = this.slab(tile(x), tile(z), Math.max(0, third((y - BASE) / STOREY) / 3)); return !p || p.mat ? p?.tar ? 3 : 2 : 1; };      // no part there: the raised floor of an old factory
    return kinds[Math.min(...[-0.8, 0.8].map(d => one(x + Math.sin(turn) * d, z + Math.cos(turn) * d)))];
  }
  /** How high the underside of the next finished floor or roof above a height is, or 99 under the open sky. */
  ceiling(x, z, y) { if (!this.high) return 99; for (let level = 1 / 3; level < LEVELS + 1.1; level = (third(level) + 1) / 3) if (floorOf(level) > y + 0.5) for (const slot of ['floor', 'roof']) { const p = this.has(slot, tile(x), tile(z), level); if (p && this.done(p)) return floorOf(level) - 0.2; } return 99; }
  /** The floors and roofs around a place that keep the rain off, as { x0, x1, z0, z1, y }. */
  covers(x, z, far) { return this.list.filter(p => Math.abs(p.x - x) < far && Math.abs(p.z - z) < far && (PARTS[p.type].slot === 'floor' || PARTS[p.type].slot === 'roof') && this.done(p)).map(p => ({ x0: p.x - 1, x1: p.x + 1, z0: p.z - 1, z1: p.z + 1, y: floorOf(p.level) - 0.1 })); }
  /** The foundation or the floor that one sees from above at a place. from: how high who looks stands. */
  slabAt(x, z, from) { const y = groundAt(x, z, from); if (y < 0.1) return null; const level = Math.max(0, third((y - BASE) / STOREY) / 3); return level || !this.raised(tile(x), tile(z)) ? this.slab(tile(x), tile(z), level) : null; }
  /** Pours bitumen on a finished stone foundation or stone floor. */
  tar(p) { p.tar = true; this.settle(); }
  /** Shows which foundation or floor would be covered, or none. */
  mark(p) { this.lid ??= (() => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 0.04, 2), GHOST); this.scene.add(m); return m; })(); this.lid.visible = !!p; if (p) this.lid.position.set(p.x, floorOf(p.level) + 0.03, p.z); }
  /** What one can stand on in a tile at a level. */
  slab(x, z, level, without) { return level ? this.has('floor', x, z, level, without) : this.has('base', x, z, 0, without); }
  bearing(x, z, level, without) { const p = this.has('wall', x, z, level, without); return p && p.type !== 'low' && p.type !== 'gable' && !FENCES.includes(p.type) ? p : null; }
  /** Whether a wall ends at a height and can carry something there: a whole one, or a low one. */
  under(x, z, level, without) { if (level <= 0) return null; const p = this.has('wall', x, z, level - 1 / 3, without); return p?.type === 'low' ? p : this.bearing(x, z, level - 1, without); }
  /** Whether stairs, a ramp or a raised floor are on a tile, where a building wouldn't fit. */
  raised(x, z) { return !!(this.has('stairs', x, z, 0) || this.has('floor', x, z, 1 / 3) || this.has('floor', x, z, 2 / 3)); }
  /** How high the foot of a part is. A fence stands on the ground, a fence gate also on a foundation, and it comes up when one is laid under it. */
  foot({ type, x, z, level }) { return type === 'fence' || type === 'wicket' && !level && !sides(x, z).some(([a, b]) => this.slab(a, b, 0)) ? 0 : floorOf(level); }
  /** How much of its height a part has: a fence gate on a foundation is lower than on the ground. */
  tall(p) { return p.type === 'wicket' && this.foot(p) > 0 ? LOW / YARD : this.shallow(p) ? LOW / RISE : 1; }
  /** Whether a roof or a gable climbs less than usual, because it ends at a flat roof that lies on a low wall. */
  shallow({ type, x, z, level, q }) {
    if (type === 'roof') { const [dx, dz] = ahead(q); return between(level) || !!this.has('floor', x + dx * 2, z + dz * 2, level + 1 / 3) || !!this.has('roof', x + dx * 2, z + dz * 2, level + 1 / 3); }      // or because the roof goes on above it, as on a barn
    if (type === 'gable') { if (between(level)) return true; const [dx, dz] = [[1, 0], [0, -1], [-1, 0], [0, 1]][q]; return this.has('wall', x + dx * 2, z + dz * 2, level)?.type === 'low'; } return false;
  }
  /** Whether something holds a part up there. without: a part to leave out. */
  held(type, x, z, level, without) {
    const { slot } = PARTS[type], onWall = (x, z) => around(x, z).some(([a, b]) => this.under(a, b, level, without)) || corners(x, z).some(([a, b]) => this.has('pillar', a, b, level - 1, without));
    if (slot === 'base') return level === 0;
    if (FENCES.includes(type) && !level) return type === 'wicket' || !sides(x, z).some(([a, b]) => this.slab(a, b, 0)) || !!this.has('wall', x, z, 0); if (type === 'fence') return false;      // one that stands already may stay when a foundation is laid beside it
    if (slot === 'wall') return !level && !!this.planted?.(x, z) || !!this.under(x, z, level, without) || sides(x, z).some(([a, b]) => this.slab(a, b, level, without));
    if (slot === 'door') return this.has('wall', x, z, level, without)?.type === 'door';
    if (slot === 'pillar') return level > 0 && !!this.has('pillar', x, z, level - 1, without) || corners(x, z).some(([a, b]) => this.slab(a, b, level, without));
    if (slot === 'stairs') return !!this.slab(x, z, level, without);
    return level > 0 && (onWall(x, z) || [[x - 2, z], [x + 2, z], [x, z - 2], [x, z + 2]].some(([a, b]) => (this.has('floor', a, b, level, without) || slot === 'roof' && this.has('roof', a, b, level, without)) && onWall(a, b)) || slot === 'roof' && (between(level) || !!this.has('floor', x, z, level, without)) || slot === 'floor' && level > 1 && [0, 1, 2, 3].some(q => { const [dx, dz] = ahead(q), r = this.has('roof', x - dx * 2, z - dz * 2, level - 1 / 3, without); return r?.q === q && around(r.x, r.z).some(([a, b]) => this.under(a, b, r.level, without)); }) || slot === 'floor' && !!this.spans?.(x, z, level));      // spans: whether the roof of a warehouse or a garage goes over there, which needs nothing below it
  }
  /** Whether another wall or fence on the ground floor ends where one at an edge would. */
  touches(x, z) { return (odd(x) ? [[x - 1, z], [x + 1, z]] : [[x, z - 1], [x, z + 1]]).some(([a, b]) => around(a, b).some(([u, v]) => (u !== x || v !== z) && this.has('wall', u, v, 0))); }
  /** The box around a part: { x0, x1, y0, y1, z0, z1 }. */
  box(p) {
    const y = this.foot(p), { slot } = PARTS[p.type];
    if (slot === 'wall') { const high = p.type === 'low' ? LOW : FENCES.includes(p.type) ? YARD * this.tall(p) : p.type === 'gable' ? RISE * this.tall(p) : WALL, wx = odd(p.x) ? 1 : 0.08, wz = odd(p.x) ? 0.08 : 1; return { x0: p.x - wx, x1: p.x + wx, y0: y, y1: y + high, z0: p.z - wz, z1: p.z + wz }; }
    if (slot === 'door') { const wx = odd(p.x) ? 0.46 : 0.06, wz = odd(p.x) ? 0.06 : 0.46; return { x0: p.x - wx, x1: p.x + wx, y0: y, y1: y + 2.1, z0: p.z - wz, z1: p.z + wz }; }
    if (slot === 'pillar') return { x0: p.x - 0.14, x1: p.x + 0.14, y0: y, y1: y + WALL, z0: p.z - 0.14, z1: p.z + 0.14 };
    const [low, high] = { base: [-BASE, 0], floor: [-0.2, 0], stairs: [0, p.type === 'ramp' ? LOW : STOREY], roof: [-0.1, RISE * (slot === 'roof' ? this.tall(p) : 1) + 0.1] }[slot]; return { x0: p.x - 1, x1: p.x + 1, y0: y + low, y1: y + high, z0: p.z - 1, z1: p.z + 1 };
  }
  /** Why a part can't be there, or null. things: what lies or grows around, { x, z }. */
  check(type, x, z, level, things) {
    const { slot } = PARTS[type];
    if (this.has(slot, x, z, level)) return 'There is one already';
    if (between(level) && !THIRDS.includes(type)) return 'It only goes on a whole storey';
    if (slot === 'wall') for (const n of [-2, -1, 1, 2]) { const p = this.has('wall', x, z, level + n / 3); if (p && (n < 0 ? (HIGH[p.type] ?? 3) > -n : (HIGH[type] ?? 3) > n)) return 'There is a wall already'; }
    if (slot === 'base') {
      const inside = (o, r) => Math.abs(o.x - x) < 1 + r && Math.abs(o.z - z) < 1 + r;
      return obstaclesNear(x, z).some(o => !o.house && inside(o, o.pole ? -0.1 : o.r)) || things.some(o => inside(o, 0.12)) ? 'Something is in the way' : null;
    }
    if (!this.held(type, x, z, level)) return { wall: type === 'fence' ? 'On foundations a low wall does this' : type === 'gable' ? 'A gable stands on a wall' : 'A wall stands on a foundation, a floor or a wall', stairs: 'Stairs stand on a foundation or a floor', pillar: 'A pillar stands on a foundation, a floor or a pillar', floor: 'A floor rests on walls', roof: 'A roof rests on walls', door: 'A door goes in a door wall' }[slot];
    for (const n of [1, 2, 3]) { if (slot === 'stairs' && this.has('floor', x, z, level + n / 3)) return 'There is a floor above'; const p = slot === 'floor' && this.has('stairs', x, z, level - n / 3); if (p) return p.type === 'ramp' ? 'The ramp needs room above it' : 'The stairs come up here'; }
    if (level > 0 && level < 0.9 || slot === 'stairs' && level) {      // raised a bit: what stands on the ground can be in the way, and what lies there
      const b = this.box({ type, x, z, level }), hit = o => Math.hypot(Math.max(0, b.x0 - o.x, o.x - b.x1), Math.max(0, b.z0 - o.z, o.z - b.z1));
      if (obstaclesNear(x, z).some(o => !o.house && !cornered(o) && (o.top ?? 9) > b.y0 + 0.05 && (o.low ?? 0) < b.y1 - 0.05 && hit(o) < o.r - 0.04) || slot !== 'wall' && things.some(o => hit(o) < 0.05 && (o.y ?? 0) + 0.5 > b.y0 + 0.05 && (o.y ?? 0) < b.y1 - 0.05)) return 'Something is in the way';
    }
    if (level && aloft.length) { const b = this.box({ type, x, z, level }); if (aloft.some(o => o.low < b.y1 - 0.05 && o.top > b.y0 + 0.05 && Math.hypot(Math.max(0, b.x0 - o.x, o.x - b.x1), Math.max(0, b.z0 - o.z, o.z - b.z1)) < o.r - 0.04)) return 'Something is in the way'; }
    if (level === 0) { const b = this.box({ type, x, z, level }), hit = o => Math.hypot(Math.max(0, b.x0 - o.x, o.x - b.x1), Math.max(0, b.z0 - o.z, o.z - b.z1)); if (obstaclesNear(x, z).some(o => !o.house && !cornered(o) && hit(o) < o.r - 0.04) || slot === 'stairs' && things.some(o => hit(o) < 0.05) || FENCES.includes(type) && things.some(o => !o.kind && hit(o) < 0.3)) return 'Something is in the way'; }
    return null;
  }
  /** Finds the place for a part that the player looks at: { x, y, z, turn, q, level, cells, problem }. spot: where they look on the ground. */
  find(key, camera, pos, yaw, quarters, spot, things) {
    const type = formOf(key), { slot } = PARTS[type], eye = camera.position, edge = slot === 'wall' || slot === 'door', d = camera.getWorldDirection(new THREE.Vector3()), front = Math.round((yaw + Math.PI) / QUARTER), facing = front + quarters;
    const give = (x, z, level, problem) => {
      let q = ((facing % 4) + 4) % 4;
      if (slot === 'wall' && !(type in HUNG)) q = this.wallTurn(type, x, z, level, q);
      if (slot === 'roof') q = (((this.roofTurn(x, z, level, front) + quarters) % 4) + 4) % 4;
      // A door or a gate: the hinges are on the left of who looks at it, and the wheel changes that. On a touch screen they are on the side that is looked at.
      let side, out;
      if (type in HUNG) {
        const flat = odd(x), along = flat ? 'x' : 'z', across = flat ? 'z' : 'x', at = { x, z }, far = Math.sign(at[across] - pos[across]) || 1, right = flat ? -far : far;
        const hit = eye[along] + d[along] * (at[across] - eye[across]) / (d[across] || 1e-6) - at[along], left = this.touch ? hit * right < 0 : !(quarters & 1), end = left ? -right : right;      // end: the hinges, towards more or less x or z
        q = flat ? end < 0 ? 0 : 2 : end < 0 ? 3 : 1; side = left ? 'left' : 'right'; out = far * (q === 0 || q === 1 ? 1 : -1);
      }
      const wide = slot === 'pillar' ? [0.1, 0.1] : edge ? odd(x) ? [1, 0.1] : [0.1, 1] : [1, 1];
      return { x, z, level, q, y: slot === 'base' ? 0 : this.foot({ type, x, z, level }), turn: q * QUARTER, cells: { x, z, hw: wide[0], hl: wide[1] }, problem, side, out };      // out: which way the ghost of a door stands open
    };
    if (slot === 'base') { const x = tile(spot.x), z = tile(spot.z); return give(x, z, 0, this.check(type, x, z, 0, things)); }
    // Of all the places where it would hold, the one closest to the look. Fences go across it by choice, or along it after a turn of the wheel, and rather where they join others.
    let best = null, least = 1.7; const past = Math.max(0.2, eye.distanceTo(pos) - 1.2);      // not what is behind the player
    const high = { wall: type === 'gable' ? 0.5 : 0.3, floor: 0, stairs: type === 'ramp' ? 0.3 : 0.5, roof: 0.5, pillar: 0.3, door: 1 }[slot];
    for (let x = Math.floor(pos.x) - 5; x <= pos.x + 5; x++) for (let z = Math.floor(pos.z) - 5; z <= pos.z + 5; z++) {
      if (slot === 'pillar' ? odd(x) || odd(z) : edge ? odd(x) === odd(z) : !odd(x) || !odd(z)) continue; if (Math.hypot(x - pos.x, z - pos.z) > 5 || FENCES.includes(type) && (odd(x) ? Math.abs(pos.z - z) < 0.5 && Math.abs(pos.x - x) < 1.4 : Math.abs(pos.x - x) < 0.5 && Math.abs(pos.z - z) < 1.4)) continue;      // no fence right where the player stands
      const by = THIRDS.includes(type) ? 1 : 3; for (let n = slot === 'floor' || slot === 'roof' ? by : 0; n <= LEVELS * 3; n += by) {
        const level = n / 3;
        const y = this.foot({ type, x, z, level }); if (y - pos.y > 3.4 || pos.y - y > 2) continue;
        let px = x - eye.x, py = y + high - eye.y, pz = z - eye.z, t = px * d.x + py * d.y + pz * d.z, aside = 0; if (t < past) continue;
        if (type === 'low') {      // anywhere along it counts, since several can stand behind and on top of each other
          let off = Infinity; for (let k = -5; k <= 5; k++) { const s = k * 0.15; const qx = x + (odd(x) ? s : 0) - eye.x, qz = z + (odd(x) ? 0 : s) - eye.z, u = qx * d.x + py * d.y + qz * d.z, o = Math.hypot(qx - d.x * u, py - d.y * u, qz - d.z * u) + Math.abs(s) * 0.06; if (o < off - 1e-6) { off = o; aside = Math.abs(s) * 0.06; px = qx; pz = qz; t = u; } }
        }
        const cost = Math.hypot(px - d.x * t, py - d.y * t, pz - d.z * t) + aside + t * 0.06 + (FENCES.includes(type) && odd(x) !== !((type === 'fence' ? facing : front) & 1) ? 1.3 : 0) - (FENCES.includes(type) && this.touches(x, z) ? 0.9 : 0); if (cost < least && !this.check(type, x, z, level, things)) { least = cost; best = [x, z, level]; }
      }
    }
    if (best) return give(...best, null);
    if (slot === 'pillar') { const x = Math.round(spot.x / 2) * 2, z = Math.round(spot.z / 2) * 2; return give(x, z, 0, this.check(type, x, z, 0, things) ?? 'Look at where it should go'); }
    const x = edge ? Math.round(spot.x) : tile(spot.x), z = !edge ? tile(spot.z) : odd(x) ? Math.round(spot.z / 2) * 2 : tile(spot.z), level = slot === 'floor' || slot === 'roof' ? 1 : 0;
    return give(x, z, level, this.check(type, x, z, level, things) ?? 'Look at where it should go');
  }
  /** A roof climbs from an outer wall to the middle, and like the roofs beside it. The wheel turns it from there. */
  roofTurn(x, z, level, facing) {
    let best = 0, most = -1;
    for (let q = 0; q < 4; q++) {
      const [dx, dz] = ahead(q), roof = (a, b) => this.has('roof', x + a * 2, z + b * 2, level)?.q, over = (a, b) => !!this.under(x + a, z + b, level);
      const score = (over(-dx, -dz) ? 2 : 0) + (over(dx, dz) ? 0 : 1) + (roof(dz, dx) === q ? 3 : 0) + (roof(-dz, -dx) === q ? 3 : 0) + (roof(dx, dz) === (q + 2) % 4 ? 3 : 0) + (((facing - q) % 4 + 4) % 4 === 2 ? 0.5 : 0);
      if (score > most) { most = score; best = q; }
    }
    return best;
  }
  /** Walls run along their edge. A gable follows the roof beside it. */
  wallTurn(type, x, z, level, q) {
    const flat = odd(x), fits = flat ? [0, 2] : [1, 3];
    if (type !== 'gable') return fits[0];
    for (const [a, b] of sides(x, z)) { const r = this.has('roof', a, b, level); if (r) { const [dx, dz] = ahead(r.q); if (flat ? dx : dz) return dx > 0 ? 0 : dx < 0 ? 2 : dz > 0 ? 3 : 1; } }
    return q & 2 ? fits[1] : fits[0];
  }
  /** Puts down the blueprint of a part. */
  lay(key, { x, z, level, q }) {
    const type = formOf(key); this.join({ type, mat: key === type ? undefined : key.split(' ')[0], x, z, level, q });
    if (type === 'roof') for (const [a, b] of around(x, z)) { const g = this.has('wall', a, b, level); if (g?.type === 'gable') g.q = this.wallTurn('gable', a, b, level, g.q); }
    this.settle();
  }

  /** Why a preset can't be there, or null. A wall that a neighbour already has is shared, with or without a window, and so are foundations that are there: of stone for a stone home, of either kind for a wooden one. */
  checkHome(plan, x, z, turn, things, mat, name = 'stone home') {
    const { parts } = placeHome(plan, x, z, turn), bases = parts.filter(p => p.type === 'base');
    for (const p of bases) {
      const there = this.has('base', p.x, p.z, 0); if (!there) continue;
      if (mat && there.mat !== mat) return `A ${name} needs stone foundations, there are wooden ones here`;
      const inside = (o, r) => Math.abs(o.x - p.x) < 1 + r && Math.abs(o.z - p.z) < 1 + r;
      if (obstaclesNear(p.x, p.z).some(o => !o.house && inside(o, o.pole ? -0.1 : o.r)) || things.some(o => inside(o, 0.12))) return 'Something is in the way';
      if (this.raised(p.x, p.z) || this.has('floor', p.x, p.z, 1) || bases.some(o => Math.abs(o.x - p.x) + Math.abs(o.z - p.z) === 2 && this.has('wall', (o.x + p.x) / 2, (o.z + p.z) / 2, 0))) return 'There is something else already';
    }
    for (const p of parts) {
      const { slot } = PARTS[p.type], there = this.has(slot, p.x, p.z, p.level);
      if (there) { if (slot === 'base' || slot === 'door' || slot === 'pillar') continue; if (slot === 'wall' && (there.type === p.type || there.type === 'gable' && p.type === 'low' || (p.type === 'wall' || p.type === 'window') && this.bearing(p.x, p.z, p.level))) continue; return 'There is something else already'; }
      if (slot === 'base') { const no = this.check('base', p.x, p.z, 0, things); if (no) return no; }
      else if (slot === 'wall' && !p.level) { const b = this.box(p); if (obstaclesNear(p.x, p.z).some(o => !o.house && !cornered(o) && Math.hypot(Math.max(0, b.x0 - o.x, o.x - b.x1), Math.max(0, b.z0 - o.z, o.z - b.z1)) < o.r - 0.04)) return 'Something is in the way'; }
    }
    return null;
  }
  /** Puts down the blueprints of a preset. set: a number that they share, so that they can be taken away together while nothing has been brought. under: what missing foundations are made of, 'stone' or undefined. */
  layHome(plan, mat, x, z, turn, set, under = mat) {
    for (const p of placeHome(plan, x, z, turn).parts) if (!this.has(PARTS[p.type].slot, p.x, p.z, p.level)) this.join({ ...p, mat: p.type === 'leaf' ? undefined : p.type === 'base' ? under : plan.mixed ? p.mat : mat, set });
    this.settle();
  }
  /** Turns a preset that stands into a newer plan of it: parts that both have stay as they are. things: what lies on the ground. Gives whether there was room. What the player built there gives way to the new parts, and blueprints there are finished too. */
  relay(plan, x, z, turn, set, things, mat) {
    const { parts } = placeHome(plan, x, z, turn), key = p => keyOf(PARTS[p.type].slot, p.x, p.z, p.level), old = this.list.filter(p => p.set === set), want = new Map(parts.map(p => [key(p), p])), whole = old.every(p => this.done(p)); if (!plan.mixed) for (const p of parts) if (mat && p.type !== 'leaf') p.mat = mat;
    if (plan.mixed && parts.some(p => p.type === 'base' && (this.has('base', p.x, p.z, 0) ? this.has('base', p.x, p.z, 0).mat !== 'stone' : this.check('base', p.x, p.z, 0, things)))) return false;
    this.removeAll(old.filter(p => p.type !== 'base' && (want.get(key(p))?.type !== p.type || want.get(key(p)).mat !== p.mat)));
    this.removeAll(this.list.filter(p => { if (p.set === set) return false; const w = want.get(key(p)); if (w && whole && !this.done(p)) return true; if (p.type === 'base') return false; return w ? w.type !== p.type || w.mat !== p.mat : p.type === 'low' && p.level % 1 !== 0 && want.has(keyOf('wall', p.x, p.z, Math.floor(p.level))); }));
    for (const p of parts) { const there = this.has(PARTS[p.type].slot, p.x, p.z, p.level); if (there && (p.type === 'roof' || p.type === 'gable')) there.q = p.q; }
    for (const p of parts) if (!this.has(PARTS[p.type].slot, p.x, p.z, p.level)) { const o = { ...p, set }; this.join({ ...o, ...(whole && PARTS[partOf(o)].needs) }); }
    this.settle(); return true;
  }
  /** Takes foundations away that nothing rests on any more. */
  shrink(bases) { this.removeAll(bases.filter(p => !this.list.some(o => o !== p && this.held(o.type, o.x, o.z, o.level) && !this.held(o.type, o.x, o.z, o.level, p)))); }
  /** The parts that were placed together with one, or null once something was brought to one of them. */
  whole(p) { const all = p.set ? this.list.filter(o => o.set === p.set) : []; return all.length && all.every(o => !(o.log + o.plank + o.stick + o.stone + (o.mat === 'glass' ? o.glass + o.steel : 0))) ? all : null; }
  removeAll(parts) { for (const p of parts) { this.undress(p); this.at.delete(keyOf(PARTS[p.type].slot, p.x, p.z, p.level)); this.seeThrough.delete(p); } this.list = this.list.filter(p => !parts.includes(p)); this.settle(); }

  // ---------- building ----------
  done(p) { return Object.entries(PARTS[partOf(p)].needs).every(([k, n]) => p[k] >= n); }
  takes(p, kind) { if (p.type === 'leaf') { const w = this.has('wall', p.x, p.z, p.level); if (!w || !this.done(w)) return false; } const n = PARTS[partOf(p)].needs[kind]; return n !== undefined && p[kind] < n; }
  add(p, kind) { p[kind]++; this.settle(); }
  left(p) { return `${PARTS[partOf(p)].name}: ` + Object.entries(PARTS[partOf(p)].needs).map(([k, n]) => `${p[k]} of ${count(n, k)}`).join(', '); }
  /** Why a part can't be taken away, or null. things: what lies around. */
  stuck(p, things) {
    if (p.type === 'door' && this.has('door', p.x, p.z, p.level)) return 'Take the door out first';
    if (this.list.some(o => o !== p && this.held(o.type, o.x, o.z, o.level) && !this.held(o.type, o.x, o.z, o.level, p))) return 'Something rests on it';
    const { slot } = PARTS[p.type], y = floorOf(p.level), inside = o => Math.abs(o.x - p.x) < 1.1 && Math.abs(o.z - p.z) < 1.1;
    if ((slot === 'base' || slot === 'floor') && this.done(p) && (things.some(o => inside(o) && Math.abs(o.y - y) < 1.2) || slot === 'base' && obstaclesNear(p.x, p.z).some(o => !o.house && inside(o)))) return 'Clear what stands on it first';
    return null;
  }
  remove(p) { this.undress(p); this.list.splice(this.list.indexOf(p), 1); this.at.delete(keyOf(PARTS[p.type].slot, p.x, p.z, p.level)); this.seeThrough.delete(p); this.settle(); return { ...Object.fromEntries(Object.keys(PARTS[partOf(p)].needs).map(k => [k, p[k]])), ...(p.glass && p.mat !== 'glass' && { glass: 1 }) }; }
  /** The finished window walls within reach that have no glass yet, where the glass goes in them, and putting it in. */
  bareWindows(pos) { return this.reach(pos, true).filter(p => p.type === 'window' && !p.glass); }
  panePoints(p) { const y = this.foot(p); return [1.15, 1.45, 1.75].flatMap(u => [-0.35, 0, 0.35].map(d => ({ x: p.x + (odd(p.x) ? d : 0), y: y + u, z: p.z + (odd(p.x) ? 0 : d) }))); }
  glaze(p) { p.glass = 1; this.settle(); }
  /** Parts within reach. ready: the finished ones instead of the unfinished. */
  reach(pos, ready) {
    return this.list.filter(p => {
      if (Math.abs(p.x - pos.x) > 3.2 || Math.abs(p.z - pos.z) > 3.2 || this.done(p) !== ready) return false;
      const b = this.box(p); return Math.hypot(Math.max(0, b.x0 - pos.x, pos.x - b.x1), Math.max(0, b.z0 - pos.z, pos.z - b.z1)) < 1.8 && b.y0 < pos.y + (p.set && !ready ? 9 : 3.5) && b.y1 > pos.y - 1;      // what is missing high up in a preset is reached from below
    });
  }
  /** Finished walls close by, for what hangs on them: { x, z, y: the floor, key, plain: whether it is a whole wall }. */
  wallsNear(pos) { return this.list.filter(p => PARTS[p.type].slot === 'wall' && p.type !== 'gable' && !(p.type in HUNG) && p.type !== 'fence' && Math.abs(p.x - pos.x) < 5 && Math.abs(p.z - pos.z) < 5 && this.done(p)).map(p => ({ x: p.x, z: p.z, y: floorOf(p.level), key: [p.x, p.z, p.level].join(), plain: p.type === 'wall' })); }
  points(p) {
    const edge = ['wall', 'door'].includes(PARTS[p.type].slot), b = this.box(p), mid = (a, c, t) => a + (c - a) * t, out = [], ups = p.type === 'ramp' ? [0.3, 0.7] : edge || p.type === 'stairs' || p.type === 'pillar' ? [0.12, 0.5, 0.85] : p.type === 'roof' ? [0.5] : [0.9];
    for (const u of ups) for (const s of [0.15, 0.5, 0.85]) if (edge) out.push(odd(p.x) ? { x: mid(b.x0, b.x1, s), y: mid(b.y0, b.y1, u), z: p.z } : { x: p.x, y: mid(b.y0, b.y1, u), z: mid(b.z0, b.z1, s) }); else for (const v of [0.15, 0.5, 0.85]) out.push({ x: mid(b.x0, b.x1, s), y: mid(b.y0, b.y1, u), z: mid(b.z0, b.z1, v) });
    return out;
  }

  // ---------- doors ----------
  /** Where something is seen from a door: along: to its side, across: before or behind it. */
  own(p, o) { const a = p.q * QUARTER, dx = o.x - p.x, dz = o.z - p.z; return { along: dx * Math.cos(a) - dz * Math.sin(a), across: dx * Math.sin(a) + dz * Math.cos(a) }; }
  /** Finished doors and gates within reach. */
  doors(pos) { return this.list.filter(p => p.type in HUNG && Math.abs(this.foot(p) - pos.y) < 1 && Math.hypot(p.x - pos.x, p.z - pos.z) < (p.open ? 1.2 : 1.54) + HUNG[p.type].wide * (p.open ? 0.85 : 0.5) && this.done(p)); }
  /** Points to aim at: the doorway, and the door where it is now. */
  doorPoints(p) {
    const h = HUNG[p.type], a = p.q * QUARTER, b = p.open * h.open, y = this.foot(p), at = (side, out) => ({ x: p.x + Math.cos(a) * side + Math.sin(a) * out, z: p.z - Math.sin(a) * side + Math.cos(a) * out });
    return (p.type === 'wicket' ? RAILS.map(up => up * this.tall(p)) : [0.5, 1.1, 1.7]).flatMap(up => SEEN[p.type].flatMap(d => [{ ...at(h.x + d, 0), y: y + up }, ...(p.open ? [{ ...at(h.x + Math.cos(b) * d, -Math.sin(b) * d), y: y + up }] : [])]));
  }
  /** The other half of a wide gateway: the gate beside this one with its hinges on the far side. It opens and closes along with it, if it isn't that way already. */
  twin(p) {
    if (p.type !== 'swing' && p.type !== 'wicket') return null; const a = p.q * QUARTER, o = this.has('wall', Math.round(p.x + Math.cos(a) * 2), Math.round(p.z - Math.sin(a) * 2), p.level);
    return o?.type === p.type && this.done(o) && (o.q + 2) % 4 === p.q && !o.open === !p.open ? o : null;
  }
  /** The gates above and below one, which open along with it as one high gate, when there is no floor between them. It is in the list too. */
  column(p) {
    const out = [p]; if (p.type !== 'swing') return out;
    for (const way of [-1, 1]) for (let l = p.level; ; l += way) {
      const o = this.has('wall', p.x, p.z, l + way), between = Math.max(l, l + way);
      if (o?.type !== 'swing' || !this.done(o) || o.q !== p.q || !o.open !== !p.open || sides(p.x, p.z).some(([a, b]) => this.has('floor', a, b, between))) break; out.push(o);
    }
    return out;
  }
  /** Opens a door away from who opens it, or closes it. The gates of a garage always open to the outside, see within, which is set from there. Gives the reason when it can't close. things: what lies around. */
  turnDoor(p, pos, things) {
    const other = this.twin(p), all = (other ? [p, other] : [p]).flatMap(o => this.column(o)), from = this.within?.(p) ?? pos, big = p.type !== 'leaf', way = big ? 'gateway' : 'doorway';
    for (const o of all) o.by = false; if (p.open) {
      const y = Math.min(...all.map(o => this.foot(o))), inside = (o, r) => all.some(p => { const { along, across } = this.own(p, o); return Math.abs(along) < (big ? 1 : 0.5) + r && Math.abs(across) < 0.07 + r && Math.abs((o.y ?? y) - y) < 1.5; });
      if (inside(pos, 0.28)) return `Step out of the ${way} first`; if (things.some(o => o.look && inside({ x: o.x, z: o.z }, 0.3))) return `An animal stands in the ${way}`; if (things.some(o => !o.look && inside(o, 0.08))) return `Something lies in the ${way}`;
      if (big && all.some(p => !p.level) && all.some(p => obstaclesNear(p.x, p.z).some(o => !o.house && (o.low ?? 0) < 2 && inside({ x: o.x, z: o.z }, o.r)))) return `Something stands in the ${way}`;
      for (const o of all) o.open = 0;
    } else for (const o of all) o.open = this.own(o, from).across > 0 ? 1 : -1;
    this.settle(); return null;
  }
  /** Swings the doors that are on their way. walkers: the bodies of the workers, who open fence gates on their way and close them again. animals: who a gate doesn't close on. */
  update(dt, walkers = [], animals = []) {
    for (const p of this.leaves) if (p.type === 'wicket' && (!p.open || p.by)) {
      const near = walkers.map(b => ({ b, ...this.own(p, b.pos) })).filter(o => Math.abs(o.along) < 1.3 && Math.abs(o.across) < 1.5);
      if (p.open) { if (!near.length && !this.turnDoor(p, { x: p.x, z: p.z + 99, y: 0 }, animals)) return; p.by = p.open !== 0; continue; }
      const comes = near.find(({ b, along, across }) => { const v = this.own(p, { x: p.x + b.vel.x, z: p.z + b.vel.z }); return Math.abs(along) < 1 && Math.abs(across) < 1.1 && v.across * across < -0.3 * Math.abs(across); });
      if (comes) { p.open = comes.across > 0 ? 1 : -1; p.by = true; return this.settle(); }
    }
    for (const p of this.leaves) if (p.swing !== p.open) {
      const d = p.open - p.swing, step = dt * 3; p.swing = Math.abs(d) <= step ? p.open : p.swing + Math.sign(d) * step;
      const [mesh, i] = p.leaf; this.hang(p, mesh, i); mesh.instanceMatrix.needsUpdate = true;
    }
  }
  /** Puts a door on its hinges, as far open as it is. */
  hang(p, mesh, i) {
    const h = HUNG[p.type], o = this.hinge ??= new THREE.Object3D(), u = p.swing, a = p.q * QUARTER; o.rotation.set(0, a + Math.sign(u) * (1 - (1 - Math.abs(u)) ** 2) * h.open, 0);
    o.position.set(p.x + Math.cos(a) * h.x, this.foot(p), p.z - Math.sin(a) * h.x); o.scale.y = this.tall(p); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
  }

  // ---------- homes ----------
  /** The closed rooms on the ground floor, those with a door between them as one: { tiles, doors, hires, name, problem, open }. open: one can walk in without a door. A home has a wall all around, a roof or a floor above
   *  every tile and a door to the outside. tiles: { x, z, to: [{ to, door }] }. doors: { x, z, tile } of the ones to the outside, with the door itself. hires: how many workers can live there. */
  get homes() {
    if (this.found) return this.found;
    const tiles = new Map(), wall = (x, z) => { const p = this.has('wall', x, z, 0); return p && this.done(p) && !['low', 'gable', 'gate', ...FENCES].includes(p.type) ? p : null; }, above = t => [1, 2, 3, 4, 5].some(l => ['roof', 'floor'].some(s => { const p = this.has(s, t.x, t.z, l); return p && this.done(p); }));
    for (const p of this.list) if (p.type === 'base' && this.done(p)) tiles.set(p.x + ',' + p.z, { x: p.x, z: p.z, to: [], room: null });
    const rooms = [];
    for (const first of tiles.values()) {
      if (first.room) continue; const room = first.room = { tiles: [], open: false, gap: false, bare: false, walls: 0, exits: [] }, next = [first]; rooms.push(room);
      while (next.length) {
        const t = next.pop(); room.tiles.push(t); if (!above(t)) room.bare = true;
        for (const [x, z] of around(t.x, t.z)) {
          const w = wall(x, z), o = tiles.get((2 * x - t.x) + ',' + (2 * z - t.z)); if (w) room.walls++;
          const leaf = w?.type === 'door' ? this.has('door', x, z, 0) : null, free = !w || w.type === 'door' && !(leaf && this.done(leaf));      // free: one can just walk through
          if (w?.type === 'door' && !free) room.exits.push({ door: leaf, x, z, tile: t, o }); else if (free && o) { t.to.push({ to: o }); if (!o.room) { o.room = room; next.push(o); } } else if (free) { room.open = true; if (w) room.gap = true; else room.hole = true; }
        }
      }
    }
    const shut = r => !r.open && !r.bare, out = [], seen = new Set();
    for (const first of rooms) {
      if (seen.has(first)) continue; seen.add(first); const all = [first], doors = [];
      for (let i = 0; i < all.length; i++) for (const e of all[i].exits) {
        if (shut(first) && e.o && shut(e.o.room)) { e.tile.to.push({ to: e.o, door: e.door }); if (!seen.has(e.o.room)) { seen.add(e.o.room); all.push(e.o.room); } }
        else doors.push({ x: e.x, z: e.z, tile: e.tile, door: e.door });
      }
      const list = all.flatMap(r => r.tiles), n = list.length, home = { tiles: list, doors, hires: 0, open: first.open, name: n >= 4 ? 'Family home' : 'Small home', walls: first.walls, problem: first.gap && !first.hole ? 'The doorway needs a door' : first.open ? 'The home is not closed all around yet' : first.bare ? 'The home needs a roof' : !doors.length ? 'The home needs a door to the outside' : n < 2 ? 'This is too small for a home. It needs two foundations' : null };
      if (!home.problem) home.hires = this.penned?.(list[0].x, list[0].z) ? 0 : n >= 4 ? 2 : 1; for (const t of list) t.home = home; out.push(home);
    }
    this.homeTiles = tiles; return this.found = out;
  }
  homeAt(x, z) { if (this.penned?.(x, z)) return null; this.homes; return this.homeTiles.get(tile(x) + ',' + tile(z))?.home ?? null; }

  // ---------- walking in it ----------
  /** After a change: draws it again and tells the rest of the world where it is. */
  settle() {
    this.found = null; this.refresh();
    const done = this.list.filter(p => this.done(p)), slabs = this.slabs = new Map(), key = (x, z) => tile(x) + ',' + tile(z); this.walls = [];
    const ends = new Set(done.filter(p => p.type === 'stairs').map(p => { const [dx, dz] = ahead(p.q); return [p.x + dx, p.z + dz, p.level].join(); }));      // where stairs come up
    for (const p of done) {
      const { slot } = PARTS[p.type];
      if (slot === 'wall' || slot === 'door') for (const [a, b, low, high] of p.open ? PARTS[p.type].solid.slice(1) : PARTS[p.type].solid) {      // the first one is what opens
        const y = this.foot(p), [c, s] = [[1, 0], [0, -1], [-1, 0], [0, 1]][p.q], m = [a * c, b * c].sort((u, v) => u - v), n = [a * s, b * s].sort((u, v) => u - v), t = THICK / 2 + 0.01;
        this.walls.push({ x0: p.x + m[0] - (c ? 0 : t), x1: p.x + m[1] + (c ? 0 : t), z0: p.z + n[0] - (s ? 0 : t), z1: p.z + n[1] + (s ? 0 : t), y0: y + low, y1: y + high * this.tall(p), over: high < STOREY + 0.05 && ends.has([p.x, p.z, p.level].join()), gate: p.type === 'wicket' && b === 1, rails: FENCES.includes(p.type), pass: (p.type === 'swing' || (p.type === 'door' || p.type === 'leaf') && (this.guests?.(p) || this.stable?.(p))) && !p.level ? this.has('door', p.x, p.z, 0) ?? p : undefined });      // pass: a gate, or a door that workers go through, because it isn't one of a home. guests: set from outside. over: a wall right behind the top of stairs, which one steps over
      } else if (slot === 'pillar') { const b = this.box(p); this.walls.push(b); } else if (slot !== 'roof') { const k = key(p.x, p.z); if (!slabs.has(k)) slabs.set(k, []); slabs.get(k).push(p); }
    }
    // Round shapes for everything that isn't the player: carts, things that are placed, falling trees.
    const round = [];
    for (const w of this.walls) { const long = Math.max(w.x1 - w.x0, w.z1 - w.z0), n = Math.max(1, Math.ceil(long / 0.3)); if (w.y0 % STOREY < 2 || w.y1 - w.y0 > 0.6) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; round.push({ x: w.x1 - w.x0 > 0.3 ? w.x0 + (w.x1 - w.x0) * t : (w.x0 + w.x1) / 2, z: w.z1 - w.z0 > 0.3 ? w.z0 + (w.z1 - w.z0) * t : (w.z0 + w.z1) / 2, r: 0.1, low: w.y0, top: w.y1, house: true, gate: w.gate, rails: w.rails, pass: w.pass }); } }
    for (const p of this.list) {
      if (p.type === 'base' && !this.done(p)) for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) round.push({ x: p.x + a, z: p.z + b, r: 0.5, low: 0, top: 0.4, house: true });
      if (p.type === 'stairs') { const [dx, dz] = ahead(p.q); for (const t of [-0.7, 0, 0.7]) round.push({ x: p.x + dx * t, z: p.z + dz * t, r: 0.6, low: floorOf(p.level), top: floorOf(p.level) + 1.3 + t * 1.3, house: true }); }
    }
    for (const p of done) if (p.type === 'floor') {      // One can't walk into the edge of a floor that is only a bit higher, nor under one with too little room below it.
      const mid = between(p.level); if (!mid && !this.has('floor', p.x, p.z, p.level - 1 / 3) && !this.has('floor', p.x, p.z, p.level - 2 / 3)) continue;
      const y1 = floorOf(p.level); this.walls.push({ x0: p.x - 1, x1: p.x + 1, z0: p.z - 1, z1: p.z + 1, y0: y1 - 0.2 - (mid ? BASE : 0), y1 });      // from the ground beside a foundation too, which is that much lower
      if (mid) for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) round.push({ x: p.x + a, z: p.z + b, r: 0.5, low: y1 - 0.2, top: y1 - 0.02, house: true });
    }
    for (const p of done) if (p.type === 'ramp') {
      const [dx, dz] = ahead(p.q), y = floorOf(p.level);
      for (const t of [-0.67, 0, 0.67]) for (const s of [-0.6, 0, 0.6]) round.push({ x: p.x + dx * t + dz * s, z: p.z + dz * t - dx * s, r: 0.4, low: y, top: y + (t + 1) / 2 * LOW, house: true });
      for (let i = 3; i < 12; i++) { const a = (i + 0.5) / 6 - 1, x = p.x + dx * a, z = p.z + dz * a, w = dx ? 1 / 12 : 1, l = dx ? 1 : 1 / 12; this.walls.push({ x0: x - w, x1: x + w, z0: z - l, z1: z + l, y0: y, y1: y + i / 12 * LOW - 0.02 }); }
    }
    // Stone stairs are solid below. The boxes end well under the steps, so that they don't stop who walks up.
    for (const p of done) if (p.type === 'stairs' && p.mat) {
      const [dx, dz] = ahead(p.q), y = floorOf(p.level);
      for (let i = 3; i < 12; i++) { const a = (i + 0.5) / 6 - 1, x = p.x + dx * a, z = p.z + dz * a, w = dx ? 1 / 12 : 0.57, l = dx ? 0.57 : 1 / 12; this.walls.push({ x0: x - w, x1: x + w, z0: z - l, z1: z + l, y0: y, y1: y + (i + 1) / 12 * STOREY - 0.5 }); }
    }
    this.high = done.some(p => p.level > 0); this.fenced = done.some(p => PARTS[p.type].slot === 'wall' && !p.level); setPlaced('houses', round.filter(o => o.low < 2));
    setHouse({ upstairs: round.filter(o => o.low >= 2), tiles: this.list.filter(p => p.type === 'base'), surface: (x, z, y) => this.surface(x, z, y), collide: (...a) => this.collide(...a) });
  }
  // ---------- animals ----------
  /** Whether an animal can't cross an edge between two tiles. sly: one that slips through fences and jumps over low walls. */
  barred(x, z, sly = false) {
    const p = this.at.get(keyOf('wall', x, z, 0)); if (!p || p.type === 'gate' || !this.done(p) || sly && (p.type === 'low' || FENCES.includes(p.type))) return false; if (p.type in HUNG || p.type === 'hatch') return !p.open;
    if (p.type === 'door') { const d = this.has('door', x, z, 0); return !!d && this.done(d) && !d.open; } return true;
  }
  /** Whether walls or fences are on the straight line between two places. */
  crosses(a, b, sly = false) {
    if (!this.fenced) return false; const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25); let u = tile(a.x), v = tile(a.z);
    for (let i = 1; i <= n; i++) {
      const s = tile(a.x + (b.x - a.x) * i / n), t = tile(a.z + (b.z - a.z) * i / n), mx = (s + u) / 2, mz = (t + v) / 2;
      if (s !== u && t !== v ? this.barred(mx, v, sly) || this.barred(mx, t, sly) || this.barred(u, mz, sly) || this.barred(s, mz, sly) : s !== u ? this.barred(mx, v, sly) : t !== v && this.barred(u, mz, sly)) return true; u = s; v = t;
    }
    return false;
  }
  /** Where an animal goes first on its way to a place: straight there, or through an open gate, or null when a fence is closed around one of the two. */
  route(a, b) {
    if (!this.crosses(a, b)) return b;
    const look = (from, to) => {      // the tiles that can be reached, the closest first
      const start = [tile(from.x), tile(from.z)], goal = tile(to.x) + ',' + tile(to.z), back = new Map([[start.join(), null]]), next = [start];
      for (let i = 0; i < next.length && next.length < 1200; i++) {
        const t = next[i]; if (t.join() === goal) { const way = []; for (let o = t; o; o = back.get(o.join())) way.unshift(o); return way; }
        for (const [x, z] of around(...t)) { const o = [2 * x - t[0], 2 * z - t[1]]; if (!back.has(o.join()) && !this.barred(x, z)) { back.set(o.join(), t); next.push(o); } }
      }
      return next.length < 1200 ? null : [];
    };
    const way = look(a, b); if (!way || !way.length && !look(b, a)) return null; if (!way.length) return b;
    const stops = way.slice(1).flatMap(([x, z], i) => [{ x: (x + way[i][0]) / 2, z: (z + way[i][1]) / 2 }, { x, z }]); let to = stops[0];
    for (const p of stops) { if (Math.hypot(p.x - a.x, p.z - a.z) < 0.3) { to = null; continue; } if (!this.crosses(a, p)) to = p; else if (to) break; }
    return to ?? b;
  }
  /** The highest thing to stand on in a house that is no more than a step above y, or -Infinity. */
  surface(x, z, y) {
    const list = this.slabs.get(tile(x) + ',' + tile(z)); let high = -Infinity; if (!list) return high;
    for (const p of list) {
      let h = floorOf(p.level);
      if (p.type === 'stairs') { const [dx, dz] = ahead(p.q), a = (x - p.x) * dx + (z - p.z) * dz, side = (x - p.x) * dz - (z - p.z) * dx; if (Math.abs(side) > 0.68) continue; h += Math.min(1, (a + 1) / 2 + 0.04) * STOREY; }
      if (p.type === 'ramp') { const [dx, dz] = ahead(p.q); h += Math.min(1, ((x - p.x) * dx + (z - p.z) * dz + 1) / 2 + 0.02) * LOW; }
      if (h <= y + (p.type === 'stairs' ? 0.64 : STEP) && h > high) high = h;
    }
    return high;
  }
  /** Whether the finished floor of a storey is between two places. */
  parted(a, b) {
    for (let n = 1; n <= LEVELS * 3 + 3; n++) {
      const level = n / 3, top = floorOf(level), [up, down] = a.y > b.y ? [a, b] : [b, a]; if (up.y < top || down.y > top - 0.2) continue;
      const t = (top - 0.1 - down.y) / (up.y - down.y), p = this.has('floor', tile(down.x + (up.x - down.x) * t), tile(down.z + (up.z - down.z) * t), level); if (p && this.done(p)) return true;
    }
    return false;
  }
  /** Keeps the player out of the walls and under the floors. */
  collide(pos, vel, r) {
    for (const w of this.walls) {
      if (pos.x < w.x0 - r || pos.x > w.x1 + r || pos.z < w.z0 - r || pos.z > w.z1 + r || pos.y > w.y1 - (w.over ? 0.8 : 0.2) || pos.y + HEAD < w.y0) continue;
      const cx = Math.max(w.x0, Math.min(w.x1, pos.x)), cz = Math.max(w.z0, Math.min(w.z1, pos.z)); let dx = pos.x - cx, dz = pos.z - cz, l = Math.hypot(dx, dz), out;
      if (l >= r) continue;
      if (l > 1e-4) { dx /= l; dz /= l; out = r - l; }
      else { const px = Math.min(pos.x - w.x0, w.x1 - pos.x), pz = Math.min(pos.z - w.z0, w.z1 - pos.z); if (px < pz) { dx = pos.x * 2 > w.x0 + w.x1 ? 1 : -1; dz = 0; out = px + r; } else { dx = 0; dz = pos.z * 2 > w.z0 + w.z1 ? 1 : -1; out = pz + r; } }
      pos.x += dx * out; pos.z += dz * out; const into = vel.x * dx + vel.z * dz; if (into < 0) { vel.x -= into * dx; vel.z -= into * dz; }
    }
    if (vel.y > 0) for (const p of this.slabs.get(tile(pos.x) + ',' + tile(pos.z)) ?? []) { const under = floorOf(p.level) - 0.19; if (p.type === 'floor' && pos.y + HEAD > under && pos.y + 1 < under) { pos.y = under - HEAD; vel.y = 0; } }
  }

  // ---------- drawing ----------
  undress(p) { if (p.meshes) for (const m of p.meshes) this.group.remove(m); p.meshes = null; }
  /** Whole parts and untouched blueprints of a kind are drawn together, half built ones by themselves. */
  refresh() {
    const sets = new Map(), put = (type, state, p) => { const k = type + state; if (!sets.has(k)) sets.set(k, { type, state, list: [] }); sets.get(k).list.push(p); };
    for (const p of this.list) {
      this.undress(p); const key = partOf(p), open = key === 'swing' && this.column(p).some(o => o.level > p.level), n = Object.keys(PARTS[key].needs).reduce((s, k) => s + p[k], 0);      // open: a gate with one above that opens along with it has no beam over it
      if (this.done(p)) { const state = this.seeThrough.has(p) ? 'sheer' : 'whole'; put(open ? 'tall' : key, state, p); if (p.type === 'base' && p.mat) put('block', 'shade', p); if (p.mat === 'glass') put(key, 'clear', p); else if (p.glass) put('pane', 'clear', p); if (key === 'swing' || key === 'wicket') put((open ? 'tall' : key) + ' wing', state, p); } else if (!n) put(key, 'ghost', p);
      else p.meshes = [true, false].map(real => { const m = new THREE.Mesh(look(key, p, real), real ? solid : GHOST); m.castShadow = m.receiveShadow = real; this.pose(p, m); m.updateMatrix(); this.group.add(m); return m; });
    }
    this.leaves = this.list.filter(p => p.type in HUNG && this.done(p));
    const o = new THREE.Object3D();
    for (const [k, m] of this.pools) if (!sets.has(k)) m.visible = false;
    for (const [k, { type, state, list }] of sets) {
      let m = this.pools.get(k);
      if (!m || m.instanceMatrix.count < list.length) {
        if (m) { this.group.remove(m); m.dispose(); }
        m = new THREE.InstancedMesh(state === 'clear' ? clear(type) : state === 'shade' ? BLOCK : state === 'ghost' ? empty(type) : type === 'leaf' ? hung('leaf') : type.endsWith(' wing') ? hung(type.split(' ')[0]) : type === 'swing' || type === 'wicket' || type === 'tall' ? frame(type) : type.endsWith('base') && state === 'whole' ? bare(type) : whole(type), state === 'clear' ? CLEAR : state === 'shade' ? UNSEEN : state === 'ghost' ? GHOST : state === 'sheer' ? sheer : solid, Math.max(16, list.length * 2)); m.castShadow = state !== 'ghost' && state !== 'clear' && !(state === 'whole' && /(stone|asphalt) base/.test(type)); m.receiveShadow = state === 'whole'; this.pools.set(k, m); this.group.add(m);
      }
      if ((type === 'leaf' || type.endsWith(' wing')) && state !== 'ghost') { m.frustumCulled = false; list.forEach((p, i) => { p.leaf = [m, i]; this.hang(p, m, i); }); m.count = list.length; m.visible = m.instanceMatrix.needsUpdate = true; continue; }
      list.forEach((p, i) => { this.pose(p, o); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.count = list.length; m.visible = true; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere();
    }
  }
  pose(p, m) { m.position.set(p.x, p.type === 'base' ? 0 : this.foot(p) + (p.type === 'roof' && (p.x + p.z) % 4 ? OVER : p.type === 'gable' && this.shallow(p) ? 0.04 : 0), p.z); m.rotation.set(0, p.type === 'base' || p.type === 'floor' ? 0 : p.q * QUARTER, 0); m.scale.y = this.tall(p); }
  /** Makes what is between the camera and the player see-through. */
  clear(eye, to) {
    const now = new Set(), d = [to.x - eye.x, to.y - eye.y, to.z - eye.z], from = [eye.x, eye.y, eye.z];
    if (Math.hypot(...d) > 0.05) for (const p of this.list) {
      if (Math.abs(p.x - to.x) > 13 || Math.abs(p.z - to.z) > 13 || p.type === 'base' || FENCES.includes(p.type) || !this.done(p)) continue;
      const b = this.box(p), grow = 0.18, lo = [b.x0 - grow, b.y0 - 0.05, b.z0 - grow], hi = [b.x1 + grow, b.y1 + 0.05, b.z1 + grow]; let t0 = 0, t1 = 0.96;
      for (let i = 0; i < 3 && t0 <= t1; i++) { if (Math.abs(d[i]) < 1e-6) { if (from[i] < lo[i] || from[i] > hi[i]) t1 = -1; continue; } const a = (lo[i] - from[i]) / d[i], c = (hi[i] - from[i]) / d[i]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c)); }
      if (t0 <= t1) now.add(p);
    }
    if (now.size === this.seeThrough.size && [...now].every(p => this.seeThrough.has(p))) return;
    this.seeThrough = now; this.refresh();
  }
}
// ---------- whole homes ----------
/** The porch in front of a house: two foundations, and the roof of the house that goes on over them on two posts. The house ends at z. */
const porch = z => [-1, 1].flatMap(x => [['base', x, z + 1, 0, 0], ['pillar', x * 2, z + 2, 0, 0], ['roof', x, z + 1, 1, x < 0 ? 1 : 3]]);
/** Everything a preset is made of, before turning, with its front along +z: [form, x, z, level, q]. The ridge of the roof runs from the front to the back.
 *  beds: where the beds stand, x and z. racks: the walls with a tool rack on the inside, one for every bed. */
function homePlan(rows) {
  const parts = [], beds = [], racks = [], depth = rows.length;
  rows.forEach((z, i) => {
    for (const x of [-1, 1]) parts.push(['base', x, z, 0, 0], ['wall', x * 2, z, 0, 1], ['roof', x, z, 1, x < 0 ? 1 : 3]);
    if (!i) parts.push(['door', -1, z + 1, 0, 0], ['leaf', -1, z + 1, 0, 0], ['window', 1, z + 1, 0, 0], ...[-1, 1].map(x => ['gable', x, z + 1, 1, x < 0 ? 0 : 2]));
    if (i === depth - 1) parts.push(...[-1, 1].map(x => [depth > 1 && x < 0 ? 'window' : 'wall', x, z - 1, 0, 0]), ...[-1, 1].map(x => ['gable', x, z - 1, 1, x < 0 ? 0 : 2]));
    beds.push([1.5, z]); racks.push([-2, z]);
  });
  parts.push(...porch(rows[0] + 1)); return { parts, beds, racks, size: [4, depth * 2 + 2] };
}
export const HOMES = { small: { name: 'Small home', hires: 1, ...homePlan([-1]) }, family: { name: 'Family home', hires: 2, ...homePlan([0, -2]) } };
/** A warehouse, a preset like the homes, but some of its parts are of stone and some of wood: [form, x, z, level, q, 'stone' or nothing]. Its front is along +z too, and open over its whole length. The floor is raised by a low wall,
 *  so that it is about as high as the bed of a truck: trucks stand along the front, on a lane of foundations, or with their back against it. Ramps for the forklift go up at both sides, from x = 12 to 8 and from -14 to -10.
 *  floor: how high that is. edge, back: where the floor ends at the front and at the back wall. left, right: and at the sides. top: the storey of the roof. */
export const HALL = (() => {
  const S = 'stone', parts = [], add = (...p) => parts.push(p), xs = [-9, -7, -5, -3, -1, 1, 3, 5, 7], zs = [-9, -7, -5, -3, -1, 1, 3], way = z => z === -1 || z === 1;
  for (const x of xs) for (const z of [...zs, 5, 7]) add('base', x, z, 0, 0, S); for (const x of [-13, -11, 9, 11]) for (const z of [-1, 1]) add('base', x, z, 0, 0, S);
  for (const z of zs) for (const x of way(z) ? [-10, -6, 0, 6, 8] : [-6, 0, 6]) add('low', x, z, 0, 1, S); for (const x of xs) add('low', x, 4, 0, 0, S);
  for (const x of xs) add('wall', x, -10, 0, 0, S); for (const z of zs) if (!way(z)) for (const x of [-10, 8]) add('wall', x, z, 0, 1, S);
  for (const x of xs) for (const z of zs) add('floor', x, z, 1 / 3, 0, S); for (const z of [-1, 1]) { add('ramp', 9, z, 0, 3, S); add('ramp', -11, z, 0, 1, S); }
  for (const x of xs) add('wall', x, -10, 1, 0, S); for (const z of zs) for (const x of [-10, 8]) add(way(z) ? 'gate' : 'wall', x, z, 1, 1, S);
  for (const x of xs) add([-7, -3, 1, 5].includes(x) ? 'window' : 'wall', x, -10, 2, 0); for (const z of zs) for (const x of [-10, 8]) add(z === -7 || z === -3 || z === 1 ? 'window' : 'wall', x, z, 2, 1);
  for (const x of xs) add('gate', x, 4, 2, 0);
  for (const x of xs) for (const z of zs) add('floor', x, z, 3, 0);
  return { name: 'Warehouse', mixed: true, parts, beds: [], racks: [], size: [26, 18], floor: BASE + LOW, edge: 4, back: -10, left: -10, right: 8, top: 3 };
})();
/** A restaurant: a hall of 6 by 10 metres with a door at the front and a wide opening at the back, where a forklift brings food. The roof climbs from both sides to a flat one in the middle. All of its parts are of wood or of stone. Kitchen and tables are in diners.js. */
export const DINER = (() => {
  const parts = [], add = (...p) => parts.push(p), xs = [-2, 0, 2], zs = [-4, -2, 0, 2, 4];
  for (const x of xs) for (const z of zs) add('base', x, z, 0, 0); for (const x of xs) { add(x ? 'window' : 'door', x, 5, 0, 0); add(['window', 'wall', 'gate'][x / 2 + 1], x, -5, 0, 0); }
  for (const z of [-5, 5]) { for (const x of [-2, 2]) add('gable', x, z, 1, x < 0 ? 0 : 2); add('low', 0, z, 1, 0); }
  add('leaf', 0, 5, 0, 0); for (const z of zs) { for (const x of [-2, 2]) add('roof', x, z, 1, x < 0 ? 1 : 3); add('floor', 0, z, 4 / 3, 0); }
  for (const z of zs) for (const x of [-3, 3]) add(Math.abs(z) === 2 ? 'window' : 'wall', x, z, 0, 1);
  return { name: 'Restaurant', parts, beds: [], racks: [], size: [6, 10], shallow: true };
})();
/** The garages, presets as well: stone below, wood above. Their lanes run along z, with a pair of gates in front of each, which are two storeys high in the bigger ones and always open to the outside.
 *  w, l: how wide and long. lanes: the middles of the lanes. shelves: where parts racks hang on the walls, [x, z, turn]. through: gates at the back too. top: the storey of the flat roof, or none for a roof that climbs from both sides. */
export const GARAGES = (() => {
  const S = 'stone', row = n => Array.from({ length: n / 2 }, (_, i) => i * 2 + 1 - n / 2), make = ({ name, w, l, lanes, high, through, shelves = [], light }) => {
    const parts = [], add = (...p) => parts.push(p), xs = row(w), zs = row(l), at = x => lanes.findIndex(m => Math.abs(m - x) === 1);
    for (const x of xs) for (const z of zs) add('base', x, z, 0, 0, S);
    for (let level = 0; level < high; level++) {
      const mat = level ? undefined : S, side = i => light(level, i) ? 'window' : 'wall';
      for (const x of xs) for (const z of [l / 2, -l / 2]) { const m = at(x); if (m >= 0 && (z > 0 || through)) add('swing', x, z, level, x < lanes[m] ? 0 : 2); else add(level && xs.indexOf(x) % 2 ? 'window' : 'wall', x, z, level, 0, mat); }
      zs.forEach((z, i) => { for (const x of [-w / 2, w / 2]) add(side(i), x, z, level, 1, mat); });
    }
    if (high > 1) for (const x of xs) for (const z of zs) add('floor', x, z, high, 0);
    else {
      const e = w / 2 - 1; for (const z of [l / 2, -l / 2]) { for (const x of [-e, e]) add('gable', x, z, high, x < 0 ? 0 : 2); for (const x of xs) if (Math.abs(x) < e) add('low', x, z, high, 0); }
      for (const z of zs) { for (const x of [-e, e]) add('roof', x, z, high, x < 0 ? 1 : 3); for (const x of xs) if (Math.abs(x) < e) add('floor', x, z, high + 1 / 3, 0); }
    }
    return { name, mixed: true, parts, beds: [], racks: [], shelves, size: [w, l], lanes, through: !!through, top: high > 1 ? high : 0, shallow: high === 1 };
  };
  return {
    small: make({ name: 'Small garage', w: 8, l: 10, lanes: [0], high: 1, light: (_, i) => i === 3, shelves: [-4, -2, 0].flatMap(z => [[-4, z, QUARTER], [4, z, -QUARTER]]) }),
    medium: make({ name: 'Medium garage', w: 12, l: 10, lanes: [-4, 0, 4], high: 2, light: (level, i) => i % 2 === 1, shelves: [-5, -3, -1, 1, 3, 5].map(x => [x, -5, 0]) }),
    big: make({ name: 'Big garage', w: 20, l: 20, lanes: [-8, -4, 0, 4, 8], high: 2, through: true, light: (level, i) => i % 3 === 1 }),
  };
})();
/** The barn and the coop, see barns.js: on stone foundations, and wood above. Their front is along +z.
 *  walls: how far the building reaches to both sides, to the back and to the front, where a coop has a fenced run on the ground. run: the middles of the tiles of that. troughs: [kind, x, z, turn]. */
export const BARNS = (() => {
  const S = 'stone', plan = name => { const parts = []; return { name, mixed: true, parts, beds: [], racks: [], add: (...p) => parts.push(p) }; }, barn = plan('Barn'), coop = plan('Coop');
  {
    const { add } = barn, xs = [-5, -3, -1, 1, 3, 5], top = a => 1 + (5 - a) / 6;      // top: at which level the roof begins that far from the middle: it climbs a third of a storey with every tile
    for (const x of xs) for (const z of xs) { add('base', x, z, 0, 0, S); add('roof', x, z, top(Math.abs(x)), x < 0 ? 1 : 3); }
    for (const z of [6, -6]) for (const x of xs) { const a = Math.abs(x); if (a === 1) add('swing', x, z, 0, x < 0 ? 0 : 2); else add(a === 3 ? 'window' : 'wall', x, z, 0, 0); for (let l = 1; l < top(a) - 0.1; l += 1 / 3) add('low', x, z, l, 0); add('gable', x, z, top(a), x < 0 ? 0 : 2); }
    for (const z of xs) { for (const x of [-6, 6]) add(Math.abs(z) === 3 ? 'window' : 'wall', x, z, 0, 1); for (const x of [-2, 2]) if (Math.abs(z) === 3) add('wicket', x, z, 0, z < 0 ? 1 : 3); else add('low', x, z, 0, 1); }
    for (const x of [-5, -3, 3, 5]) add('low', x, 0, 0, 0);
    Object.assign(barn, { size: [12, 12], walls: [6, -6, 6], run: [], troughs: [-1, 1].flatMap(s => [-1, 1].flatMap(e => [['food', s * 5.5, e * 4.5, QUARTER], ['water', s * 5.5, e * 1.5, QUARTER]])) });
  }
  {
    const { add } = coop, xs = [-2, 0, 2], zs = [-5, -3, -1], run = [1, 3, 5];
    for (const z of zs) { for (const x of xs) add('base', x, z, 0, 0, S); for (const x of [-3, 3]) add(z === -3 ? 'window' : 'wall', x, z, 0, 1); for (const x of [-2, 2]) add('roof', x, z, 1, x < 0 ? 1 : 3); add('floor', 0, z, 4 / 3, 0); }
    for (const x of xs) { add('wall', x, -6, 0, 0); add(['hatch', 'door', 'window'][x / 2 + 1], x, 0, 0, 0); add(x ? 'fence' : 'wicket', x, 6, 0, 0); } add('leaf', 0, 0, 0, 0);
    for (const z of [-6, 0]) { for (const x of [-2, 2]) add('gable', x, z, 1, x < 0 ? 0 : 2); add('low', 0, z, 1, 0); } for (const z of run) for (const x of [-3, 3]) add('fence', x, z, 0, 1);
    Object.assign(coop, { size: [6, 12], walls: [3, -6, 0], run: xs.flatMap(x => run.map(z => [x, z])), troughs: [['food', -2.5, -2.5, QUARTER], ['water', 2.5, -2.5, QUARTER]] });
  }
  // The greenhouse, all of glass: stone foundations only in the aisle, soil for the fields on both sides (run), a pitched roof with a flat ridge.
  const greenhouse = plan('Greenhouse'), G = 'glass';
  {
    const { add } = greenhouse, xs = [-4, -2, 0, 2, 4], top = a => 1 + (4 - a) / 6;
    for (const z of xs) { add('base', 0, z, 0, 0, S); for (const x of [-5, 5]) add('wall', x, z, 0, 1, G); for (const x of xs) add(x ? 'roof' : 'floor', x, z, top(Math.abs(x)), !x ? 0 : x < 0 ? 1 : 3, G); }
    for (const z of [5, -5]) for (const x of xs) { if (x) add('wall', x, z, 0, 0, G); else add('swing', 0, z, 0, 0); for (let l = 1; l < top(Math.abs(x)) - 0.1; l += 1 / 3) add('low', x, z, l, 0, G); if (x) add('gable', x, z, top(Math.abs(x)), x < 0 ? 0 : 2, G); }
    Object.assign(greenhouse, { size: [10, 10], walls: [5, -5, 5], run: xs.filter(x => x).flatMap(x => xs.map(z => [x, z])), troughs: [] });
  }
  return { barn, coop, greenhouse };
})();
/** What a preset needs in all, beds and tool racks included. bed, rack: what one of them takes. mat: 'stone', or left out for wood. bases: the kinds of its foundations, 'base' or 'stone base', one for each that has to be built. */
export function needsOfHome({ parts, beds, racks }, mat, bed, rack, bases = []) {
  const sum = {}; for (const needs of [...bases.map(type => PARTS[type].needs), ...parts.filter(([form]) => form !== 'base').map(([form, , , , , own = form === 'leaf' ? undefined : mat]) => PARTS[(own ? own + ' ' : '') + form].needs), ...beds.map(() => bed), ...racks.map(() => rack)]) for (const k in needs) sum[k] = (sum[k] ?? 0) + needs[k];
  return ['stone', 'log', 'plank', 'stick', 'wool', 'iron', 'glass', 'steel'].filter(k => sum[k]).map(k => count(sum[k], k)).join(', ');
}
/** Where the parts, beds and racks of a preset come: x, z, turn: its middle. */
export function placeHome(plan, x, z, turn) {
  const quarter = Math.round(turn / QUARTER), s = Math.round(Math.sin(turn)), c = Math.round(Math.cos(turn)), at = (a, b) => ({ x: x + c * a + s * b, z: z - s * a + c * b });
  return { parts: plan.parts.map(([type, a, b, level, q, mat]) => ({ type, ...(mat && { mat }), ...at(a, b), level, q: ((q + quarter) % 4 + 4) % 4 })), beds: plan.beds.map(([a, b]) => ({ ...at(a, b), turn })), racks: plan.racks.map(([a, b]) => { const w = at(a, b); return { mount: 'wall', ...at(a + 0.095, b), turn: turn + Math.PI / 2, base: BASE, wall: [w.x, w.z, 0].join(), on: w }; }) };
}
/** Shows where a preset will go. ghostBed, ghostRack: make the ghost of a bed and of a rack. rackHigh: how high the middle of a rack is. */
export function ghostHome(plan, mat, ghostBed, ghostRack, rackHigh) {
  const object = new THREE.Group(), all = [];
  for (const [form, x, z, level, q] of plan.parts) { const g = ghostPart((mat && form !== 'leaf' ? mat + ' ' : '') + form); g.object.position.set(x, form === 'base' ? 0 : floorOf(level), z); g.object.rotation.y = form === 'base' ? 0 : q * QUARTER; if (plan.shallow && (form === 'roof' || form === 'gable')) g.object.scale.y = LOW / RISE; all.push(g); }
  for (const [x, z] of plan.beds) { const g = ghostBed(); g.object.position.set(x, BASE, z); all.push(g); }
  for (const [x, z] of plan.racks) { const g = ghostRack(); g.object.position.set(x + 0.095, BASE + rackHigh, z); g.object.rotation.y = Math.PI / 2; all.push(g); }
  object.add(...all.map(g => g.object)); return { object, allowed(yes) { for (const g of all) g.allowed(yes); } };
}
/** Shows where a part will go. */
export function ghostPart(type) {
  if (type in HUNG) {      // a bit open, away from the player, so that one sees where the hinges are
    const object = new THREE.Group(), mesh = new THREE.Mesh(hung(type), GHOST), rest = type !== 'leaf' ? new THREE.Mesh(frame(type), GHOST) : null; mesh.position.x = HUNG[type].x; object.add(mesh); if (rest) object.add(rest);
    return { object, show(f) { mesh.rotation.y = -f.out * 0.6; if (type === 'wicket') object.scale.y = f.y > 0 ? LOW / YARD : 1; }, allowed(yes) { mesh.material = yes ? GHOST : BLOCKED; if (rest) rest.material = yes ? GHOST : BLOCKED; } };
  }
  const object = new THREE.Mesh(empty(type), GHOST);
  return { object, allowed(yes) { object.material = yes ? GHOST : BLOCKED; } };
}
