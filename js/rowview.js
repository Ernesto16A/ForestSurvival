// The small picture of what is being driven: the truck and everything behind it from the side, nose to the left, with the selected one lit up.
import { wornName } from './harvester.js';
const NS = 'http://www.w3.org/2000/svg', FLOOR = 2.6;      // FLOOR: how high the picture reaches, in metres
const el = (tag, set) => { const e = document.createElementNS(NS, tag); for (const k in set) e.setAttribute(k, set[k]); return e; };

/** The outlines, in metres: [along, up] with the nose at +, as in the models, and where the wheels are. */
const SHAPES = {
  truck: { shapes: [[[-3.66, 0.6], [-3.66, 0.98], [0.35, 0.98], [0.35, 2.4], [1.6, 2.4], [1.75, 1.5], [2.8, 1.3], [2.8, 0.6]]], wheels: [-2.2, 1.75] },
  pickup: { shapes: [[[-2.6, 0.5], [-2.6, 1.28], [-0.4, 1.28], [-0.35, 2.02], [0.7, 2.02], [1.05, 1.16], [2.1, 1.06], [2.25, 0.5]]], wheels: [-1.5, 1.5] },
  tipper: { shapes: [[[-2.8, 0.6], [-2.8, 0.85], [-2.75, 2.05], [0.35, 2.05], [0.35, 2.4], [1.6, 2.4], [1.75, 1.5], [2.8, 1.3], [2.8, 0.6]]], wheels: [-1.7, 1.75] },
  'tipper trailer': { shapes: [[[-2, 1], [-2, 2.15], [6.82, 2.15], [6.82, 1]], [[-2, 0.6], [-2, 1], [3.8, 1], [3.4, 0.6]]], wheels: [-1.1, 0, 1.1] },
  'tanker truck': { shapes: [[[-2.8, 0.6], [-2.8, 0.85], [0.35, 0.85], [0.35, 2.4], [1.6, 2.4], [1.75, 1.5], [2.8, 1.3], [2.8, 0.6]], [[-2.55, 1.2], [-2.7, 1.65], [-2.55, 2.2], [0.1, 2.2], [0.25, 1.65], [0.1, 1.2]]], wheels: [-1.7, 1.75] },
  'tanker trailer': { shapes: [[[-1.8, 1.1], [-2, 1.7], [-1.8, 2.4], [6.6, 2.4], [6.82, 1.7], [6.6, 1.1]], [[-2, 0.6], [-2, 1], [3.8, 1], [3.4, 0.6]]], wheels: [-1.1, 0, 1.1] },
  sprayer: { shapes: [[[-0.78, 0.92], [-0.95, 1.45], [-0.78, 1.97], [0.78, 1.97], [0.95, 1.45], [0.78, 0.92]], [[-1.04, 0.6], [-1.04, 0.8], [1.04, 0.8], [1.04, 0.6]], [[0.94, 0.5], [0.94, 0.7], [2.9, 0.7], [2.9, 0.5]], [[-1.3, 0.55], [-1.3, 1.85], [-1.16, 1.85], [-1.16, 0.55]]], wheels: [0] },
  'small tanker trailer': { shapes: [[[-0.78, 0.92], [-0.95, 1.45], [-0.78, 1.97], [0.78, 1.97], [0.95, 1.45], [0.78, 0.92]], [[-1.04, 0.6], [-1.04, 0.8], [1.04, 0.8], [1.04, 0.6]], [[0.94, 0.5], [0.94, 0.7], [2.9, 0.7], [2.9, 0.5]]], wheels: [0] },
  'small tipper trailer': { shapes: [[[-1.03, 0.96], [-1.03, 1.81], [1.03, 1.93], [1.03, 0.96]], [[-1.04, 0.6], [-1.04, 0.8], [1.04, 0.8], [1.04, 0.6]], [[0.94, 0.5], [0.94, 0.7], [2.9, 0.7], [2.9, 0.5]]], wheels: [0] },
  'trailer home': { shapes: [[[-2, 0.55], [-2, 2.55], [2, 2.55], [2, 0.55]], [[1.95, 0.5], [1.95, 0.7], [3.86, 0.7], [3.86, 0.5]]], wheels: [0] },
  'small log trailer': { shapes: [[[-1.04, 0.7], [-1.04, 0.98], [1.04, 0.98], [1.04, 0.7]], [[0.94, 0.5], [0.94, 0.7], [2.9, 0.7], [2.9, 0.5]], ...[-0.62, 0.62].map(z => [[z - 0.07, 0.95], [z - 0.07, 2.5], [z + 0.07, 2.5], [z + 0.07, 0.95]])], wheels: [0] },
  'short tanker trailer': { shapes: [[[-1.25, 1.1], [-1.45, 1.7], [-1.25, 2.4], [4.35, 2.4], [4.55, 1.7], [4.35, 1.1]], [[-1.45, 0.6], [-1.45, 1], [1.73, 1], [1.43, 0.6]]], wheels: [-0.55, 0.55] },
  forklift: { shapes: [[[-1.1, 0.4], [-1.1, 0.95], [-0.2, 0.95], [0.5, 1.05], [0.6, 0.4]], [[-1.05, 2.05], [-1.05, 2.2], [0.5, 2.2], [0.5, 2.05]], [[0.65, 0.2], [0.65, 2.1], [0.8, 2.1], [0.8, 0.3], [2.8, 0.3], [2.8, 0.2]]], wheels: [-0.74, 0.36] },
  tractor: { shapes: [[[-1.2, 0.6], [-1.2, 1.1], [-1.15, 2.4], [0.3, 2.4], [0.3, 1.45], [1.85, 1.35], [1.85, 0.6]]], wheels: [[-0.85, 0.72], 1.15] },
  'tractor with front loader': { shapes: [[[-1.2, 0.6], [-1.2, 1.1], [-1.15, 2.4], [0.3, 2.4], [0.3, 1.45], [1.85, 1.35], [1.85, 0.6]], [[1.7, 1.2], [2.45, 0.6], [2.45, 0.1], [2.98, 0.1], [2.55, 0.75], [1.8, 1.4]]], wheels: [[-0.85, 0.72], 1.15] },
  'tractor with log claw': { shapes: [[[-1.2, 0.6], [-1.2, 1.1], [-1.15, 2.4], [0.3, 2.4], [0.3, 1.45], [1.85, 1.35], [1.85, 0.6]], [[0.3, 1.5], [2.8, 1.75], [2.8, 1.6], [0.3, 1.35]], [[2.4, 1.4], [3.3, 1.4], [3.3, 0.5], [3.1, 0.35], [3.15, 1.25], [2.55, 1.25], [2.6, 0.35], [2.4, 0.5]]], wheels: [[-0.85, 0.72], 1.15] },
  'log truck': { shapes: [[[-3.66, 0.6], [-3.66, 0.9], [0.35, 0.9], [0.35, 2.4], [1.6, 2.4], [1.75, 1.5], [2.8, 1.3], [2.8, 0.6]], ...[-3.24, -2, -1.24, 0].map(z => [[z - 0.07, 0.9], [z - 0.07, 2.5], [z + 0.07, 2.5], [z + 0.07, 0.9]])], wheels: [-2.2, 1.75] },
  'log semi-trailer': { shapes: [[[-2, 0.95], [-2, 1.07], [6.82, 1.07], [6.82, 0.95]], [[-2, 0.6], [-2, 1], [3.8, 1], [3.4, 0.6]], ...[-3, -1, 1, 3].flatMap(z => [1.78 + z, 3.02 + z]).map(z => [[z - 0.07, 1], [z - 0.07, 2.55], [z + 0.07, 2.55], [z + 0.07, 1]])], wheels: [-1.1, 0, 1.1] },
  'short log semi-trailer': { shapes: [[[-1.45, 0.95], [-1.45, 1.07], [4.55, 1.07], [4.55, 0.95]], [[-1.45, 0.6], [-1.45, 1], [1.73, 1], [1.43, 0.6]], ...[-2, 0, 2].flatMap(z => [0.93 + z, 2.17 + z]).map(z => [[z - 0.07, 1], [z - 0.07, 2.55], [z + 0.07, 2.55], [z + 0.07, 1]])], wheels: [-0.55, 0.55] },
  'semi-truck': { shapes: [[[-2.2, 0.55], [-2.2, 0.85], [0.85, 0.85], [0.85, 2.4], [2.6, 2.55], [2.9, 1.5], [2.9, 0.5]]], wheels: [-1.8, -0.8, 1.9] },
  trailer: { shapes: [[[-1.04, 0.7], [-1.04, 0.98], [1.04, 0.98], [1.04, 0.7]], [[0.94, 0.5], [0.94, 0.7], [2.9, 0.7], [2.9, 0.5]]], wheels: [0] },
  'semi-trailer': { shapes: [[[-2, 0.95], [-2, 1.12], [6.82, 1.12], [6.82, 0.95]], [[-2, 0.6], [-2, 1], [3.8, 1], [3.4, 0.6]]], wheels: [-1.1, 0, 1.1] },
  'ramp semi-trailer': { shapes: [[[-2, 0.95], [-2, 1.12], [6.82, 1.12], [6.82, 0.95]], [[-2, 0.6], [-2, 1], [3.8, 1], [3.4, 0.6]], [[-2.2, 1], [-2.2, 2.5], [-2, 2.5], [-2, 1]], [[6.7, 1.1], [6.7, 1.35], [6.82, 1.35], [6.82, 1.1]]], wheels: [-1.1, 0, 1.1] },
  'short ramp semi-trailer': { shapes: [[[-1.45, 0.95], [-1.45, 1.12], [5.25, 1.12], [5.25, 0.95]], [[-1.45, 0.6], [-1.45, 1], [2.4, 1], [2.1, 0.6]], [[-1.65, 1], [-1.65, 2.5], [-1.45, 2.5], [-1.45, 1]], [[5.13, 1.1], [5.13, 1.35], [5.25, 1.35], [5.25, 1.1]]], wheels: [-0.55, 0.55] },
  'short semi-trailer': { shapes: [[[-1.45, 0.95], [-1.45, 1.12], [4.55, 1.12], [4.55, 0.95]], [[-1.45, 0.6], [-1.45, 1], [1.73, 1], [1.43, 0.6]]], wheels: [-0.55, 0.55] },
  'short tipper trailer': { shapes: [[[-1.45, 1], [-1.45, 2.15], [4.55, 2.15], [4.55, 1]], [[-1.45, 0.6], [-1.45, 1], [1.73, 1], [1.43, 0.6]]], wheels: [-0.55, 0.55] },
  harvester: { shapes: [[[-2.5, 0.8], [-2.4, 1.9], [-1.8, 2.1], [0.62, 2.1], [0.65, 2.55], [2, 2.55], [1.95, 1.05], [0.6, 0.8]], [[-0.8, 2.1], [-0.8, 2.6], [0.4, 2.6], [0.4, 2.1]]], wheels: [-1.7, [0.9, 0.72]] },
  seeder: { shapes: [[[-0.28, 0.9], [-0.28, 1.42], [0.28, 1.42], [0.28, 0.9]], [[-0.3, 0.72], [-0.3, 0.88], [0.86, 0.88], [0.86, 0.74]], [[-0.56, 0.26], [-0.56, 0.44], [-0.36, 0.8], [-0.24, 0.8], [-0.3, 0.26]]], wheels: [] },
  cultivator: { shapes: [[[-1, 0.7], [-1, 0.86], [0.25, 0.86], [2.3, 0.66], [2.3, 0.5], [0.25, 0.7]], [[-0.55, 0.1], [-0.42, 0.8], [-0.3, 0.8], [-0.4, 0.1]], [[-1.05, 0.1], [-0.92, 0.8], [-0.8, 0.8], [-0.9, 0.1]]], wheels: [0] },
  dolly: { shapes: [[[-0.68, 0.5], [-0.68, 0.84], [0.68, 0.84], [2.8, 0.66], [2.8, 0.48]]], wheels: [0] },
};

