// Keeps every game the player has started: a copy in this browser every few seconds, and one in the player's own storage on
// claude.ai, which other devices see too. A deleted game leaves a small { gone } mark, so that no other copy brings it back.
const KEY = 'forest-saves', OLD = 'forest-save', VERSION = 1;      // OLD: from when there was only one save
const plain = s => JSON.parse(JSON.stringify(s)), when = g => g?.gone ?? g?.savedAt ?? 0;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Trucks and trailers used to have sides that came off. Those that lie or are carried somewhere are a plank now. */
export const withoutSides = s => { const text = JSON.stringify(s ?? {}); return /"(truck|trailer|semi)(side|end)"/.test(text) ? JSON.parse(text.replace(/"(truck|trailer|semi)(side|end)"/g, '"plank"')) : s; };

/** On 29 December 2026 a click with a canister emptied the fuel tank of the refinery and the big tanker trailer in Ernest's city. Gives that fuel back, once, in that one game. */
export const refund = s => {
  if (!s || s.refunded || !(s.minutes > 138000)) return s; const h = s.halls?.find(h => h.unit === 'refinery' && Math.abs(h.x - 19) < 3 && Math.abs(h.z + 49) < 3); if (!h) return s;
  s = plain(s); const mine = s.halls.find(o => o.unit === 'refinery' && o.x === h.x && o.z === h.z), t = s.trailers?.find(t => t.kind === 'tanktrailer' && !t.liquid); mine.goods = [100, mine.goods?.[1] ?? 0, mine.goods?.[2] ?? 0]; if (t) t.liquid = ['fuel', 900]; return s;
};
/** The save if it can be used, or null. */
function check(s) {
  if (Number.isFinite(s?.gone)) return { gone: s.gone };
  if (!s || s.version !== VERSION || ![s.x, s.z, s.minutes, s.savedAt].every(Number.isFinite)) return null;
  return plain(s);
}
const games = {}, broken = {}, pending = new Set();
let playing = null, put = null, busy = false, seen = null;      // seen: what this tab last read or wrote in the browser
// Every game is turned into text once. With many games in the list, doing it for all of them at each save held up the picture.
const texts = new WeakMap(), textOf = g => { let t = texts.get(g); if (!t) texts.set(g, t = JSON.stringify(g)); return t; };

function merge(from) {
  for (const [id, g] of Object.entries(from ?? {})) { const s = check(g); if (s && when(s) > when(games[id])) games[id] = s; }
}
function read() {
  try { const text = localStorage.getItem(KEY); if (text === seen) return; const s = JSON.parse(text); seen = text; merge(s?.games); Object.assign(broken, s?.broken); } catch { /* damaged or unavailable: go on without */ }
}
function write() {
  read();                                                           // another tab may have saved since
  try { const text = `{"games":{${Object.entries(games).map(([id, g]) => JSON.stringify(id) + ':' + textOf(g)).join()}},"broken":${JSON.stringify(broken)}}`; localStorage.setItem(KEY, text); seen = text; localStorage.removeItem(OLD); return true; } catch { return false; }
}
try { merge({ first: JSON.parse(localStorage.getItem(OLD)) }); } catch { /* same */ }
read();

/** The games that can be loaded, the last played first. */
export const list = () => Object.entries(games).filter(([id, g]) => !g.gone && broken[id] !== g.savedAt).map(([id, g]) => ({ ...plain(g), id })).sort((a, b) => b.savedAt - a.savedAt);
/** Says which game is on screen, and when it was saved. */
export function play(id, at) { playing = id ? { id, at } : null; }
/** Saves a game and gives its id. cloud: also send it to claude.ai. kept is true when at least one copy could be kept. */
export function keep(id, state, cloud) {
  id ??= newId();
  games[id] = plain({ ...state, version: VERSION, savedAt: Date.now() });
  const here = write();
  if (cloud) { pending.add(id); send(); }
  return { id, kept: here || !!put };
}
export function erase(id) { games[id] = { gone: Date.now() }; write(); pending.add(id); send(); }
/** Hides a save that could not be opened. It is kept, and comes back when it is saved anew elsewhere. */
export function setAside(id) { if (games[id]) { broken[id] = games[id].savedAt; write(); } }
export const current = () => playing?.id;

async function send() {
  if (busy || !put) return;
  busy = true;
  for (const id of pending) {
    pending.delete(id);
    try { await put(id, plain(games[id])); }
    catch (e) { if (e?.code === 'unavailable') pending.add(id); else put = null; break; }
  }
  busy = false;
}
/** An answer from claude.ai itself, not from a copy that may be old. */
async function fresh(ref) {
  const snap = await ref.get();
  if (!snap.metadata?.fromCache) return snap;
  return new Promise((yes, no) => { const stop = ref.onSnapshot(s => { if (!s.metadata.fromCache) { yes(s); queueMicrotask(() => stop()); } }, no); });
}
/** Fetches the games kept on claude.ai. Nothing is written there before they have been seen. */
export async function connect() {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), me = await user?.id();
    if (!db || !me) return;
    const root = `data/users/${me}`, there = {}, theirs = {};
    for (const d of (await fresh(db.collection(`${root}/lists/games`))).docs) there[d.id] = theirs[d.id] = check(d.data());
    for (const [name, id] of [['save', 'first'], ['save-before', 'before']]) {
      if (there[id]) continue;
      const old = await fresh(db.doc(`${root}/${name}`)); if (old.exists) theirs[id] = check(old.data());
    }
    // The game being played went further on another device: keep that one as a game of its own.
    const other = playing && theirs[playing.id];
    if (other && !other.gone && other.savedAt > playing.at) { const copy = newId(); theirs[copy] = other; delete theirs[playing.id]; const rest = [...pending]; pending.clear(); for (const id of [copy, ...rest]) pending.add(id); }
    merge(theirs); write();
    for (const id in games) if (when(games[id]) > when(there[id])) pending.add(id);
    put = (id, g) => db.doc(`${root}/lists/games/${id}`).set(g);
    send();
  } catch { /* the copy in this browser goes on */ }
}
