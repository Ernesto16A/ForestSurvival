// The screen of the player's own phone, at the side of the picture, so that the road stays in sight. Taking it out, putting it away and who has one is in main.js.
const $ = id => document.getElementById(id), make = (tag, text, name) => { const e = document.createElement(tag); if (text) e.textContent = text; if (name) e.className = name; return e; };

export class Phone {
  /** ask: { mail(): [{ name, text, time, fresh }], read(): they were looked at, light(): whether the flashlight is on, flash(): switches it, contacts(): [{ name, does }], count(): how many phones are the player's, most, seated(): whether they sit in or on something, logOff(), away(to) }, to: 'back' where it came from, 'pocket' or 'hand'. */
  constructor(ask) {
    this.ask = ask; this.open = false; this.app = null; this.shown = null; this.box = $('phone'); const find = s => this.box.querySelector(s); this.page = find('.page'); this.head = find('.name'); this.clock = find('.now');
    this.home = find('.home'); this.home.addEventListener('click', () => { if (!this.back()) ask.away('back'); }); this.stow = find('.pocket'); this.stow.addEventListener('click', () => ask.away('pocket')); this.keep = find('.keep'); this.keep.addEventListener('click', () => ask.away('hand'));
    this.box.addEventListener('mousedown', e => e.preventDefault()); this.box.addEventListener('contextmenu', e => { e.preventDefault(); ask.away('hand'); });
  }
  show() { this.open = true; this.lit = null; this.start(null); this.box.classList.remove('off'); }
  hide() { this.open = false; this.box.classList.add('off'); }
  /** Opens an app: 'messages', 'contacts', 'settings', or null for the first page. The flashlight has no page, it only goes on or off. */
  start(app) {
    this.app = app; this.shown = null; this.page.scrollTop = 0; this.head.textContent = app ? { messages: 'Messages', contacts: 'Contacts', settings: 'Settings' }[app] : 'Your phone'; this.home.lastChild.textContent = app ? 'Back' : 'Close';
    if (app === 'settings') this.settings(); this.update();
  }
  /** One step back. Gives whether there was one. */
  back() { if (!this.app) return false; this.start(null); return true; }
  /** A number key on the first page. */
  press(n) { if (!this.app && n >= 1 && n <= 4) this.tap(['messages', 'contacts', 'light', 'settings'][n - 1]); }
  tap(app) { if (app !== 'light') this.start(app); else { this.ask.flash(); this.update(); } }
  settings() {
    const n = this.ask.count(), seated = this.ask.seated(), off = make('button', 'Log off', 'log'); off.type = 'button'; off.disabled = seated; off.addEventListener('click', () => this.ask.logOff());
    this.page.replaceChildren(make('p', 'You are logged in on this phone.'), make('p', `${n} of ${this.ask.most} phones are yours.`), off, make('p', seated ? 'Get out first to log off.' : 'After that it is like a new phone. You can hand it to a worker.', 'small'));
  }
  update() {
    const time = $('time').textContent; if (this.clock.textContent !== time) this.clock.textContent = time; if (this.app === 'settings') return;
    const lit = this.ask.light(); if (this.lit !== lit) { this.lit = lit; this.box.classList.toggle('lit', lit); this.stow.lastChild.textContent = lit ? ' Look around' : ' Pocket'; this.keep.hidden = lit || this.ask.seated(); }
    const all = this.ask.contacts(), mail = this.ask.mail(), key = this.app === 'messages' ? mail.map(m => m.name + m.text).join('|') : this.app ? all.map(c => c.name + c.does).join('|') : `home${[all.length, mail.length, mail.filter(m => m.fresh).length, lit, this.ask.seated()]}`; if (key === this.shown) return; this.shown = key;
    if (this.app === 'messages') { this.ask.read(); return this.page.replaceChildren(...(mail.length ? mail.map(({ name, text, time, fresh }) => { const row = make('div', '', fresh ? 'mail fresh' : 'mail'); row.append(make('b', name), make('small', time), make('p', text)); return row; }) : [make('p', 'No messages. Workers with a phone write to you when something keeps them from their work, or soon will.')])); }
    if (this.app === 'contacts') return this.page.replaceChildren(...(all.length ? all.map(({ name, does }) => { const row = make('div', '', 'contact'); row.append(make('i', name[0]), make('b', name), make('span', does)); return row; }) : [make('p', 'No contacts yet. Hand a phone to a worker, and they show up here.')]));
    this.page.replaceChildren(...[['messages', 'Messages', mail.some(m => m.fresh) ? `${mail.filter(m => m.fresh).length} new` : mail.length ? `${mail.length}` : 'none'], ['contacts', 'Contacts', all.length ? `${all.length} worker${all.length > 1 ? 's' : ''}` : 'nobody yet'], ['light', 'Flashlight', this.ask.seated() ? 'not in here' : lit ? 'on' : 'off'], ['settings', 'Settings', 'log off']].map(([app, name, about], i) => { const b = make('button', '', app === 'light' && lit || app === 'messages' && mail.some(m => m.fresh) ? 'app on' : 'app'); b.type = 'button'; b.disabled = app === 'light' && this.ask.seated(); b.append(make('b', String(i + 1), 'key'), make('span', name), make('small', about)); b.addEventListener('click', () => this.tap(app)); return b; }));
  }
}
