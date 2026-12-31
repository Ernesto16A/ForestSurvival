// Marks for finding wild animals: a ring with the distance on each one, that shows through the trees, and on the closest dens whose animals have not appeared yet. Off unless a command /show switches it on.
import { AREA } from './deer.js';
import { badge, label } from './owls.js';

const LOOKS = 7, PAUSE = 10, DENS = 3, NEAR = 120;      // how many areas across are looked at, one every so many frames; how many dens show; further ones are drawn this close, in the same direction
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const stateOf = (kit, s) => s.herd.mode === 'flee' ? 'flies' : s.herd.prey || s.herd.rage || s.herd.warns > 0 || ['warn', 'charge'].includes(s.herd.mode) ? 'angry' : s.lie > 0.5 ? 'sleeps' : 'awake';

export class Marks {
  /** kit: bears, foxes or wolves. word: what one is called. nameOf(key): a word for a den. */
  constructor(scene, kit, word, nameOf = () => word + ' den') { Object.assign(this, { scene, kit, word, nameOf, on: false, list: [], turn: 0 }); }
  drop() { const m = this.list.pop(); this.scene.remove(m); m.material.map.dispose(); m.material.dispose(); }
  update(who) {
    if (!this.on) { while (this.list.length) this.drop(); return; }
    const { kit } = this, i = Math.floor(who.x / AREA), j = Math.floor(who.z / AREA), k = this.turn = (this.turn + 1) % (LOOKS * LOOKS * PAUSE), half = LOOKS >> 1;
    if (k % PAUSE === 0) { const n = k / PAUSE, a = i + n % LOOKS - half, b = j + Math.floor(n / LOOKS) - half, key = a + ',' + b; if (kit.lives(key)) kit.home(key, a, b); }
    const all = kit.list.map(s => ({ x: s.x, z: s.z, y: s.group.position.y + 1.2, state: stateOf(kit, s), word: s.tame ? 'tame ' : kit.mild?.(s.herd.key) ? 'white ' : this.word + ' ' }));
    all.push(...[...kit.dens].filter(([key, d]) => d && kit.lives(key) && !kit.herds.some(h => h.key === key)).map(([key, d]) => ({ ...d.rest, y: 1.2, state: 'den', word: this.nameOf(key) + ' ' })).sort((a, b) => apart(a, who) - apart(b, who)).slice(0, DENS));
    while (this.list.length > all.length) this.drop(); while (this.list.length < all.length) { const m = badge(); this.list.push(m); this.scene.add(m); }
    all.forEach((o, n) => { const off = apart(o, who), near = Math.min(1, NEAR / Math.max(off, 1)), m = this.list[n]; m.position.set(who.x + (o.x - who.x) * near, 1.6 + (o.y - 1.6) * near, who.z + (o.z - who.z) * near); label(m, `${o.word}${Math.round(off)} m`, o.state); });
  }
}
