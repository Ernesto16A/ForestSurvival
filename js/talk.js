// What workers say when the player talks to them: what keeps them from their work, or else what they are doing. It only tells, the work
// itself is on the contract beside the front door.
import { DINNER, FROM, LATE, OWED, REST, UNTIL, UP, WORK } from './workers.js';
import { JOBS, doesOf, gathered } from './jobs.js';
import { KINDS as MINES, MINE, mineTool, rockOf } from './mines.js';
import { baseOf, isMass, leftOf, nameOf, namesOf } from './items.js';

const WORN = 0.15;      // how much is left of a tool when someone starts to worry about it
const ING = { cooks: 'cooking', farms: 'farming', harvests: 'harvesting', replants: 'replanting', loosens: 'loosening', shears: 'shearing', brings: 'bringing', carries: 'carrying', cuts: 'cutting', digs: 'digging', does: 'doing', fells: 'felling', fetches: 'fetching', gathers: 'gathering', gets: 'getting', looks: 'looking', mines: 'mining', picks: 'picking', plants: 'planting', puts: 'putting', runs: 'running', takes: 'taking', watches: 'watching', saws: 'sawing', supplies: 'supplying', turns: 'turning', waits: 'waiting' };
/** 'fells trees and cuts them' as 'felling trees and cutting them'. */
const doing = text => text.replace(/^\w+|(?<= and )\w+/g, word => ING[word] ?? word), capital = text => text.replace(/^./, c => c.toUpperCase());
const a = tool => (tool === 'axe' ? 'an ' : 'a ') + tool, some = (n, kind) => `${n} ${nameOf(kind)}${n === 1 ? '' : 's'}`, list = all => all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : all[0];
const closest = (all, p) => all.reduce((a, b) => !a || Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a, null);

