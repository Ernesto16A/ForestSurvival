// Keyboard, mouse and touch, turned into one small state object.
export function createInput(canvas) {
  const $ = id => document.getElementById(id), keys = new Set();
  const input = { active: false, lookX: 0, lookY: 0, zoom: 0, jump: false, use: false, hitch: false, tow: false, build: false, remove: false, click: 0, digit: 0, reload: false, view: false, stick: { x: 0, y: 0 }, onLock: null, mouse: false, using: false, right: false, hook: false, hover: false, menu: false, broken: false };      // broken: the mouse or the touch was lost while it was held, so nobody let go of it
  const stick = $('stick'), knob = stick.firstElementChild, jump = $('jump');
  const down = (...c) => c.some(k => keys.has(k)) ? 1 : 0;
  /** right: whether the right mouse button is down, hook: the same for the second touch button. Both turn null when the window loses the mouse. */
  let walk = null, look = null, last = null;

  input.move = () => {
    let x = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + input.stick.x;
    let y = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + input.stick.y;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y, run: !!down('ShiftLeft', 'ShiftRight') || Math.hypot(input.stick.x, input.stick.y) > 0.92 };
  };
  /** Whether the button that swings the axe is still held down. */
  input.pressing = () => input.mouse || input.using || keys.has('KeyE');
  /** Whether E, or its button on a phone, is still held down. */
  input.holding = () => input.using || keys.has('KeyE');
  input.takeUse = () => { const u = input.use; input.use = false; return u; };
  input.takeHitch = () => { const h = input.hitch; input.hitch = false; return h; };
  input.takeTow = () => { const t = input.tow; input.tow = false; return t; };
  /** V: the next vehicle of the row is selected. */
  input.takePick = () => { const p = input.pick; input.pick = false; return p; };
  /** The pipes of a harvester that were asked for, comma for the crop and full stop for the seeds: 'grain', 'grist'. */
  input.pipes = []; input.takePipes = () => { const p = input.pipes; input.pipes = []; return p; };
  /** T, or its button on a phone: the player's own phone. */
  input.takePhone = () => { const t = input.phone; input.phone = false; return t; };
  input.takePack = () => { const b = input.pack; input.pack = false; return b; };
  input.takeReload = () => { const r = input.reload; input.reload = false; return r; };
  input.takeBuild = () => { const b = input.build; input.build = false; return b; };
  /** Mouse clicks and number keys, which only matter while building. click: 1 left, 2 right. */
  input.takeChoice = () => { const c = { click: input.click, digit: input.digit, remove: input.remove }; input.click = input.digit = 0; input.remove = false; return c; };
  /** C, or its button on a phone: down on the knees, or up again. */
  input.takeDuck = () => { const d = input.duck; input.duck = false; return d; };
  input.takeView = () => { const v = input.view; input.view = false; return v; };
  input.braking = () => keys.has('Space');
  input.takeJump = () => { const j = input.jump; input.jump = false; return j; };
  // Capturing the mouse is refused in some viewers. Hover look covers those: the cursor is hidden and
  // moving it turns the camera. The camera only ever turns while the mouse moves. Near the sides of the window a movement
  // outwards counts for more than one back inwards, so that going to and fro still gets you all the way round.
  let edge = 0;      // -1 while the free cursor is at the top of the window, 1 at the bottom: it can't go further there, but the view should
  const hover = on => { input.hover = on; last = null; edge = 0; canvas.style.cursor = on ? 'none' : ''; };
  let asked = 0, fresh = false, size = 0;      // when capture was last asked for; no movement seen since it began; how fast the mouse has been going
  // The plain way of capturing, not the one for the mouse's own movement (unadjustedMovement): with that one the pointer now and then got away on Windows while the browser still said it was held.
  const capture = () => { asked = performance.now(); try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* the error event says it too */ } };
  // A browser that has given the mouse before gives it again, but not in the first second or so after Esc. Then this asks again by itself, and when
  // it still gets nothing it hands the cursor back with the pause menu, instead of leaving the player with a hidden cursor that runs into the sides.
  let since = 0, given = false; try { given = localStorage.getItem('field-mouse') === 'given'; } catch { /* storage can be unavailable */ }
  const waiting = () => input.active && !input.menu && !input.locked && input.hover;
  // It doesn't rely on being told: some requests get no answer at all, and then the game went on with a cursor that stops at the top of the window.
  document.addEventListener('pointerlockerror', () => note('no'));
  setInterval(() => {
    if (!given || !waiting()) return;
    if (performance.now() - since > 2000) { note('refused'); hover(false); input.onLock?.(false); } else if (performance.now() - asked > 190) capture();
  }, 100);
  /** The mouse went away, with Esc or without the player asking for it: a browser tells nobody which. The game pauses at once either way. */
  let pressed = 0, stirred = 0, began = 0;      // began: when the mouse was given
  /** The browser says that the mouse is held, but it isn't: its place in the page changes, which it never does while it is held, it leaves the page, or the page has lost the keyboard. That pauses too. */
  let anchor = null, astray = 0, away = 0;
  const slipped = why => { if (!input.active || !input.locked || input.menu) return; note('slipped', why, performance.now() - stirred); anchor = null; input.onLock?.(false); };
  const watch = e => {
    if (!input.locked || !input.active || e.pointerType === 'touch') return; stirred = performance.now(); if (!anchor) { anchor = { x: e.clientX, y: e.clientY }; astray = 0; return; }
    if (Math.abs(e.clientX - anchor.x) + Math.abs(e.clientY - anchor.y) < 4) astray = 0; else if (++astray > 2) slipped(1);
  };
  document.addEventListener('mouseleave', () => { if (performance.now() - began > 300) slipped(2); });
  setInterval(() => { if (!input.locked || !input.active || document.hasFocus()) away = 0; else if (++away > 2) slipped(3); }, 100);
  addEventListener('keyup', e => { if (e.code === 'Escape') note('esc'); });
  const lost = () => { note('free', performance.now() - pressed, document.hasFocus() ? 1 : 0, performance.now() - stirred); hover(false); input.onLock?.(false); };
  /** Before the game goes on from the pause menu: asks for the mouse until it is given, and only then calls then(true). Browsers refuse for a second or so after Esc. After 3 s it gives up, with then(false).
   *  A browser that never gave the mouse is not waited for. */
  let claim = null;
  input.claim = then => { if (claim) return; if (!given || input.locked) return then(true); const start = performance.now(); capture(); claim = { then, timer: setInterval(() => { if (performance.now() - start > 3000) { input.unclaim(); note('refused'); then(false); } else if (performance.now() - asked > 190) capture(); }, 50) }; };
  input.unclaim = () => { if (claim) clearInterval(claim.timer); claim = null; };
  for (const kind of ['keydown', 'mousedown']) addEventListener(kind, () => { pressed = performance.now(); }, true);
  input.lock = () => { since = performance.now(); hover(true); capture(); };
  /** While the mouse isn't captured: goes on looking up or down when the cursor is at that side of the window. */
  input.push = dt => { if (edge && waiting()) input.lookY += edge * 700 * dt; };
  /** Browsers refuse capture for a second after Esc. Asks again on the next key or click, until it is given. */
  const retry = () => { if (waiting() && performance.now() - asked > 400) capture(); };
  /** Browsers on Windows now and then report a false jump: far more than the mouse was moving a moment before, often followed by one
   *  the other way. So a report that is much bigger than the last one waits for the next, a few milliseconds. It counts in full when that one
   *  goes on in the same way, as in a true flick, only as far as that one when it is much smaller, and not at all when it goes elsewhere. */
  let held = null, seen = 0;
  /** What no hand does: pixels per millisecond, and how many milliseconds a report may be late. Real flicks in a player's log reach about 13. */
  const FASTEST = 18, LATE = 8;
  /** The biggest report since the last frame, for the log: { x, y, gap: ms since the one before, n: how many reports }. */
  input.most = null;
  const turnBy = (x, y) => { input.lookX += x; input.lookY += y; };
  function moved(x, y, at) {
    const step = Math.hypot(x, y); if (!step) return;
    const gap = Math.max(0, at - seen); if (gap > 120) { size = 0; held = null; } seen = at;
    if (step > FASTEST * (Math.min(gap, 100) + LATE)) { note('spike', x, y, gap, performance.now() - began); return; }      // far more than the time since the last report allows: left out, whatever comes next
    input.most = { ...(input.most && input.most.step >= step ? input.most : { x, y, gap, step }), n: (input.most?.n ?? 0) + 1 };
    const before = held; held = null;
    if (before) {
      const same = x * before.x + y * before.y > 0.7 * step * before.step;
      if (same && step < before.step * 3 + 15) { const part = step > before.step * 0.45 ? 1 : step / before.step; turnBy(before.x * part, before.y * part); turnBy(x, y); size = step; fresh = false; return; }
      if (same) size = before.step; else note('jump', before.x, before.y);
    }
    if (step > (fresh ? 20 : Math.max(25, size * 1.8 + 15))) { held = { x, y, step }; fresh = false; return; }
    fresh = false; size = step; turnBy(x, y);
  }
  /** The last odd things that happened to the mouse and the picture, kept with the saved game, to find out why the camera skips. */
  input.odd = [];
  const note = input.note = (what, ...numbers) => { input.odd.push([Math.round(performance.now() / 100) / 10, what, ...numbers.map(n => Math.round(n * 100) / 100)]); if (input.odd.length > 90) input.odd.shift(); };

  /** Gives the cursor back while a menu is open in the middle of play, and takes it again after. The camera holds still meanwhile. */
  let leaving = false;
  input.cursor = on => {
    if (input.menu === on) return;
    note(on ? 'menu' : 'closed'); input.menu = on; input.lookX = input.lookY = input.click = 0;
    if (!on) return input.lock();
    hover(false); if (document.pointerLockElement) { leaving = true; document.exitPointerLock(); }
  };

  /** Let go of the mouse and forget anything held down, for when a menu opens. */
  input.release = () => {
    input.broken = true; input.unclaim(); input.menu = input.mouse = input.using = false; input.right = input.hook = null; hover(false); keys.clear(); input.jump = input.use = input.hitch = input.tow = input.pick = input.view = input.build = input.pack = input.phone = input.reload = input.remove = input.duck = false; input.click = input.digit = 0; input.pipes = []; input.lookX = input.lookY = input.zoom = 0;
    walk = look = null; input.stick = { x: 0, y: 0 }; stick.hidden = true;
    if (document.pointerLockElement) document.exitPointerLock();
  };

  addEventListener('keydown', e => {
    if (!input.active || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyC' && !e.repeat) input.duck = true;
    if (/^(Key[WASD]|Arrow|Space|Shift)/.test(e.code)) e.preventDefault();
    if (!e.repeat && e.code !== 'Escape' && e.code !== 'KeyP') retry();
    if (e.code === 'Space' && !e.repeat) input.jump = true;
    if (e.code === 'KeyE' && !e.repeat) input.use = true;
    if (e.code === 'KeyF' && !e.repeat) input.hitch = true;
    if (e.code === 'KeyQ' && !e.repeat) input.tow = true;
    if (e.code === 'KeyT' && !e.repeat) input.phone = true;
    if (e.code === 'KeyR' && !e.repeat) input.reload = true;
    if (e.code === 'KeyV' && !e.repeat) input.pick = true;
    if (e.code === 'KeyB' && !e.repeat) input.build = true;
    if (e.code === 'KeyX' && !e.repeat) input.remove = true;
    if ((e.code === 'Comma' || e.key === ',') && !e.repeat) input.pipes.push('grain'); else if ((e.code === 'Period' || e.key === '.') && !e.repeat) input.pipes.push('grist');
    if (/^Digit\d$/.test(e.code)) input.digit = +e.code[5] || 10;      // 0 is the tenth
    keys.add(e.code);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { input.broken = true; keys.clear(); input.jump = input.mouse = input.using = false; input.right = input.hook = null; last = null; fresh = true; if (!input.active) return; note('blur'); if (given && !input.menu) input.onLock?.(false); });      // something else has the keyboard now, and may have the mouse
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas && input.menu) { leaving = true; document.exitPointerLock(); return; }      // it came late: a menu has opened since it was asked for
    input.locked = document.pointerLockElement === canvas; if (input.locked && !given) { given = true; try { localStorage.setItem('field-mouse', 'given'); } catch { /* same */ } }
    if (leaving && !input.locked) {      // let go on purpose, for a menu
      leaving = false; if (input.active && !input.menu && !input.hover) { note('again'); input.lock(); }      // and that menu is closed by now: taken back
      return;
    }
    fresh = input.locked; held = null; if (!input.locked && input.active && given) return lost();
    if (claim && input.locked) { const { then } = claim; input.unclaim(); then(true); } else if (input.locked && !input.active) { leaving = true; document.exitPointerLock(); return; }      // it came after the player went elsewhere in the pause menu
    began = performance.now(); anchor = null; note(input.locked ? 'captured' : 'free'); hover(false); input.onLock?.(input.locked);
  });

  canvas.addEventListener('pointerdown', e => {
    if (!input.active) return;
    canvas.focus({ preventScroll: true });
    if (e.pointerType === 'touch') {
      canvas.setPointerCapture(e.pointerId);
      if (e.clientX < innerWidth / 2 && !walk) {
        walk = { id: e.pointerId, x: e.clientX, y: e.clientY };
        stick.hidden = false; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; knob.style.transform = '';
      } else look ??= { id: e.pointerId, x: e.clientX, y: e.clientY };
    } else if (input.menu) {
      input.click = 2; input.beside = e.button;                // beside the menu: close it
    } else if (!input.locked) {
      input.lock();
    }
  });
  const outward = (d, at, size) => { if (given) return d; const side = at / size * 2 - 1; return d * (d * side > 0 ? 1 + 2.5 * Math.max(0, (Math.abs(side) - 0.5) / 0.5) : 1); };
  canvas.addEventListener('pointermove', e => {
    if (!input.active) return; watch(e); if (!input.active) return;
    if (input.locked) {
      const all = e.getCoalescedEvents?.() ?? [];
      for (const m of all.length ? all : [e]) moved(m.movementX, m.movementY, m.timeStamp);
      return;
    }
    if (e.pointerType !== 'touch') {
      if (!input.hover || input.menu) return;
      if (last) moved(outward(e.clientX - last.x, e.clientX, innerWidth), outward(e.clientY - last.y, e.clientY, innerHeight), e.timeStamp);
      last = { x: e.clientX, y: e.clientY }; edge = e.clientY < 3 ? -1 : e.clientY > innerHeight - 4 ? 1 : 0;
      return;
    }
    if (walk?.id === e.pointerId) {
      let x = (e.clientX - walk.x) / 52, y = (e.clientY - walk.y) / 52; const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      input.stick = { x, y: -y }; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`;
    } else if (look?.id === e.pointerId) {
      input.lookX += (e.clientX - look.x) * 2.2; input.lookY += (e.clientY - look.y) * 2.2; look.x = e.clientX; look.y = e.clientY;
    }
  });
  const release = e => {
    if (walk?.id === e.pointerId) { walk = null; input.stick = { x: 0, y: 0 }; stick.hidden = true; }
    if (look?.id === e.pointerId) look = null;
  };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', e => { last = null; if (input.hover && e.pointerType !== 'touch') edge = e.clientY <= 3 ? -1 : e.clientY >= innerHeight - 4 ? 1 : 0; });
  canvas.addEventListener('wheel', e => { if (input.active) { e.preventDefault(); input.zoom += Math.sign(e.deltaY); } }, { passive: false });
  // Middle click switches the view. Stopping the default keeps the browser's own scrolling from starting.
  canvas.addEventListener('mousedown', e => { if (e.button === 1) { e.preventDefault(); if (input.active) input.view = true; } else if (input.active && (input.locked || input.hover)) input.click = e.button ? 2 : 1; });
  canvas.addEventListener('mousedown', e => { if (input.active && (input.locked || input.hover)) { if (!e.button) { input.mouse = true; input.broken = false; } if (e.button === 2) input.right = true; } });
  addEventListener('mouseup', e => { if (!e.button) input.mouse = false; if (e.button === 2 && input.right) input.right = false; });
  let hookId = null;
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, e => { if (e.pointerType === 'touch') { if (input.using && end === 'pointercancel') input.broken = true; input.using = false; } if (e.pointerId === hookId) { if (input.hook) input.hook = end === 'pointerup' ? false : null; hookId = null; } });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  jump.addEventListener('pointerdown', e => { e.preventDefault(); input.jump = true; });
  $('hitch').addEventListener('pointerdown', e => { e.preventDefault(); input.hitch = input.hook = true; hookId = e.pointerId; });
  $('use').addEventListener('pointerdown', e => { e.preventDefault(); input.use = input.using = true; input.broken = false; });
  $('eyes').addEventListener('pointerdown', e => { e.preventDefault(); input.view = true; });
  for (const [id, key] of [['crop', 'grain'], ['seed', 'grist']]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); input.pipes.push(key); });
  $('bag').addEventListener('pointerdown', e => { e.preventDefault(); input.pack = true; });
  $('belt').addEventListener('pointerdown', e => { const key = e.target.closest('button')?.dataset.key; if (!key) return; e.preventDefault(); if (key === 'R') input.reload = true; else input.digit = +key; });
  $('duck').addEventListener('pointerdown', e => { e.preventDefault(); input.duck = true; });
  $('call').addEventListener('pointerdown', e => { e.preventDefault(); input.phone = true; });
  $('build').addEventListener('pointerdown', e => { e.preventDefault(); input.build = true; });
  return input;
}
