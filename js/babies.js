// How animals get babies. Chickens get theirs from eggs, see chickens.js. A grown one that isn't hungry can have berries, and then it is ready for a baby. When two that are ready
// stand close together, one of them has a baby a day later. It stays with its mother and grows up by itself in three days, and faster when it eats.
import * as THREE from 'three';

/** How many game minutes until a baby is there and until it is grown up, and how close together the two have to be. */
export const WAIT = 1440, GROWN = 4320, CLOSE = 8, SOONER = 720;      // SOONER: how much earlier it is grown up for every day that it eats
const HEART = (() => {
  const s = new THREE.Shape(); s.moveTo(0, -0.12); s.bezierCurveTo(-0.2, 0.02, -0.12, 0.17, 0, 0.07); s.bezierCurveTo(0.12, 0.17, 0.2, 0.02, 0, -0.12); const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -0.02); return g;
})(), PINK = new THREE.MeshLambertMaterial({ color: '#e8607a', emissive: '#7a1f33', flatShading: true });
export const heartModel = () => new THREE.Mesh(HEART, PINK);

/** Whether one could have those berries now. */
export const breeds = (kit, s) => !kit.hatches && !s.keen && s.due === null && !s.hungry && !kit.young?.(s) && (kit.grownUp?.(s) ?? true);
/** The one that is ready too and close enough, with no fence in between. */
const partner = (kit, s) => kit.list.find(o => o !== s && o.keen && Math.hypot(o.x - s.x, o.z - s.z) < CLOSE && !kit.pens?.crosses(s, o));
/** It has had its berries. Gives what to say. */
export function court(kit, s) { s.keen = true; s.start = 1; return partner(kit, s) ? `These two get a ${kit.cub} in a day` : `It is ready for a ${kit.cub}. Give another one close by berries too`; }
/** What there is to know about it, or nothing. */
export const news = (kit, s, minutes) => s.due !== null ? `A ${kit.cub} in ${Math.max(1, Math.ceil((s.due - minutes) / 60))} h` : s.keen ? `Ready for a ${kit.cub}. It needs another ready one close by` : '';
/** Every frame, for all the animals of one kind. */
export function tend(kit, minutes, dt) {
  for (const s of [...kit.list]) {
    if (kit.young?.(s) && minutes - s.born >= GROWN) { kit.mature(s); continue; }
    if (s.due !== null && minutes >= s.due) { s.due = null; kit.bear(s); kit.announce?.(kit.cub); }
    if (s.keen) { const o = partner(kit, s); if (o) { s.keen = o.keen = false; s.due = minutes + WAIT; } }
    if (s.keen && !s.heart) { s.heart = heartModel(); s.group.add(s.heart); } if (!s.keen && s.heart) { s.group.remove(s.heart); s.heart = null; }
    if (s.heart) { s.beat = (s.beat ?? 0) + dt; s.heart.rotation.y = s.beat * 1.6; s.heart.position.y = kit.tall + Math.sin(s.beat * 2.5) * 0.04; }
  }
}
/** A free place beside the mother. */
export function beside(kit, m, blocked) { for (const d of [0.75, -0.75, 1.1, -1.1]) { const p = { x: m.x + Math.cos(m.turn) * d * kit.broad, z: m.z - Math.sin(m.turn) * d * kit.broad }; if (!kit.pens?.crosses(m, p) && !blocked(p)) return p; } return { x: m.x, z: m.z }; }
