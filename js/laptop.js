// The screen of the laptop, in front of the player while they hold it open with both hands. The game goes on behind it. Opening and closing, and what its programs do, is in main.js.
const $ = id => document.getElementById(id);

export class Laptop {
  /** onClose, onBack: called when those buttons are pressed. programs: [{ name, about(), icon, go }], about: a line below its name, icon: the path of a picture of 24 by 24. */
  constructor({ onClose, onBack, programs }) {
    this.open = false; this.box = $('laptop'); this.shown = ''; this.programs = programs; this.within = false;
    const find = s => this.box.querySelector(s); this.parts = { time: find('.time'), day: find('.day'), money: find('.money'), back: find('.back'), desk: find('.desk'), run: find('.run'), note: find('.note') };
    find('.close').addEventListener('click', onClose); this.parts.back.addEventListener('click', onBack);
    this.abouts = programs.map(({ name, icon, go }, i) => {
      const b = document.createElement('button'), about = document.createElement('small'), label = document.createElement('span'), key = document.createElement('b'); b.type = 'button';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('fill-rule', 'evenodd'); path.setAttribute('d', icon); svg.append(path);
      key.className = 'key'; key.textContent = i + 1; label.append(key, name); b.append(svg, label, about); b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', go); find('.programs').append(b); return about;
    });
  }
  show() { this.open = true; this.say(''); this.run(null); this.box.classList.remove('off'); this.update(); }
  hide() { this.open = false; this.box.classList.add('off'); }
  /** Shows the window of a program, an element of the page, or the desktop again with null. */
  run(menu) {
    const { desk, run, back } = this.parts; this.within = !!menu; desk.hidden = !!menu; run.hidden = back.hidden = !menu;
    if (menu) { this.say(''); this.guest = { menu, home: menu.parentNode, next: menu.nextSibling }; run.append(menu); } else if (this.guest) { const { menu, home, next } = this.guest; home.insertBefore(menu, next); this.guest = null; }
  }
  /** A line on the desktop. */
  say(text) { this.parts.note.textContent = text; }
  /** The time, the day and the money, as they stand at the top of the picture, and what the programs have to tell. */
  update() {
    const now = ['time', 'day', 'money'].map(id => $(id).textContent), abouts = this.programs.map(p => p.about()), key = [...now, ...abouts].join('|'); if (key === this.shown) return; this.shown = key;
    ['time', 'day', 'money'].forEach((k, i) => { this.parts[k].textContent = now[i]; }); this.abouts.forEach((el, i) => { el.textContent = abouts[i]; });
  }
}
