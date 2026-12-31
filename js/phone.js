// The screen of the player's own phone, at the side of the picture, so that the road stays in sight. Taking it out, putting it away and who has one is in main.js.
const $ = id => document.getElementById(id), make = (tag, text, name) => { const e = document.createElement(tag); if (text) e.textContent = text; if (name) e.className = name; return e; };

export class Phone {
  /** ask: { mail(): [{ name, text, time, fresh }], read(): they were looked at, light(): whether the flashlight is on, flash(): switches it, contacts(): [{ name, does, due, able, pay }], due: what they are owed, able: whether the money is enough for some of it, unlisted(): what those without a phone are owed, payAll(), euro(n), weather(): { now, days: [[day, text]] }, bank(): { about, late, lines, pays: [{ name, off, go }], small }, count(): how many phones are the player's, most, seated(): whether they sit in or on something, logOff(), away(to) }, to: 'back' where it came from, 'pocket' or 'hand'. */
  constructor(ask) {
    this.ask = ask; this.open = false; this.app = null; this.shown = null; this.box = $('phone'); const find = s => this.box.querySelector(s); this.page = find('.page'); this.head = find('.name'); this.clock = find('.now');
    this.home = find('.home'); this.home.addEventListener('click', () => { if (!this.back()) ask.away('back'); }); this.stow = find('.pocket'); this.stow.addEventListener('click', () => ask.away('pocket')); this.keep = find('.keep'); this.keep.addEventListener('click', () => ask.away('hand'));
    this.box.addEventListener('mousedown', e => e.preventDefault()); this.box.addEventListener('contextmenu', e => { e.preventDefault(); ask.away('hand'); });
  }
  show() { this.open = true; this.lit = null; this.start(null); this.box.classList.remove('off'); }
  hide() { this.open = false; this.box.classList.add('off'); }
  /** Opens an app: 'messages', 'contacts', 'settings', 'bank', or null for the first page. The flashlight has no page, it only goes on or off. */
  start(app) {
    this.app = app; this.shown = null; this.page.scrollTop = 0; this.head.textContent = app ? { messages: 'Messages', contacts: 'Contacts', settings: 'Settings', bank: 'Bank', weather: 'Weather' }[app] : 'Your phone'; this.home.lastChild.textContent = app ? 'Back' : 'Close';
    if (app === 'settings') this.settings(); this.update();
  }
  /** One step back. Gives whether there was one. */
  back() { if (!this.app) return false; this.start(null); return true; }
  /** A number key on the first page. */
  press(n) { if (!this.app && n >= 1 && n <= 6) this.tap(['messages', 'contacts', 'light', 'settings', 'bank', 'weather'][n - 1]); }
  tap(app) { if (app !== 'light') this.start(app); else { this.ask.flash(); this.update(); } }
  settings() {
    const n = this.ask.count(), seated = this.ask.seated(), off = make('button', 'Log off', 'log'); off.type = 'button'; off.disabled = seated; off.addEventListener('click', () => this.ask.logOff());
    this.page.replaceChildren(make('p', 'You are logged in on this phone.'), make('p', `${n} of ${this.ask.most} phones are yours.`), off, make('p', seated ? 'Get out first to log off.' : 'After that it is like a new phone. You can hand it to a worker.', 'small'));
  }
  /** The workers with a phone, and buttons to pay those who are owed something. */
  people(all, owed) {
    const { euro } = this.ask, others = this.ask.unlisted(), button = (text, name, able, go) => { const b = make('button', text, name); b.type = 'button'; b.disabled = !able; b.addEventListener('click', () => { go(); this.update(); }); return b; };
    const list = all.map(({ name, does, due, able, pay }) => { const row = make('div', '', 'contact'); row.append(make('i', name[0]), make('b', name), make('span', does)); if (due) row.append(button(`Pay ${euro(due)}`, 'wage', able, pay)); return row; });
    if (all.filter(c => c.due).length > 1) list.unshift(button(`Pay everyone: ${euro(owed)}`, 'log pay', all.some(c => c.due && c.able), () => this.ask.payAll()));
    if (others) list.push(make('p', `You owe ${euro(others)} to workers without a phone. Pay them with their contract.`, 'small')); return list;
  }
  /** The bank: what is owed, and buttons to pay. */
  account({ lines, pays, small }) {
    const key = JSON.stringify([lines, pays, small]); if (key === this.shown) return; this.shown = key;
    this.page.replaceChildren(...lines.map(l => make('p', l)), ...pays.map(({ name, off, go }) => { const b = make('button', name, 'log pay'); b.type = 'button'; b.disabled = off; b.addEventListener('click', () => { go(); this.update(); }); return b; }), ...(small ? [make('p', small, 'small')] : []));
  }
  update() {
    const time = $('time').textContent; if (this.clock.textContent !== time) this.clock.textContent = time; if (this.app === 'settings') return;
    const lit = this.ask.light(); if (this.lit !== lit) { this.lit = lit; this.box.classList.toggle('lit', lit); this.stow.lastChild.textContent = lit ? ' Look around' : ' Pocket'; this.keep.hidden = lit || this.ask.seated(); }
    const sky = this.ask.weather(); if (this.app === 'weather') { const key = JSON.stringify(sky); if (key === this.shown) return; this.shown = key; return this.page.replaceChildren(...sky.days.map(([day, text]) => { const row = make('div', '', 'mail'); row.append(make('b', day), make('p', text)); return row; })); }
    const bank = this.ask.bank(); if (this.app === 'bank') return this.account(bank);
    const { euro } = this.ask, all = this.ask.contacts(), owed = all.reduce((sum, c) => sum + c.due, 0), mail = this.ask.mail(), key = this.app === 'messages' ? mail.map(m => m.name + m.text).join('|') : this.app ? all.map(c => c.name + c.does + c.due + c.able).join('|') + this.ask.unlisted() : `home${[all.length, owed, mail.length, mail.filter(m => m.fresh).length, lit, this.ask.seated(), bank.about, sky.now]}`; if (key === this.shown) return; this.shown = key;
    if (this.app === 'messages') { this.ask.read(); return this.page.replaceChildren(...(mail.length ? mail.map(({ name, text, time, fresh }) => { const row = make('div', '', fresh ? 'mail fresh' : 'mail'); row.append(make('b', name), make('small', time), make('p', text)); return row; }) : [make('p', 'No messages. Workers with a phone write to you when something keeps them from their work, or soon will.')])); }
    if (this.app === 'contacts') return this.page.replaceChildren(...(all.length ? this.people(all, owed) : [make('p', 'No contacts yet. Hand a phone to a worker, and they show up here.')]));
    this.page.replaceChildren(...[['messages', 'Messages', mail.some(m => m.fresh) ? `${mail.filter(m => m.fresh).length} new` : mail.length ? `${mail.length}` : 'none'], ['contacts', 'Contacts', owed ? `you owe ${euro(owed)}` : all.length ? `${all.length} worker${all.length > 1 ? 's' : ''}` : 'nobody yet'], ['light', 'Flashlight', this.ask.seated() ? 'not in here' : lit ? 'on' : 'off'], ['settings', 'Settings', 'log off'], ['bank', 'Bank', bank.about], ['weather', 'Weather', sky.now]].map(([app, name, about], i) => { const b = make('button', '', app === 'light' && lit || app === 'bank' && bank.late || app === 'messages' && mail.some(m => m.fresh) ? 'app on' : 'app'); b.type = 'button'; b.disabled = app === 'light' && this.ask.seated(); b.append(make('b', String(i + 1), 'key'), make('span', name), make('small', about)); b.addEventListener('click', () => this.tap(app)); return b; }));
  }
}
