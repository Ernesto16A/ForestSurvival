// How far the player has been from the place where their game began. The end game uses it: its monument will stand further out in the same direction.
/** born: where the game began, at: the furthest place, saved with the game. */
export class Frontier {
  /** saved: { x, z } or nothing in a new game or an older one. known: places where the player must have been, for those. */
  reset(born, saved, known = []) { this.born = born; this.at = saved ? { x: saved.x, z: saved.z } : { x: born.x, z: born.z }; if (!saved) for (const p of known) this.update(p); }
  /** Metres from the start to a place. */
  far(p = this.at) { return Math.hypot(p.x - this.born.x, p.z - this.born.z); }
  update(p) { if (this.far(p) > this.far()) this.at = { x: p.x, z: p.z }; }
  /** A place that lies some metres further out than the furthest one, seen from the start. ahead: which way when the player never went anywhere. */
  beyond(more, ahead = 0) { const d = this.far(), dx = d > 1 ? (this.at.x - this.born.x) / d : Math.sin(ahead), dz = d > 1 ? (this.at.z - this.born.z) / d : Math.cos(ahead); return { x: this.at.x + dx * more, z: this.at.z + dz * more }; }
  save() { return { x: Math.round(this.at.x * 10) / 10, z: Math.round(this.at.z * 10) / 10 }; }
}
