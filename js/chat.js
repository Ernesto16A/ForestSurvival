// The chat: Enter opens a line to type in, and what was said stays above it for a while. A line that starts with a slash is a command.
const STAY = 8, KEEP = 40, SHOWN = 8;      // STAY: how many seconds a line can be read after the chat is closed. KEEP: how many typed lines the up key remembers. SHOWN: how many lines there are

export class Chat {
  /** commands: { name: { use, run } }. use: an example of it. run(rest) gives the answer. onOpen(open): the cursor comes free, or goes back to the game. */
  constructor(box, { commands, onOpen }) {
    Object.assign(this, { box, commands, onOpen, open: false, said: [], at: 0 }); this.log = box.querySelector('.log'); this.line = box.querySelector('input'); this.form = box.querySelector('form');
    // What is typed here stays here. Letting go of a key still counts for the game, so that nobody walks on for ever.
    this.line.addEventListener('keydown', e => {
      e.stopPropagation(); if (e.isComposing) return;
      if (e.code === 'Escape') { e.preventDefault(); this.close(); }
      if (e.key === 'Enter') { e.preventDefault(); this.enter(); }
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { e.preventDefault(); this.at = Math.max(0, Math.min(this.said.length, this.at + (e.code === 'ArrowUp' ? -1 : 1))); this.line.value = this.said[this.at] ?? ''; }
    });
    this.form.addEventListener('submit', e => { e.preventDefault(); this.enter(); });
    this.line.addEventListener('blur', () => setTimeout(() => { if (this.open && document.activeElement !== this.line) this.close(); }));      // a click beside it only closes it
  }
  /** Keeps the panel above other things in its corner, whenever one of them shows up, grows or goes. */
  above(others) {
    const look = new ResizeObserver(() => { const tops = others.filter(e => e.offsetHeight).map(e => e.getBoundingClientRect()).map(r => innerHeight - r.top + 8); this.box.style.setProperty('--low', `${Math.max(16, ...tops)}px`); });
    for (const e of [...others, document.documentElement]) look.observe(e);
  }
  show() {
    if (this.open) return; this.open = true; this.at = this.said.length; this.line.value = ''; this.form.hidden = false; this.box.classList.add('open'); this.onOpen(true); this.line.focus({ preventScroll: true });
  }
  /** quiet: the game goes to its own menu, so nothing is given back. */
  close(quiet = false) {
    if (!this.open) return; this.open = false; this.form.hidden = true; this.box.classList.remove('open'); this.line.blur(); if (!quiet) this.onOpen(false);
  }
  enter() {
    const text = this.line.value.trim(); this.close(); if (!text) return;
    if (this.said.at(-1) !== text) this.said.push(text); if (this.said.length > KEEP) this.said.shift();
    this.add(text, 'you'); if (text[0] === '/') this.add(this.answer(text), 'game');
  }
  answer(text) {
    const [name, ...rest] = text.slice(1).split(/\s+/), command = Object.hasOwn(this.commands, name.toLowerCase()) ? this.commands[name.toLowerCase()] : null;
    return command ? command.run(rest.join(' ')) ?? `Use it like this: ${command.use}` : `There is no such command. You can use ${Object.values(this.commands).map(c => c.use).join(' or ')}`;
  }
  /** Adds a line. who: 'you' or 'game'. */
  add(text, who) {
    const p = document.createElement('p'); p.className = who; p.textContent = text; this.log.append(p); while (this.log.children.length > SHOWN) this.log.firstChild.remove();
    setTimeout(() => p.classList.add('old'), STAY * 1000);
  }
}