/** The speedometer: up to FAST km/h over a bow that is open below. */
const FAST = 60, BOW = 240, angle = v => (v / FAST - 0.5) * BOW, spot = (v, r) => { const a = angle(v) * Math.PI / 180; return [50 + Math.sin(a) * r, 50 - Math.cos(a) * r].map(n => +n.toFixed(2)); };
function dialOf(svg) {
  const text = (x, y, words, cls) => { const t = el('text', { x, y, class: cls }); t.textContent = words; return t; }, needle = el('path', { d: 'M48.200 56L49.300 17h1.400L51.800 56z', class: 'needle' }), speed = text(50, 82, '0', 'speed'), unit = text(50, 93, 'km/h', 'unit');
  for (let v = 0; v <= FAST; v += 5) { const big = v % 10 === 0, [x1, y1] = spot(v, 45), [x2, y2] = spot(v, big ? 37 : 41); svg.append(el('line', { x1, y1, x2, y2, class: big ? 'big' : '' })); if (v % 20 === 0) { const [x, y] = spot(v, 28); svg.append(text(x, y + 4, v, 'mark')); } }
  svg.append(needle, el('circle', { cx: 50, cy: 50, r: 5 }), speed, unit); return { needle, speed, unit };
}

for (const n of ['wheat', 'corn', 'root']) SHAPES[`harvester with ${n} header`] = { ...SHAPES.harvester, shapes: [...SHAPES.harvester.shapes, [[1.4, 1.1], [2.35, 0.65], [2.35, 0.35], [1.3, 0.75]], n === 'wheat' ? [[2.3, 0.1], [2.3, 0.8], [2.7, 1.25], [3.25, 1], [3.5, 0.1]] : n === 'corn' ? [[2.3, 0.1], [2.3, 1], [2.6, 0.95], [3.6, 0.1]] : [[2.3, 0.2], [2.3, 0.75], [3.05, 0.75], [3.1, 0]]] };
SHAPES['header trailer'] = { shapes: [[[-2.05, 0.3], [-2.05, 0.5], [3.96, 0.62], [3.96, 0.46], [2, 0.3]]], wheels: [0] }; SHAPES['header trailer with a header'] = { ...SHAPES['header trailer'], shapes: [...SHAPES['header trailer'].shapes, [[-1.98, 0.56], [-1.98, 1.35], [1.98, 1.35], [1.98, 0.56]]] };
SHAPES['forklift with a header'] = { ...SHAPES.forklift, shapes: [...SHAPES.forklift.shapes, [[0.84, 0.25], [0.84, 0.9], [1.25, 1.3], [2.1, 1], [2.15, 0.25]]] };
/** Its key above. */
const shapeOf = v => v.model.name + (v.tool ? ` with ${wornName(v.tool)}` : v.bears ? ' with a header' : '');
export class RowView {
  /** button: what it is drawn in. On a touch screen a tap on it calls next. */
  constructor(button, next) { this.button = button; this.name = button.querySelector('span'); this.tank = button.querySelector('#tank'); this.dial = dialOf(button.querySelector('#dial')); this.svg = button.querySelector('svg'); this.shown = null; button.addEventListener('click', next); }
  /** row: the truck and what it pulls, from the front to the back, or null for nothing. chosen: the selected one. */
  show(row, chosen) {
    if (row) {
      const v = Math.abs(row[0].speed) * 3.6, turn = angle(Math.min(FAST, v)).toFixed(1), word = v > 0.5 && Math.abs(v - this.dial.word) < 0.55 ? this.dial.word : `${Math.round(v)}`, back = row[0].speed < -0.15, d = this.dial;
      if (turn !== d.turn) { d.turn = turn; d.needle.setAttribute('transform', `rotate(${turn} 50 50)`); } if (word !== d.word) d.speed.textContent = d.word = word; if (back !== d.back) { d.back = back; d.unit.textContent = back ? 'reverse' : 'km/h'; }
    }
    const left = row && Math.ceil(row[0].fuel); if (row && left !== this.left) { this.left = left; const part = row[0].fuel / row[0].tankful; this.tank.querySelector('i').style.setProperty('--v', part.toFixed(3)); this.tank.querySelector('em').textContent = `${left} L`; this.tank.classList.toggle('low', part < 0.15); this.tank.setAttribute('aria-label', `Fuel: ${left} litres`); }
    const now = row && row.map(shapeOf).join() + row.indexOf(chosen); if (now === this.shown) return;
    this.shown = now; this.button.hidden = !row; if (!row) return;
    // Where each one is behind the truck when the row stands straight.
    const at = [0]; row.slice(1).forEach((t, i) => at.push(at[i] + t.hook(row[i]).at - t.model.bar));
    const ends = row.map((v, i) => at[i] + (v.model.mid ?? 0) - v.model.hl), nose = row[0].tool?.header ? 3.7 : 3, long = nose - Math.min(...ends) + 0.2;
    this.svg.setAttribute('viewBox', `${-nose} 0 ${long.toFixed(2)} ${FLOOR}`); this.svg.style.aspectRatio = `${long} / ${FLOOR}`; this.svg.style.width = `${Math.round(long * 11)}px`;
    this.svg.replaceChildren(...row.map((v, i) => {
      const { shapes, wheels } = SHAPES[shapeOf(v)], g = el('g', v === chosen ? { class: 'on' } : {}), x = z => (-(z + at[i])).toFixed(2);
      g.append(...shapes.map(s => el('polygon', { points: s.map(([z, y]) => `${x(z)},${(FLOOR - y).toFixed(2)}`).join(' ') })), ...wheels.map(w => w.length ? w : [w, 0.4]).map(([z, r]) => el('circle', { cx: x(z), cy: FLOOR - r - 0.05, r }))); return g;
    }));
    const same = row.filter(v => v.model.name === chosen.model.name), name = chosen.model.name.replace(/^./, l => l.toUpperCase()) + (same.length > 1 ? ` ${same.indexOf(chosen) + 1}` : '');
    this.name.textContent = name; this.button.classList.toggle('alone', row.length < 2); this.button.setAttribute('aria-label', `Selected: ${name}`);
  }
}
