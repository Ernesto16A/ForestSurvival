// What keeps the player alive: health, water and food, each from 0 to 10. The rules follow CoalHaul.
const FULL = 10, LASTS = 72;                // hours that full water or food lasts: 3 game days
const HURT = 0.5, HEAL = 0.5;               // health per hour: lost to thirst or hunger, gained when well fed
const KEYS = ['health', 'water', 'food'], $ = id => document.getElementById(id);

export class Needs {
  constructor(saved) { this.reset(saved); }
  /** The player begins healthy, but hungry and thirsty. */
  reset({ health = FULL, water = 5, food = 5 } = {}) { Object.assign(this, { health, water, food }); this.cause = null; this.sore = 0; this.shown = ''; }

  /** hours: game hours since the last call. */
  update(hours) {
    const keep = v => Math.min(FULL, Math.max(0, v));
    this.water = keep(this.water - hours * FULL / LASTS); this.food = keep(this.food - hours * FULL / LASTS);
    const dry = !this.water, hungry = !this.food;
    let change = 0;
    if (dry || hungry) change -= HURT;
    if (!change && this.water >= FULL * 0.75 && this.food >= FULL * 0.75 && this.health < FULL) change = HEAL;
    this.health = keep(this.health + change * hours);
    this.sore = Math.max(0, this.sore - hours * 60); this.cause = dry ? 'thirst' : hungry ? 'hunger' : null;
    this.warning = dry ? 'You need water now' : hungry ? 'You are starving' : this.water < 2 ? 'Thirsty' : this.food < 2 ? 'Hungry' : '';
  }
  /** A drink from the well, or a whole bottle, which fills up completely. */
  drink(much = 2) { this.water = Math.min(FULL, this.water + much); }
  eat(food, water = 0) { this.food = Math.min(FULL, this.food + food); this.water = Math.min(FULL, this.water + water); }
  /** A blow of an animal. sore: for how many seconds the edge of the screen is red. */
  wound(much) { this.health = Math.max(0, this.health - much); this.sore = 0.8; }
  /** Medicine: half of the whole bar. */
  heal(much = FULL / 2) { this.health = Math.min(FULL, this.health + much); }
  /** After passing out: half of everything. */
  revive() { this.health = this.water = this.food = FULL / 2; this.cause = null; this.sore = 0; }

  show() {
    const now = KEYS.map(k => Math.ceil(this[k] * 10)).join() + this.warning + (this.sore > 0);
    if (now === this.shown) return;
    this.shown = now;
    for (const k of KEYS) {
      const bar = $(k), v = this[k] / FULL;
      bar.style.setProperty('--v', v); bar.setAttribute('aria-valuenow', Math.round(v * 100)); bar.classList.toggle('low', v <= 0.2);
    }
    $('warning').textContent = this.warning; $('warning').hidden = !this.warning;
    $('hurt').classList.toggle('off', !this.cause && !this.sore);
  }
  save() { const { health, water, food } = this; return { health, water, food }; }
}