/** What is wrong at a mine, or how much its rock still has. Gives [what is wrong, what is good to know]. */
function atMine(jobs, w, kind, time, why) {
  if (kind === 'any') {
    const { mines, belts } = jobs, fit = mines.list.filter(m => mineTool(m.kind) === 'pickaxe'), done = fit.filter(m => mines.done(m)), open = done.filter(m => m.stock), free = open.filter(m => !(m.belt && belts.full(m.belt))), first = done.reduce((a, b) => a && mines.next(a) <= mines.next(b) ? a : b, null);
    if (!done.length) { const site = closest(fit, w.bed); return site ? atMine(jobs, w, site.kind, time, why) : ['There is no mine yet.']; }
    if (!open.length) return [done.length === 1 ? atMine(jobs, w, first.kind, time, why)[0] : `Every mine is empty. The ${MINES[first.kind].name.toLowerCase()} is full again first, at ${time(mines.next(first))}${mines.tomorrow(first) ? ' tomorrow' : ''}.`];
    if (!free.length) return [open.length < done.length ? 'Every mine is empty or has a full conveyor belt. I can go on when someone empties a silo.' : 'The conveyor belts at all mines are full. I can go on when someone empties a silo.'];
    return why ? [`${capital(why)}.`] : [null, `I can mine at ${free.length === 1 ? 'one mine' : `${free.length} mines`} right now. I start with the closest one that has something left.`];
  }
  const { mines } = jobs, { name, what } = MINES[kind], the = `the ${name.toLowerCase()}`, all = mines.list.filter(m => m.kind === kind), open = all.filter(m => mines.done(m)), m = closest(open.filter(m => m.stock && !(m.belt && jobs.belts.full(m.belt))), w.bed) ?? closest(open.filter(m => m.stock), w.bed) ?? open.reduce((a, b) => a && mines.next(a) <= mines.next(b) ? a : b, null);
  if (!m) { const site = closest(all, w.bed); return [site ? `${capital(the)} isn't finished. It still needs ${list(Object.keys(MINE).filter(k => site[k] < MINE[k]).map(k => some(MINE[k] - site[k], k)))}.` : `There is no ${name.toLowerCase()} yet.`]; }
  if (!m.stock) return [`The ${rockOf(kind)} at ${the} is empty. It is full again at ${time(mines.next(m))}${mines.tomorrow(m) ? ' tomorrow' : ''}.`];
  if (m.belt && jobs.belts.full(m.belt)) return [`The conveyor belt at ${the} is full. I can go on when someone empties the silo.`];
  if (why) return [`${capital(why)}.`];
  return [null, `There ${m.stock === 1 ? 'is' : 'are'} ${m.stock} of ${mines.most(m)} left in the ${rockOf(kind)}. ${m.belt ? 'The conveyor belt takes it to the silo.' : `The ${what.toLowerCase()} stays on the ground there. Someone who gathers things can pick it up.`}`];
}
/** What is wrong in the factory someone works in, or null. */
function atFactory(workers, w) {
  const { halls } = workers, h = w.hall ?? workers.places(w.bed)[0]; if (!h) return `${workers.idle(w.bed)}.`;
  if (w.task || w.hands || workers.next(h, w.job)) return null; if (w.job === 'clear') return 'There is nothing to put away in the factory right now.'; if (h.work.some(o => o.jobs.length)) return null;
  const out = []; h.plan.machines.forEach((m, k) => {
    const r = workers.recipe(h, k), lacks = r && halls.lacks(h, k, r).map(([kind]) => isMass(kind) ? nameOf(kind) : namesOf(kind)); if (!r) out.push(`Nobody has chosen what the ${m.name} makes.`); else out.push(lacks.length ? `The ${m.name} is out of ${list(lacks)}.` : `The ${m.name} has no room for what it makes.`);
  });
  return out.slice(0, 2).join(' ') || null;
}
/** Why a job can't go on, in the words of jobs.js, or null. Before nine and after five it is tried out on a copy, so that it is known before the next day. */
function reason(jobs, w, on) {
  if (w.where === 'field') return null; if (on) return w.why; if (w.job === 'wood' || w.where !== 'porch' && !(w.where === 'home' && w.bed.trailer)) return null;      // looking for a tree takes many frames
  const as = { ...w, claim: [], hands: null, tool: null, why: null }; jobs[w.job](as); return as.why;
}
/** Why someone can't do their work, or null, and something else worth knowing. */
function trouble(workers, w, time, on) {
  const { jobs } = workers, job = JOBS[w.job]; if (WORK[w.job]) return [atFactory(workers, w)]; const { tool } = job;
  if (tool && baseOf(w.tool?.kind) !== tool && !jobs.toolAt(w.bed, tool) && !jobs.laid(w)) return [jobs.racksOf(w.bed).length ? `There is no ${tool} on the rack at home. I can't work without one.` : `There is no tool rack at home. I need one with ${a(tool)} on it.`];
  if (w.job === 'stock') { const no = jobs.missing(w); if (no.length) return [no.map(t => `${capital(t)}.`).join(' ')]; }
  const why = reason(jobs, w, on); return job.mine ? atMine(jobs, w, job.mine, time, why) : [why ? `${capital(why)}.` : null];
}
/** What someone says about food, or null when there is enough of it. */
function hunger(workers, w, minutes, time) {
  const where = w.seat ? 'in the restaurant' : w.bed.trailer ? 'in the crate on the drawbar' : 'on the floor inside or in a crate by the front door', day = Math.floor(minutes / 1440), wait = w.hunger + REST + 1 - day;
  if (w.hunger >= 0) return `I had nothing to eat after my work, so I can't go on. ${wait > 0 ? `In ${wait === 1 ? 'one day' : `${wait} days`} I need breakfast first` : `I need breakfast first`}, between ${time(UP)} and ${time(FROM)}. Please put food ${where}.`;
  if (!w.job || workers.feeds(w)) return null; if (w.day > w.fed && w.late === w.day) return `There is nothing to eat ${w.seat ? 'in the restaurant' : 'at home'}. I did overtime and need breakfast before ${time(FROM)}, or I can't work for ${REST} days. Please put food ${where}.`; return w.day > w.fed && !workers.shift(minutes, w) ? `There is nothing to eat ${w.seat ? 'in the restaurant' : 'at home'}. I need dinner before ${time(DINNER)}, or I can't work for ${REST} days. Please put food ${where}.` : `There is no food for my next dinner ${w.seat || w.bed.trailer ? where : 'at home'} yet${w.seat || w.bed.trailer ? '' : `. Please put it ${where}`}.`;
}
/** What is critical for someone's work: why they stay put, or soon will. What passes by itself, such as an empty mine, isn't. Gives [what it is about, the sentence] for each. */
export function critical(workers, w, minutes, time) {
  if (w.coming) return []; const { problem } = workers.homeOf(w.bed), out = [], day = Math.floor(minutes / 1440), on = workers.shift(minutes, w), tool = JOBS[w.job]?.tool; if (problem) return [['home', `I can't work like this. ${problem}.`]]; if (!w.job) return out;
  if (!workers.willing(w, minutes)) out.push(['pay', `I stopped working. You owe me €${workers.due(w)}.`]); else if (w.owed >= OWED) out.push(['last', `This is my last day without pay. You owe me €${workers.due(w)}.`]);
  if (w.hunger >= 0) { const wait = w.hunger + REST + 1 - day, soon = wait <= 0 || wait === 1 && minutes % 1440 >= UNTIL; if (!soon || !workers.feeds(w)) out.push([soon ? `breakfast${day + wait}` : 'missed', hunger(workers, w, minutes, time)]); }
  else if (w.day > w.fed && !workers.feeds(w)) out.push(['food', hunger(workers, w, minutes, time)]);
  if (tool && baseOf(w.tool?.kind) !== tool && !workers.jobs.toolAt(w.bed, tool) && !workers.jobs.laid(w)) out.push(['tool', trouble(workers, w, time, on)[0]]);
  else if (tool) { const best = w.tool ?? workers.jobs.toolAt(w.bed, tool)?.it, spare = workers.jobs.racksOf(w.bed).flatMap(r => r.load).some(it => it !== best && baseOf(it.kind) === tool); if (best && leftOf(best.kind, best.wear) < WORN && !spare) out.push(['worn', `My ${nameOf(best.kind)} is almost broken, and there is no other one on the rack.`]); }
  if (on && !out.some(([key]) => key !== 'food' && key !== 'last' && key !== 'worn')) { const [no] = trouble(workers, w, time, on); if (no && !/full again|ripe yet|every mine is empty\.|to pick up|put away|no blueprints|enough|nothing to do|no animals|someone else brings|someone else cooks/i.test(no)) out.push(['work', no]); }
  return out;
}
/** The sentences someone says. minutes: the time, time(minutes): how it is written. */
export function talk(workers, w, minutes, time) {
  const { jobs } = workers, home = workers.homeOf(w.bed), due = workers.due(w), on = workers.shift(minutes, w), more = workers.overtime(w, minutes), job = JOBS[w.job]; if (w.coming) return "I'm on my way to your house."; if (home.problem) return `I can't work like this. ${home.problem}.`;
  if (w.held) return w.where === 'home' ? 'I am inside. You can drive now, and I stay in here until you unhitch the trailer.' : 'I am going inside, so that you can drive.';
  if (!w.job) return `I have no work${due ? `, and you owe me €${due}` : ''}. Write something on my contract beside the front door.`;
  if (!workers.willing(w, minutes)) return `I stopped working. You owe me €${due}. You can pay me at the contract beside the front door.`;
  if (w.fright > minutes) return w.scare === 'the thunderstorm' ? `I stay at home until the thunderstorm is over. I go out again at ${time(w.fright)}.` : `I saw ${w.scare} and ran home. I go out again at ${time(w.fright)}.`;
  const fare = hunger(workers, w, minutes, time); if (fare && w.hunger >= 0) return `${fare}${due ? ` You owe me €${due}.` : ''}`;
  const [no, know] = trouble(workers, w, time, on), kinds = w.job === 'gather' && w.items, does = kinds ? `gathering ${list(kinds.map(gathered))}` : doing(job ? doesOf(w) : WORK[w.job]), out = [];
  if (no) out.push(no); else if (w.where === 'field') out.push(`I'm ${doing(w.say ?? doesOf(w))}.`); else if (w.where === 'hall') out.push(w.task ? `I'm carrying ${nameOf(w.task.kind)}${w.task.kind === 'iron' ? '' : 's'} in the factory.` : 'All is well in the factory. The machines are running.'); else if (on) out.push(`I'm about to start with ${does}.`);
  if (!on && w.where !== 'field') out.push(no ? `My job is ${does}, from ${time(FROM)} to ${time(more ? LATE : UNTIL)}.` : `Everything is ready for ${does}. I start at ${time(FROM)}.`); if (know) out.push(know);
  if (job?.tool && !no) {
    const best = w.tool ?? jobs.toolAt(w.bed, job.tool)?.it, spare = jobs.racksOf(w.bed).flatMap(r => r.load).filter(it => it !== best && baseOf(it.kind) === job.tool).length; if (best && leftOf(best.kind, best.wear) < WORN && !spare) out.push(`My ${nameOf(best.kind)} is almost broken, and there is no other one on the rack.`);
  }
  if (more && !no) out.push(on && minutes % 1440 >= UNTIL ? `I'm doing overtime until ${time(LATE)}.` : `I work until ${time(LATE)} ${workers.evening(minutes) > Math.floor(minutes / 1440) ? 'tomorrow' : 'today'}.`);
  if (fare) out.push(fare); if (due) out.push(`You owe me €${due}.`); return out.join(' ');
}
