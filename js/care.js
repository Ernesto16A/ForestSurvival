// What animals need every day. All of them drink once a day, in the afternoon: from three o'clock they walk to a trough with water, and one that
// hasn't had any by six dies. Pigs, chickens, horses and babies also eat once a day, from the morning on. Only a horse dies without that.

/** At which minute of the day they get thirsty, die without water, and get hungry, how many litres each drinks, and how far away they notice water. */
export const DRINKS = 15 * 60, DRIES = 18 * 60, EATS = 8 * 60, LITRES = 10, SMELLS = 20;
const DAY = 1440;
/** How often a time of day has gone by. */
export const days = (minutes, hour) => Math.floor((minutes - hour) / DAY);
export const thirsty = (kit, s) => s.drank !== null && days(kit.minutes, DRINKS) > days(s.drank, DRINKS);
/** Whether six o'clock has gone by since it had to drink. */
const dried = (minutes, s) => s.drank < days(minutes, DRIES) * DAY + DRINKS;
/** Whether one that dies without food needs some. */
export const starving = (kit, s) => !!kit.starves && !!s.hungry;
/** When it would die, in words. */
export const until = (minutes, hour) => `${(minutes % DAY + DAY) % DAY >= hour ? 'tomorrow' : 'today'} at ${hour / 60}:00`;
/** What it lacks, in words, or nothing. */
export const lacks = (kit, s) => [thirsty(kit, s) && `It is thirsty. Without water it dies ${until(kit.minutes, DRIES)}`, starving(kit, s) && `It is hungry. Without a carrot it dies ${until(kit.minutes, EATS)}`].filter(Boolean).join('. ');
/** Every frame, first of all. One whose time is up still gets what it can reach, for when the clock has jumped. The others die: kit.mourn is called with a list of { s, of }. */
export function care(kit, minutes) {
  kit.minutes = minutes; const loaded = kit.loaded; kit.loaded = false; const gone = [], free = s => p => !kit.pens?.crosses(s, p) || !!kit.housed?.(s, p);
  for (const s of kit.list) {
    if (s.drank === null || s.drank > minutes) s.drank = minutes; if (s.fed !== null && s.fed > minutes || s.fed === null && kit.starves) s.fed = minutes;      // new here, or the clock was turned back
    if (kit.daily(s)) s.hungry = s.fed === null || days(minutes, EATS) > days(s.fed, EATS);
    if (loaded && dried(minutes, s)) s.drank = minutes;      // from a save of before this rule
    if (dried(minutes, s)) { const w = kit.water?.spring(s, SMELLS, free(s)); if (w && kit.water.sip(w.it, LITRES)) s.drank = minutes; else { gone.push({ s, of: 'thirst' }); continue; } }
    if (kit.starves && days(minutes, EATS) - days(s.fed, EATS) > 1) { const w = kit.food?.near(s, SMELLS, free(s)); if (w && kit.food.eat(w.it)) kit.feed(s); else gone.push({ s, of: 'hunger' }); }
  }
  if (gone.length) kit.mourn?.(gone);
}
