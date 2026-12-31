import * as THREE from 'three';
import { strike, strikes } from './exact.js';
import { bedUnder, createWorld, groundAt, inYard, obstaclesNear, onPad, setOpen, SPAWN, START, YARD } from './world.js';
import { FORKLIFT, HOODS, LOG_TRUCK, MODELS, PICKUP, secondOf, TANKER, TIPPER, TRACTOR, TRUCK } from './truck.js';
import { Forks } from './forklift.js';
import { Loaders } from './loaders.js';
import { Claws } from './claws.js';
import { SPRAYER, Sprayers } from './sprayer.js';
import { CULTIVATOR, DRILL, SEEDER, Seeders } from './seeders.js';
import { CORN_HEAD, HARVESTER, HEAD_RACK, HEAD_TRAILER, HEADERS, Harvesters, ROOT_HEAD, WHEAT_HEAD, wornName } from './harvester.js';
import { HOSE, Hoses } from './hoses.js';
import { ghostTruck, Trucks, WHOLE } from './trucks.js';
import { CLAW, HOME, LOADER, LOG_SEMI, RAMP_SEMI, SEMI_TRAILER, SHORT_LOG, SHORT_RAMP, SHORT_SEMI, SHORT_TANK, SHORT_TIP, SMALL_LOG, SMALL_TANK, SMALL_TIP, TANK_TRAILER, TIP_TRAILER, TRAILER, TRAILERS } from './trailer.js';
import { RowView } from './rowview.js';
import { seatAll } from './ramps.js';
import { drawWarehouse, Warehouses } from './warehouses.js';
import { drawGarage, Garages } from './garages.js';
import { Barns, drawBarn } from './barns.js';
import { ghostTrailer, Trailers, WHOLE_TRAILER } from './trailers.js';
import { BUNDLE, baseOf, beamCell, crateOf, crateRoom, footOf, inCrate, packed, unpacked, ghostItem, handItem, Items, nameOf, namesOf, LIQUIDS, BARREL, isBoth, isLoaded, isLong, isMass, isPart, isRowed, isEngine, ENGINES, isSnap, isTank, isTool, KINDS as ITEMS, leftOf, inBarrel, barrelOf, LITRES, DRINK, magOf } from './items.js';
import { Builder, lookSpot } from './build.js';
import { gridLines } from './grid.js';
import { regrid } from './pallets.js';
import { BLOCKED, Fires, GHOST, ghostFire, NEEDS } from './fires.js';
import { FURNACE, Furnaces, ghostFurnace, MELTS } from './furnaces.js';
import { Factories, PARTS as TRUCK_PARTS, RAW } from './factories.js';
import { Halls, OUTS, UNIT, UNITS, VAT } from './halls.js';
import { ghostSawmill, SAWMILL, SAWN, Sawmills } from './sawmills.js';
import { Marks } from './marks.js';
import { BASE, FENCES, ghostPart, Houses, KINDS as PARTS, nameOfPart, needsOfPart, STONES, ghostHome, BARNS, DINER, GARAGES, HALL, HOMES, needsOfHome, placeHome } from './houses.js';
import { isRear, FUEL_RACK, ghostWallRack, HANG, HOSE_RACK, PARTS_RACK, RACK, Racks } from './racks.js';
import { ghostTable, RECIPES, TABLE, Tables } from './tables.js';
import { CART, Carts, ghostCart, ghostWagon } from './carts.js';
import { HORSE_CART, SEAT } from './wagon.js';
import { HORSE_PRICE, HORSE_WORTH, horseModel, Horses } from './horses.js';
import { breeds, court, heartModel, news } from './babies.js';
import { Arrows, STAGES } from './arrows.js';
import { gunOf, Guns, isGun } from './guns.js';
import { FOAL_WORTH, Foals } from './foals.js';
import { CHICK_WORTH, CHICKEN_PRICE, CHICKEN_WORTH, chickenModel, Chickens, DRUMSTICKS, HATCHES, LAYS } from './chickens.js';
import { PIG_PRICE, pigMeat, pigModel, Pigs, pigWorth, SWILL } from './pigs.js';
import { LAMB_WORTH, MEAT, sheepModel, Sheep, SHEEP_PRICE, SHEEP_WORTH } from './sheep.js';
import { BED, Beds, ghostBed } from './beds.js';
import { EXTRA, LATE, PAY, WORK, Workers } from './workers.js';
import { Contracts, wording } from './contracts.js';
import { DESK, Desks, ghostDesk } from './desks.js';
import { Diners, drawDiner, FAR as WALKS, FITTINGS, ghostTable as ghostDinner, PLATES } from './diners.js';
import { critical, talk } from './talk.js';
import { doesOf, DROPS, gathered, GATHER, JOBS, Jobs, NEEDS as GOODS, SUPPLIES } from './jobs.js';
import { Chat } from './chat.js';
import { ghostPower, KINDS as POWERED, ONLY, Power, REACH as WIRE_REACH } from './power.js';
import { haze, LAMP } from './lamps.js';
import { Bag, PACK, placeIn } from './bag.js';
import { ghostWell, WELL, Wells } from './wells.js';
import { ghostTrough, LITRES_IN, PAIL, TROUGHS, Troughs } from './troughs.js';
import { days, DRIES, EATS, lacks, starving, thirsty as isThirsty, until } from './care.js';
import { isBulk } from './bulk.js';
import { BUNKER, Bunkers, ghostBunker, HOLDS } from './bunkers.js';
import { drawSilo, FULL, LONG, Silos, tilesOf } from './silos.js';
import { ghostDisplay, makeDisplay, makePicture } from './displays.js';
import { Belts } from './belts.js';
import { SHELTER, Shelters } from './shelters.js';
import { CART_PRICE, drawMarket, MARKET, Markets, ODDS, PRICES, TEN_LITRES, WARES } from './markets.js';
import { BLOWS as DIGS, ghostMine, KINDS as MINES, MINE, Mines, mineTool, rockOf } from './mines.js';
import { Trees } from './trees.js';
import { cropOf, CROPS, fieldModels, Fields, isRoot, loose } from './fields.js';
import { DEPTH, dirt, Planting, SEEDS } from './planting.js';
import { BERRIES, Bushes } from './bushes.js';
import { Mushrooms, SHROOMS } from './mushrooms.js';
import { Frontier } from './frontier.js';
import { STAGES as TIERS, Tower } from './tower.js';
import { Owls } from './owls.js';
import { Deer, NOISE, VENISON, deerModel } from './deer.js';
import { Foxes, foxModel } from './fox.js';
import { BEAR, Bears, bearModel } from './bear.js';
import { WOLF, Wolves, wolfModel } from './wolves.js';
import { Bank, DAYS, rate, SIZES, total } from './bank.js';
import { Needs } from './needs.js';
import { drawMine, GameMap } from './map.js';
import { Laptop } from './laptop.js';
import { CrewMap } from './crewmap.js';
import { Phone } from './phone.js';
import { drawPump, HALF } from './oil.js';
import { drawStation, STATION_HALF, STATION_TILES } from './station.js';
import { Player } from './player.js';
import { createInput } from './input.js';
import * as saves from './save.js';
import { settings, saveSettings, bindSettings } from './settings.js';
import { growl, howl, patter, thunder, tune } from './sound.js';
import { KINDS, Weather } from './weather.js';
import { weather as slippery } from './truck.js';

const LOOK = 0.0022, CHAPTER = 1, MORNING = 8 * 60;   // CHAPTER goes up when the opening changes, so that an older open page starts over
const $ = id => document.getElementById(id), canvas = $('view'), play = $('play');
const coarse = matchMedia('(hover:none) and (pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

function start(saved) {
  if (saved.chapter !== CHAPTER) saved = {};
  const reopened = !!saved.chapter;          // the page was replaced by a newer version while it was open
  if (!reopened) saved = saves.list()[0] ?? {};
  saved = saves.refund(saves.withoutSides(saved));
  let known = saved.savedAt ?? 0, gameId = saved.id ?? (known ? 'first' : null);      // when the game on screen was saved, 0 for a new one, and which one it is
  saves.play(gameId, known);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch { play.textContent = 'This browser has 3D graphics turned off'; return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  let ratio = Math.min(devicePixelRatio || 1, 1.5);
  let graphics = ''; try { const gl = renderer.getContext(), more = gl.getExtension('WEBGL_debug_renderer_info'); graphics = more ? String(gl.getParameter(more.UNMASKED_RENDERER_WEBGL)).slice(0, 90) : ''; } catch { /* only for finding out why a game is slow */ }

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1500);
  const world = createWorld(scene, { small: coarse, calm });
  /** Where a game began. Saves from before the start was moved don't say, and those began in the old clearing. */
  const bornIn = s => s.born ?? (s.x === undefined ? SPAWN : START), AHEAD = -2.761;      // AHEAD: which way a new game looks, into the clearing where a pond was
  /** Where nothing may grow on the old track. Games from when it was there keep clear what they had there. */
  const openIn = s => s.open ?? (s.x === undefined ? [] : [s, s.truck, ...(s.fires?.list ?? []), ...(s.tables ?? []), ...(s.shelters ?? []), ...(s.sawmills ?? []), ...(s.carts ?? []), ...(s.trucks ?? []), ...(s.trailers ?? []), ...(s.factories ?? []), ...(s.items?.loose ?? [])].filter(o => o).map(o => ({ x: Math.round(o.x), z: Math.round(o.z) })).filter((o, i, all) => all.findIndex(p => Math.hypot(p.x - o.x, p.z - o.z) < 2) === i));
  let open = openIn(saved); setOpen(open)
  let born = bornIn(saved); const utmost = new Frontier();      // utmost: the furthest place from there that the player reached
  const player = new Player(saved.x ?? SPAWN.x, saved.z ?? SPAWN.z), input = createInput(canvas);
  player.facing = saved.facing ?? AHEAD; scene.add(player.object);
  const items = new Items(scene, saved.items), bag = new Bag(items, player); items.quiver = () => bag.sheaf?.n ?? 0; bag.reset(saved.bag); player.hold(items.inHands);
  /** The egg of a chicken lies behind it. laid: when that was. Once someone has picked it up that is gone, and it won't hatch any more. */
  const layEgg = c => { const nest = barns.nest(c); if (nest) items.put({ kind: 'egg', x: nest.x, y: nest.y, z: nest.z, turn: c.turn }); else items.tumble('egg', 1, [-0.32, 0.32].map(d => ({ x: c.x + Math.sin(c.turn) * d, z: c.z + Math.cos(c.turn) * d, turn: c.turn })), 0.2); items.loose.at(-1).laid = Math.floor(minutes); };
  /** A time in words, in hours or in days and hours. */
  const stretch = m => { const h = Math.max(1, Math.ceil(m / 60)), d = Math.floor(h / 24); return d ? `${d} ${d === 1 ? 'day' : 'days'}${h % 24 ? ` and ${h % 24} h` : ''}` : `${h} h`; };
  /** Once every game minute: eggs that have been lying where they were laid for long enough. */
  let broodAt = null;
  function brood() {
    if (Math.floor(minutes) === broodAt) return; broodAt = Math.floor(minutes); const out = [];
    for (const it of items.loose) if (it.laid !== undefined) { if (it.laid > minutes) it.laid = broodAt; else if (minutes - it.laid >= HATCHES) out.push(it); }
    for (const it of out) { items.forget(it); chickens.hatch(barns.front(it) ?? it); } if (out.length) say(out.length === 1 ? 'A chick has hatched' : `${out.length} chicks have hatched`);
  }
  // The wheat that a hungry sheep finds, or what a chicken or a pig eats: on the ground, in a crate that stands there, in a trough, or in a heap.
  const foodOf = (kinds, is = it => kinds.includes(it.kind) || kinds.includes(inCrate(it.kind)?.kind)) => ({
    near: (s, far, free) => { let best = null; for (const it of items.loose) { const d = Math.hypot(it.x - s.x, it.z - s.z); if (d < far && is(it) && Math.abs(it.y - s.group.position.y) < 0.6 && free(it)) { far = d; best = it; } } for (const b of bunkers.list) { const d = Math.max(0, Math.hypot(b.x - s.x, b.z - s.z) - bunkers.wide(b)); if (b.pile && b.n && kinds.includes(b.kind) && d < far && free(b)) { far = d; best = b; } } const t = troughs.near(s, far, free, t => kinds.some(k => t.food[k])); if (t) return t; return best && best.pile ? { x: best.x, z: best.z, r: bunkers.wide(best), it: best } : best && { x: best.x, z: best.z, r: inCrate(best.kind) ? 0.35 : 0.05, it: best }; },
    eat: it => { if (troughs.list.includes(it)) return !!troughs.take(it, kinds); if (it.pile) return bunkers.list.includes(it) && kinds.includes(it.kind) && !!bunkers.take(it); if (!items.loose.includes(it) || !is(it)) return false; if (inCrate(it.kind)) { it.kind = unpacked(it.kind); items.stale = true; } else items.forget(it); return true; } });
  const shelters = new Shelters(scene, saved.shelters), tables = new Tables(scene, saved.tables), sawmills = new Sawmills(scene, saved.sawmills), houses = new Houses(scene, saved.houses), carts = new Carts(scene, saved.carts), horses = new Horses(scene, saved.horses, carts), foals = new Foals(scene, saved.foals, n => say(n === 1 ? 'A foal could not keep up. It waits where it is' : `${n} foals could not keep up. They wait where they are`), horses), sheep = new Sheep(scene, saved.sheep, n => say(n === 1 ? 'A sheep could not keep up. It waits where it is' : `${n} sheep could not keep up. They wait where they are`), foodOf(['wheat'])), chickens = new Chickens(scene, saved.chickens, n => say(n === 1 ? 'A chicken could not keep up. It waits where it is' : `${n} chickens could not keep up. They wait where they are`), foodOf(['corn']), layEgg), pigs = new Pigs(scene, saved.pigs, n => say(n === 1 ? 'A pig could not keep up. It waits where it is' : `${n} pigs could not keep up. They wait where they are`), foodOf(SWILL)), fields = new Fields(scene, saved.fields), trucks = new Trucks(scene, saved.trucks), trailers = new Trailers(scene, saved.trailers, trucks), racks = new Racks(scene, saved.racks, houses, carts, trucks, trailers), markets = new Markets(scene, saved.markets, houses), mines = new Mines(scene, saved.mines), silos = new Silos(scene, saved.silos, houses), belts = new Belts(scene, saved.belts, mines, silos), furnaces = new Furnaces(scene, saved.furnaces, calm, houses), factories = new Factories(scene, saved.factories, calm), halls = new Halls(scene, saved.halls, calm), wells = new Wells(scene, saved.wells), troughs = new Troughs(scene, saved.troughs), beds = new Beds(scene, saved.beds), desks = new Desks(scene, saved.desks), planting = new Planting(scene, saved.planting), trees = new Trees(scene, saved.trees);
  const tower = new Tower(scene, saved.tower, { calm }), owls = new Owls(scene, saved.owls), deer = new Deer(scene, saved.deer);
  const power = halls.power = new Power(scene, saved.power, { tower, calm, houses, halls, items, drop: (kind, at) => items.scatter(at.x, at.z, { [kind]: 1 }, 0) });
  const foxes = new Foxes(scene, saved.foxes, { items, chickens, houses, bright: (x, z, far, ago) => power.list.some(o => o.plan.light && !o.off && power.done(o) && Math.hypot(o.x - x, o.z - z) < far && (o.bright > 0.4 || !power.lamps.lacks(o))) || !!fires.glows(x, z, far, ago) });
  foxes.stole = kind => tellAll(kind === 'egg' ? 'A fox took an egg' : 'A fox took a chicken. It got out through an open gate or a gap'); foxes.dropped = (kind, at) => { if (Math.hypot(at.x - player.pos.x, at.z - player.pos.z) < 90) say(`The fox dropped the ${kind}`); };
  owls.dangers = () => [...foxes.feeds() ? foxes.list : [], ...wolves.feeds() ? wolves.list : []];
  Object.assign(halls, { houses, items });
  furnaces.items = items; furnaces.widen(items); items.floorAt = (p, from) => houses.floorAt(p, from); items.ceiling = (x, z, y) => houses.ceiling(x, z, y - 0.45);      // on a pile it may begin only just above
  const warehouses = new Warehouses(scene, houses, items, saved.warehouses); items.refuse = it => warehouses.refuse(it); items.marked = p => warehouses.berths(p);
  const garages = new Garages(scene, houses, saved.garages), barns = new Barns(scene, houses, troughs, chickens, items, saved.barns); barns.farm(fields);
  const forks = new Forks(scene, items, trucks, [trucks, trailers, carts], halls);
  const hoses = new Hoses(scene, saved.hoses, { calm, items, power, halls, trucks, wells, troughs: barns.outlets, tower, kits: [trucks, trailers, carts], drop: at => items.scatter(at.x, at.z, { hose: 1 }, 0) }); power.busy = (o, n) => hoses.busy(o, n);
  const fires = new Fires(scene, saved.fires, calm), bushes = new Bushes(scene, saved.bushes), mushrooms = new Mushrooms(scene, saved.mushrooms), needs = new Needs(saved.needs); planting.onBush = b => bushes.add(b);
  // truck: the one that is driven, or else the closest finished one.
  let truck = null;
  const bears = new Bears(scene, saved.bears, { bushes, walled: (a, b) => houses.crosses(a, b), minutes: () => minutes, hearth: (x, z, far) => fires.glows(x, z, far), tell: text => say(text), hit: much => { needs.wound(much); needs.by = 'The bear got you'; player.land = 1; }, growls: growl, sees: s => { for (const w of workers.list) if (w.where === 'field' && Math.hypot(w.body.pos.x - s.x, w.body.pos.z - s.z) < 24) workers.flee(w, minutes); } });
  const wolves = new Wolves(scene, saved.wolves, { items, houses, deer, bright: foxes.bright, tell: text => say(text), news: text => tellAll(text), sees: s => { for (const w of workers.list) if (w.where === 'field' && Math.hypot(w.body.pos.x - s.x, w.body.pos.z - s.z) < 24) workers.flee(w, minutes, 'wolves'); }, howls: howl, snarls: (far, side) => growl(far, side, 0.45), guarded: at => wolves.watches(at),
    warded: from => tellAll(`Your wolf kept ${from} away from your animals`), hit: much => { needs.wound(much); needs.by = 'The wolves got you'; player.land = 1; }, venison: at => { for (let i = 0; i < VENISON; i++) items.tumble('meat', 1, [0, 1, 2, 3].map(k => ({ x: at.x + Math.sin((i + k) * 1.57) * 0.4, z: at.z + Math.cos((i + k) * 1.57) * 0.4, turn: i + k })), 0.3); },
    prizes: () => [[sheep, 'sheep'], [pigs, 'pig'], [chickens, 'chicken']].flatMap(([kit, kind]) => kit.list.filter(s => !kit.young(s) && !s.comes).map(s => ({ s, kind }))),
    slay: ({ s, kind }, seen) => { const kit = kind === 'sheep' ? sheep : kind === 'pig' ? pigs : chickens; kit.remove(s); if (kind === 'chicken') pluck(s); else if (seen) carve(s, kind === 'pig' ? 1 : MEAT); tellAll(`Wolves killed ${kind === 'sheep' ? 'a sheep' : `a ${kind}`}${seen ? '' : kind === 'chicken' ? '. They got in through an open gate or a gap' : ' and ate it. They got in through an open gate or a gap'}`); } });
  foxes.guarded = at => wolves.watches(at); foxes.warded = wolves.warded;
  /** What wolves know of the player. lit: a light pole, a campfire or a tame wolf is close. bone: there is one in the hands. */
  const smelled = () => { const { x, z } = player.pos, know = spied(); return { ...know, driving: !!truck?.driver, bone: items.has(isBone), lit: !know.safe && wolves.feeds() && (foxes.bright(x, z, 14) || wolves.watches({ x, z }, 20)) }; }, isBone = kind => kind === 'bone';
  /** What a bear knows of the player. safe: it can't get at them. */
  const besideFire = know => { const fire = !!fires.glows(player.pos.x, player.pos.z, 10); return { ...know, fire, safe: know.safe || fire }; };      // a bear leaves somebody at a campfire alone
  /** Rings on wild animals, see marks.js. */
  const marks = { bears: new Marks(scene, bears, 'bear'), wolves: new Marks(scene, wolves, 'wolf', key => wolves.mild(key) ? 'white den' : 'pack den'), foxes: new Marks(scene, foxes, 'fox') };
  const findable = { owl: { many: 'Owls', get on() { return owls.marked; }, set on(v) { owls.marked = v; } }, wolf: { many: 'Wolves', of: marks.wolves }, bear: { many: 'Bears', of: marks.bears }, fox: { many: 'Foxes', of: marks.foxes } };
  /** The command /show: rings on one kind of animal, on or off. Without a name it lists them. */
  function show(rest) {
    const word = rest.trim().toLowerCase(), names = Object.keys(findable), name = names.find(n => word === n || word === findable[n].many.toLowerCase()), list = names.map(n => `/show ${n}${(findable[n].of ?? findable[n]).on ? ' (on)' : ''}`).join(', ');
    if (!name) return word ? `There is no ${word} to show. You can use ${list}` : `You can use ${list}`;
    const k = findable[name], m = k.of ?? k; m.on = !m.on; return m.on ? `${k.many} ${k.of ? 'and their dens ' : ''}show through the trees. The same again hides them` : `${k.many} are hidden by the trees again`;
  }
  const spied = () => ({ ...heard(), y: player.pos.y, safe: !!truck?.driver || !!out, side: s => { const dx = s.x - player.pos.x, dz = s.z - player.pos.z, l = Math.hypot(dx, dz) || 1; return (dx * Math.cos(view.yaw) - dz * Math.sin(view.yaw)) / l; } });
  /** Puts a finished truck in the world, with a trailer unless hitch is null. hitch: where the trailer is, left out for one behind the truck. */
  function addVehicles(at, hitch) {
    trucks.list.push(truck = trucks.make({ x: at.x, z: at.z, turn: at.heading, has: WHOLE, load: at.load })); trucks.settle();
    if (hitch === null) return; const t = trailers.make({ x: hitch?.x ?? at.x, z: hitch?.z ?? at.z, turn: hitch?.heading ?? at.heading, has: WHOLE_TRAILER }); trailers.list.push(t);
    if (hitch?.hitched ?? true) trailers.hitch(t, truck); else trailers.settle();
  }
  /** Puts back the vehicles and the cart that was being pulled. Older games had a truck standing on the track: it is gone, and its logs lie there on the ground. */
  function loadVehicles(s) {
    markets.pickSides(); truck = null;
    for (const { kind } of items.lost.splice(0)) items.tumble(kind, 1, [0, 1, -1, 2, -2, 3, -3, 4].map(k => player.facing + k * Math.PI / 4).map(a => ({ x: player.pos.x + Math.sin(a) * 1.3, z: player.pos.z + Math.cos(a) * 1.3, turn: a })), Math.max(0, player.pos.y) + 0.3);
    { const n = items.spare(); if (Object.keys(n).length) { items.scatter(player.pos.x + Math.sin(player.facing) * 1.3, player.pos.z + Math.cos(player.facing) * 1.3, n, Math.max(0, player.pos.y)); player.hold(items.inHands); } }
    // What has no place in the backpack any more lies beside the player.
    for (const { kind, n, wear } of bag.over.splice(0)) for (let i = 0; i < n; i++) { const a = player.facing + items.loose.length * 0.9; items.put({ kind, x: player.pos.x + Math.sin(a) * 1.2, z: player.pos.z + Math.cos(a) * 1.2, turn: a, y: Math.max(0, player.pos.y), ...(wear && { wear }) }); }
    if (s.items?.pack?.length) {      // there used to be a backpack: what was in it lies beside the player
      const n = {}; for (const kind of s.items.pack) n[kind] = (n[kind] ?? 0) + 1;
      items.scatter(player.pos.x + Math.sin(player.facing) * 1.3, player.pos.z + Math.cos(player.facing) * 1.3, n);
    }
    for (const b of s.bridges ?? []) {      // there used to be streams with bridges over them: what those were made of lies there on the ground, and so does what stood on them
      const own = it => { const dx = it.x - b.x, dz = it.z - b.z; return Math.abs(dx * Math.sin(b.turn) + dz * Math.cos(b.turn)) < 5.3 && Math.abs(dx * Math.cos(b.turn) - dz * Math.sin(b.turn)) < 1.7; };
      for (const it of items.loose) if (own(it) && it.y < 1.6) it.y = Math.max(0, it.y - 0.14);
      items.settle(); const x = b.x + Math.cos(b.turn) * 2.6, z = b.z - Math.sin(b.turn) * 2.6; items.scatter(x, z, { log: b.log ?? 0 }); items.scatter(x + Math.sin(b.turn) * 2, z + Math.cos(b.turn) * 2, { stick: b.stick ?? 0 }); items.settle();
    }
    if (s.truck) {
      const { x, z, load = 0 } = s.truck;
      for (let i = 0; i < 3; i++) items.scatter(x, z + (i - 1) * 2.6, { log: Math.floor((load + i) / 3) });
      if (s.driving) player.stand(x + 2.6, z, player.facing);
    }
    if (trucks.list[s.drives]?.done) enter(trucks.list[s.drives]);
    else if (carts.list[s.pulling] && !items.next) grab(carts.list[s.pulling]);
    else if (horses.list[s.riding] && !horses.list[s.riding].cart) getOn(horses.list[s.riding]);
  }

  const view = { yaw: saved.yaw ?? AHEAD + Math.PI, pitch: 0.24, dist: 5.2, zoom: 5.2, driveZoom: 9.5, menu: saved.playing ? 0 : 1, still: 0, boom: 5.2, side: 0, otherPitch: 0.05, pull: 0, hidden: 0 };
  /** Looking the same way and standing on the same floor as when the game was saved. */
  function sameView(s) {
    if (Number.isFinite(s.pitch)) { view.pitch = Math.max(-0.9, Math.min(1.25, s.pitch)); if (Number.isFinite(s.zoom)) view.dist = view.zoom = view.boom = s.zoom; }
    if (s.y > 0.2) player.pos.y = bedUnder(player.pos.x, player.pos.z, s.y) ? s.y : groundAt(player.pos.x, player.pos.z, s.y);
  }

  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), eye2 = new THREE.Vector3(), aim2 = new THREE.Vector3(), wish = new THREE.Vector3(), ahead = new THREE.Vector3();
  aim.copy(player.pos).y += 1.45;
  let time = 0, paused = false;
  // ---------- the clock ----------
  let minutes = saved.minutes ?? MORNING, shownMinute = -1;   // game minutes since midnight before the first day: one passes every real second
  const clock = $('clock'), clockTime = $('time'), clockDay = $('day'), two = n => String(n).padStart(2, '0');
  const timeText = m => two(Math.floor(m / 60) % 24) + ':' + two(Math.floor(m) % 60);
  function showClock() {
    const now = Math.floor(minutes); if (now === shownMinute) return;
    shownMinute = now; clockTime.textContent = timeText(now); clockDay.textContent = 'Day ' + (Math.floor(now / 1440) + 1);
  }

  // ---------- money ----------
  const START_MONEY = 0; let money = saved.money ?? START_MONEY, shownMoney = null;      // in whole euros
  function showMoney() { if (money === shownMoney) return; shownMoney = money; $('money').textContent = '€' + money.toLocaleString('en-US'); }

  function resize() {
    renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.fov = (camera.aspect < 1 ? 68 : 55) + (settings.firstPerson ? 13 : 0); camera.near = settings.firstPerson ? 0.04 : 0.1; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // ---------- first and third person ----------
  const head = new THREE.Vector3(); let headY = null, hurried = false;      // hurried: Shift was already down when the player crouched
  /** How close the player can come to an animal before it runs: { x, z, noise }. */
  const heard = () => { const v = truck?.driver ? Math.abs(truck.speed) : horses.ridden ? Math.abs(horses.ridden.v) : carts.pulled?.big ? Math.abs(carts.pulled.v) : player.speed; return { x: truck?.driver ? truck.pos.x : player.pos.x, z: truck?.driver ? truck.pos.z : player.pos.z, noise: truck?.driver ? v > 0.5 ? NOISE.drives : NOISE.parked : v > 3.6 ? NOISE.runs : player.sneaks ? v > 0.3 ? NOISE.sneaks : NOISE.crouched : v > 0.3 ? NOISE.walks : NOISE.still }; };
  /** With a cart, on a horse or in a vehicle the player has another view than on foot. Middle click changes the one that is on, and that is remembered. */
  const moving = () => !!(truck?.driver || carts.pulled || horses.ridden), kept = () => moving() ? 'rideFirst' : 'footFirst';
  function switchView() { settings[kept()] = !settings.firstPerson; saveSettings(); }
  function showView() {
    const first = settings[kept()]; if (first === settings.firstPerson) return;
    settings.firstPerson = first; headY = null;
    [view.pitch, view.otherPitch] = [view.otherPitch, view.pitch];     // each view keeps its own up and down angle
    view.boom = 1.1; resize();
  }
  /** Where the player's eyes are, with the bounce of the steps softened. */
  const head2 = head.clone();
  function eyes(dt) {
    const b = player.body, lean = b.chest.rotation.x;
    if (truck?.driver || aloft()) { headY = null; player.object.updateWorldMatrix(true, false); return player.object.localToWorld(head.set(0, 1.7, 0.1)); }
    const y = player.pos.y + (calm ? 1.7 - player.low * 0.42 : b.hips.position.y + 0.82 - player.low * 0.08), ahead = carts.pulled ? 0.2 : Math.min(0.22, 0.12 + Math.sin(lean) * 0.6), way = carts.pulled ? view.yaw + Math.PI : player.facing;   // never so far that the eyes end up in a tree
    headY = headY === null ? y : headY + (y - headY) * (1 - Math.exp(-16 * dt));
    return head.set(player.pos.x + Math.sin(way) * ahead, headY, player.pos.z + Math.cos(way) * ahead);
  }
  /** The view that a saved game begins with. */
  const viewOf = s => s.driving || s.pulling >= 0 || s.riding >= 0 ? settings.rideFirst : settings.footFirst;
  settings.firstPerson = viewOf(saved); resize();
  if (settings.firstPerson) [view.pitch, view.otherPitch] = [view.otherPitch, view.pitch];
  sameView(saved); aim.copy(player.pos).y += 1.45;

  // ---------- pulling a handcart ----------
  const slide = new THREE.Vector3(); let pullTime = 0, face = false;      // slide: what is left of the step to the shafts. face: the view turns with the player, who came to the cart in first person
  function grab(cart) {
    if (cart.big) return mount(cart);
    face = settings.firstPerson;
    const at = carts.hands(cart); slide.set(player.pos.x - at.x, 0, player.pos.z - at.z); if (slide.length() > 4) slide.set(0, 0, 0);
    carts.grab(cart); player.swinging = 0; pullTime = 0; player.pulling = true; player.hold({ L: null, R: null });
  }
  // ---------- on a horse ----------
  /** Whether the player sits on a horse or on a horse cart. */
  const aloft = () => !!horses.ridden || !!carts.pulled?.big;
  let rideTime = 0;
  function getOn(h) {
    horses.mount(h); rideTime = 0; player.swinging = 0; player.vel.set(0, 0, 0); player.hold({ L: null, R: null }); h.look.body.add(player.object); player.object.position.set(0, 0.7, 0.02); player.object.rotation.set(0, 0, 0);
    view.still = 9; if (settings.firstPerson) view.yaw = h.turn + Math.PI; astride(0, 0);
  }
  function astride(dt, turned) {
    const h = horses.ridden; player.pos.set(h.x, h.group.position.y, h.z); player.facing = h.turn;
    player.ride(dt, dt ? Math.max(-1, Math.min(1, turned / dt / 2)) : 0, settings.firstPerson ? 0 : Math.max(0, Math.min(1, (h.v - 5) / 6)));      // leaning forward, the shoulders would fill the view in first person
  }
  /** Off the horse, on a side that is free. */
  function getDown() {
    const h = horses.dismount(); scene.add(player.object); const at = (s, a) => ({ x: h.x + Math.cos(h.turn) * s + Math.sin(h.turn) * a, z: h.z - Math.sin(h.turn) * s + Math.cos(h.turn) * a });
    const spots = [[1, 0], [-1, 0], [1, -0.8], [-1, -0.8], [0, -1.7], [0, 1.9]].map(p => at(...p)), p = spots.find(p => !obstaclesNear(p.x, p.z).some(o => o.top > 0.5 && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.33)) ?? spots[0];
    player.stand(p.x, p.z, h.turn); player.hold(items.inHands); return h;
  }
  /** The keys and the prompt on a horse. */
  function onHorse(wantsUse, exits) {      // exits: F, or the first button on a phone
    const tapped = input.takeHitch(), cart = horses.handy(); input.takeBuild(); input.takeChoice(); builder.close(); stopPlacing(); $('build').hidden = true; items.mark(null);
    if (!input.active || out) return tell(null);
    if (cart && wantsUse) { horses.send(getDown(), cart); return tell(null); }
    if (exits || coarse && cart && tapped) { getDown(); return tell(null); }
    if (cart) tell('<b>E</b> Harness the horse <b>F</b> Get off', 'Harness', 'Get off');
    else {
      const { ridden } = horses, sell = markets.list.some(m => markets.done(m) && inYard(markets.yard(m), ridden.x, ridden.z)) ? 'Get off here to sell it at the market' : null;
      tell(rideTime < 7 || ridden.v < 0.2 || sell ? '<b>W A S D</b> Ride <b>Shift</b> Gallop <b>F</b> Get off' + (sell ? ` <span class="info">${sell}</span>` : '') : null, 'Get off', null, sell ?? undefined);
    }
  }

  /** Up on the seat of a horse cart, and down again beside it. */
  function mount(cart) {
    carts.grab(cart); player.swinging = 0; pullTime = 0; player.vel.set(0, 0, 0); player.hold({ L: null, R: null }); cart.body.add(player.object); player.object.position.set(0, SEAT.y, SEAT.z); player.object.rotation.set(0, 0, 0);
    view.still = 9; if (settings.firstPerson) view.yaw = cart.turn + cart.bend + Math.PI; seated(0);
  }
  function seated(dt) {
    const c = carts.pulled, x = c.x + Math.sin(c.turn) * SEAT.z, z = c.z + Math.cos(c.turn) * SEAT.z; player.pos.set(x, c.group.position.y, z); player.facing = c.turn; player.sit(dt, -c.bend * 0.6);
  }
  function driveCart(dt, m) {
    const c = carts.pulled, before = c.turn; pullTime += dt; carts.drive(dt, m); seated(dt); const turned = c.turn - before;
    if (settings.firstPerson) view.yaw += turned; else if (view.still > 1.2 && c.v > 0.6) { const d = c.turn + Math.PI - view.yaw; view.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-2.2 * dt)); }
  }
  function getOff() {
    const c = carts.pulled, at = (s, a) => ({ x: c.x + Math.cos(c.turn) * s + Math.sin(c.turn) * a, z: c.z - Math.sin(c.turn) * s + Math.cos(c.turn) * a }); carts.letGo(); scene.add(player.object);
    const spots = [[1.6, 1.6], [-1.6, 1.6], [1.6, 0], [-1.6, 0], [1.6, -1.4], [-1.6, -1.4], [0, -2.4]].map(p => at(...p)), p = spots.find(p => !obstaclesNear(p.x, p.z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.35)) ?? spots[0];
    player.stand(p.x, p.z, c.turn); player.hold(items.inHands);
  }
  function letGo() { if (carts.pulled.big) return getOff(); carts.letGo(); player.pulling = false; player.vel.set(0, 0, 0); player.hold(items.inHands); }
  function pullCart(dt, m) {
    const p = carts.pull(dt, wish, m, m.run), left = Math.exp(-9 * dt), dx = slide.x * (left - 1), dz = slide.z * (left - 1); slide.multiplyScalar(left); pullTime += dt;
    if (face && pullTime < 0.6 && view.still > 0.1) { const d = carts.pulled.turn + Math.PI - view.yaw; view.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-9 * dt)); }      // the player turns their back to the cart
    player.pull(dt, p.x + slide.x, p.z + slide.z, carts.pulled, dt ? p.vx + dx / dt : 0, dt ? p.vz + dz / dt : 0);
  }

  // ---------- getting in and out ----------
  function enter(t) {
    truck = chosen = t; driveTime = 0; player.swinging = 0; player.hold({ L: null, R: null }); truck.driver = player; truck.stopping = false; truck.body.add(player.object); trucks.settle(); trailers.settle();
    player.object.position.set(...truck.model.seat); player.object.rotation.y = 0; player.vel.set(0, 0, 0);
    view.still = 9; if (settings.firstPerson) view.yaw = truck.heading + Math.PI;
  }
  /** What to do before a finished vehicle can be driven, in words. */
  const toAdd = v => capital([v.motorless && (v.hatch.open ? 'put an engine in' : `open the ${HOODS[v.kind].name} and put an engine in`), !v.tankOrder.length && 'attach a fuel tank'].filter(Boolean).join(', then '));
  /** Gets into a vehicle or onto the seat of a horse cart, or says why not. Gives whether the player drives now. */
  function climbIn(v) {
    const kit = kitOf(v); if (v.big && !v.horse) { say(horses.list.some(h => h.to === v) ? 'The horse is on its way' : horses.list.some(h => !h.cart) ? 'It needs a horse. Ride one up to it' : 'It needs a horse. You can buy one at a market'); return false; }
    if (v.misses) { say(`The ${kit.nameOf(v)} has no ${v.without}. ${toAdd(v)}`); return false; }
    if (kit === trucks && (v.canned || hoses.onTank(v))) { say(`Take the ${v.canned ? 'canister' : 'hose'} off the fuel tank of the ${kit.nameOf(v)} first`); return false; }
    if (items.next) { say(kit === trucks ? `Empty your hands to drive the ${kit.nameOf(v)}` : v.big ? 'Empty your hands to drive the horse cart' : 'Empty your hands to pull the handcart'); return false; }
    unmark(); if (kit === trucks) enter(v); else { carts.mark(null); grab(v); } return true;
  }
  function leave() {
    trucks.settle(); const free = p => !truck.train.some(t => t.distance(p) <= 0.35) && !obstaclesNear(p.x, p.z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.35);
    const spots = truck.model.out.map(([s, a]) => truck.point(truck.onto ? Math.sign(s) * Math.max(1.8, Math.abs(s)) : s, a));      // from a trailer the driver steps down beside it
    const { y } = truck.pos, up = truck.raisedUp, p = up && spots.find(q => free(q) && Math.abs(groundAt(q.x, q.z, y) - y) < 0.6) || spots.find(free) || spots[0];
    truck.driver = null; truck.stopping = false; scene.add(player.object);
    player.stand(p.x, p.z, truck.heading); if (up) player.pos.y = groundAt(p.x, p.z, y); player.hold(items.inHands); trucks.settle(); trailers.settle();
  }
  // ---------- bottles ----------
  const BOTTLE = 10;      // how much water a bottle gives: all of it, since whoever drinks one is far from home
  /** The first full bottle in the backpack on the player's back, or undefined. */
  const flaskOn = () => bag.on ? bag.packs[bag.id]?.find(s => s.kind === 'waterbottle') : undefined;
  /** Drinks a bottle: the one in a hand, or while driving or riding one from the backpack. The empty one stays. */
  function emptyFlask(slot) {
    if (needs.water > 9.5) return say('You are not thirsty');
    if (slot) slot.kind = 'bottle'; else { const hand = ['R', 'L'].find(h => items.held[h] === 'waterbottle'); items.held[hand] = 'bottle'; player.hold(items.inHands); player.land = 0.5; heldFor = 0; }
    needs.drink(BOTTLE); say('You drank a bottle of water');
  }
  /** The empty bottles in the hands and in the backpack on the back get filled. Gives how many. */
  function fillFlasks() {
    let n = 0; for (const h of ['R', 'L']) if (items.held[h] === 'bottle') { items.held[h] = 'waterbottle'; n++; }
    if (bag.on) for (const s of bag.packs[bag.id] ?? []) if (s.kind === 'bottle') { s.kind = 'waterbottle'; n++; }
    player.hold(items.inHands); return n;
  }
  let sips = false;      // whether the player sits on or in something with a full bottle in the backpack
  const prompt = $('prompt'), use = $('use'), hook = $('hitch'); let shown = null, driveTime = 0, wantsTow = false;      // wantsTow: Q was pressed, to hitch or unhitch a trailer
  function tell(text, button, hookText, info) {      // info: words that touch screens show as well, where buttons replace the rest
    if (sips && noteFor > 0 && !text?.includes(note)) { noteFor -= 1 / 60; text = `<span class="info">${note}</span>`; info = note; } else if (sips && needs.water < 6 && !(noteFor > 0) && flaskOn()) { text = (text ? text + ' ' : '') + '<b>E</b> Drink a bottle of water'; }
    hook.hidden = !coarse || !hookText; if (hookText && hook.textContent !== hookText) hook.textContent = hookText;
    use.hidden = !coarse || !button; if (button && use.textContent !== button) use.textContent = button;
    if (text === shown) return;
    shown = text; prompt.classList.toggle('off', coarse ? !info : !text); if (text) prompt.innerHTML = coarse ? info ?? '' : text;   // fixed strings from this file only
  }

  // The selected one of the truck and what it pulls: Q in the cab unhitches that one, with all that hangs on it.
  let chosen = null; const row = () => [truck, ...truck.train];
  const chooseNext = () => { if (!truck?.driver || !input.active || out) return; if (truck.model.fork) return forks.next(truck); const all = row(); chosen = all[(all.indexOf(chosen) + 1) % all.length]; };
  const rowView = new RowView($('row'), chooseNext);
  // ---------- silos and bunkers ----------
  /** A silo that is taken away takes along the conveyor that climbs into it. */
  silos.idle = s => belts.idle(s).map(b => belts.remove(b)).reduce((a, b) => { for (const k in b) a[k] = (a[k] ?? 0) + b[k]; return a; }, {});
  const bunkers = new Bunkers(scene, saved.bunkers), diners = new Diners(scene, { houses, items, bunkers }, saved.diners);
  bunkers.silos = silos; silos.holds = s => belts.kindOf(s); silos.ready = () => belts.settle();
  bunkers.keep = c => fields.keep(c) ?? halls.keep(c) ?? silos.keep(c);
  bunkers.onStop = (b, why, kit, v) => { if (why === 'full') say(b.pit && v.load.length ? bunkers.refusal(b) : v.load.length ? `The ${b.pile ? 'heap' : 'bunker'} is full` : `The ${kit.nameOf(v)} is empty`); else if (why === 'empty') say(`The ${kit.nameOf(v)} is empty`); };
  const seeders = new Seeders(trailers, fields, f => trees.spray({ x: f.x, y: 0.1, z: f.z }, truck?.pos ?? player.pos, loose)), loaders = new Loaders(scene, trucks, trailers, bunkers, seeders, kind => many(kind)), claws = new Claws(scene, items, trucks, [trucks, trailers, carts], halls), harvesters = new Harvesters(scene, trucks, trailers, fields, seeders, kind => many(kind), (f, mat) => trees.spray({ x: f.x, y: 0.5, z: f.z }, truck?.pos ?? player.pos, mat));
  const sprayers = new Sprayers(trailers, fields, houses, (at, mat) => trees.spray(at, truck?.pos ?? player.pos, mat)), laying = () => !!truck?.driver && truck.works && sprayers.lays(chosen) && !truck.folded;      // laying: Space lays asphalt now, it doesn't brake
  let tipper = null;      // what tips its load now
  /** Whether Space is held, or the button on a phone. */
  const tipHeld = () => input.active && !out && !chat.open && (input.braking() || coarse && input.hook === true);
  /** The load stays where it is, and the tub comes down, as soon as that is let go or the player gets out. */
  const stopTipping = () => { if (tipper && (!truck?.driver || chosen !== tipper || !tipper.tipping || !tipHeld())) { tipper.tipping = null; tipper = null; } };
  /** In the cab, with a tipper selected that has a load: it tips while the row stands and Space is held, on a phone the button. Holding on after braking does nothing, only the next press does. Gives whether it told what to do there. */
  function dumping(pressed, space) {
    const v = chosen, slow = Math.abs(truck.speed) < 0.4, tapped = coarse ? pressed : space; if (!slow) return false;
    if (!v.model.tub || !v.load.length && !v.tipping) { const other = row().find(o => o.model.tub && o.load.length); if (space && other) say(`Press V to select the ${other.model.name} first`); return false; }
    if (v === truck && !v.tipping && trailers.behind(truck)) return false; const kit = trucks.list.includes(v) ? trucks : trailers; if (tapped) { const no = v.onto ? `Drive off the ${v.onto.model.name} first` : v.tipping || !tipHeld() ? null : bunkers.tip(kit, v); if (no) say(no); else if (v.tipping) tipper = v; }
    const b = v.tipping ?? bunkers.above(v) ?? bunkers.behind(v), has = (o, what) => `${what}: ${o.n ? some(o.n, o.kind) : 'empty'}`, left = b ? has(b, b.pit ? 'Silo' : b.pile ? 'Heap' : 'Bunker') : `${capital(v.model.name)}: ${some(v.load.length, v.load[0].kind)}${markets.list.some(m => markets.done(m) && inYard(markets.yard(m), truck.x, truck.z)) ? '. Get out here to sell it at the market' : ''}`, word = v.tipping || v.load.length ? 'Hold: tip' : null; if (noteFor > 0) { noteFor -= 1 / 60; tell(`<span class="info">${note}</span> <b>F</b> Get out`, 'Get out', word, note); return true; }
    tell((v.tipping ? '<b>Let go</b> Stop tipping ' : `<b>Hold Space</b> Tip the ${many(v.load[0].kind)}${b ? ` into the ${b.pit ? 'silo' : 'bunker'}` : ''} `) + (v !== truck && !v.tipping ? `<b>Q</b> Unhitch the ${v.model.name} ` : '') + `<b>F</b> Get out <span class="info">${left}</span>`, 'Get out', word, left); return true;
  }
  /** The sprayer with bitumen in it: it lays asphalt while Space is held, also while it drives. Gives whether it told what to do there. */
  function spraying() {
    if (!laying()) return false; const info = sprayText(chosen), still = Math.abs(truck.speed) < 0.5; if (noteFor > 0) { noteFor -= 1 / 60; tell(`<span class="info">${note}</span> <b>F</b> Get out`, 'Get out', 'Hold: spray', note); return true; }
    tell((sprayers.on ? '<b>Let go</b> Stop ' : `<b>Hold Space</b> Lay asphalt <b>X</b> Stop work mode ${still ? '<b>Q</b> Unhitch the sprayer ' : ''}<b>F</b> Get out `) + `<span class="info">${info}</span>`, 'Get out', 'Hold: spray', info); return true;
  }
  /** The front loader, worked from the seat of a tractor. Gives whether it told what to do there. */
  function scooping(pressed, space) {
    const t = truck, { tool } = t, still = Math.abs(t.speed) < 0.4, tapped = coarse ? pressed : space, held = tipHeld(); if (t.pour && !held) loaders.stop(t);
    const now = still && !t.pour && !t.task ? loaders.seek(t) : null; if (tapped && now) { if (now.scoop) loaders.scoop(t, now.scoop); else if (held) { const no = loaders.tip(t, now); if (no) say(no); } }
    if (!now && !t.pour && !t.task) return false;
    const { into, kit } = t.pour ?? now ?? {}, inside = tool.n ? `Bucket: ${some(tool.n, tool.kind)}` : 'Bucket: empty', b = now?.scoop ?? t.task?.scoop, pit = now?.pit ?? (t.pour?.heap?.pit ? t.pour.heap : null), info = pit ? `${inside}. Silo: ${pit.n ? some(pit.n, pit.kind) : 'empty'}` : into ? `${inside}. ${capital(kit.nameOf(into))}: ${loaders.inside(into).join(' of ')}` : b ? `${inside}. ${b.pile ? 'Heap' : 'Bunker'}: ${b.n ? some(b.n, b.kind) : 'empty'}` : inside, word = now?.scoop ? 'Scoop' : t.task ? null : 'Hold: tip';
    if (noteFor > 0) { noteFor -= 1 / 60; tell(`<span class="info">${note}</span> <b>F</b> Get out`, 'Get out', word, note); return true; }
    tell((t.task ? '' : t.pour ? '<b>Let go</b> Stop tipping ' : now.scoop ? `<b>Space</b> Scoop up the ${many(now.scoop.kind)} ` : now.no ? '' : `<b>Hold Space</b> Tip the ${many(tool.kind)} ${into ? `into the ${kit.nameOf(into)}` : pit ? 'into the silo' : 'on the ground'} `) + `<b>F</b> Get out <span class="info">${now?.no ? `${now.no}. ` : ''}${info}</span>`, 'Get out', now?.no ? null : word, now?.no ?? info); return true;
  }
  /** The log claw, the same way: one press takes logs or puts them down. Gives whether it told what to do there. */
  function clawing(pressed, space) {
    const t = truck, { tool } = t, tapped = (coarse ? pressed : space) && Math.abs(t.speed) < 0.4, inside = tool.n ? `Claw: ${some(tool.n, 'log')}` : 'Claw: empty', exit = '<b>F</b> Get out'; if (t.task) { tell(`<span class="info">${inside}</span>`, 'Get out', null, inside); return true; }
    if (tapped && t.now && !t.now.near) { if (t.now.problem) say(t.now.problem); else if (!claws.act(t) && t.now?.problem) say(t.now.problem); }
    const { now } = t; if (!now || t.task) { if (!tool.n) return false; tell(`<span class="info">${inside}</span> ${exit}`, 'Get out', null, inside); return true; }
    const { up, down, near, problem } = now, n = up?.n ?? down?.n, word = near ? null : up ? 'Grab' : 'Put down', left = near ? `${inside}. Drive closer to the ${near}` : problem ?? inside; if (noteFor > 0) { noteFor -= 1 / 60; tell(`<span class="info">${note}</span> ${exit}`, 'Get out', word, note); return true; }
    tell((near || problem ? '' : up ? `<b>Space</b> Grab ${some(n, 'log')} ${up.from ? `from ${up.from} ` : ''}` : `<b>Space</b> Put ${n < tool.n ? `${n} of ${tool.n} logs` : n === 1 ? 'the log' : 'the logs'} ${down.name} `) + (!tool.n ? '<b>Q</b> Take off the log claw ' : '') + `${exit} <span class="info">${left}</span>`, 'Get out', word, left); return true;
  }
  let beltsAt = minutes;      // the time up to which the conveyor belts have run
  /** The vehicle that something would pour onto from a silo: [the kind of vehicles it is one of, the vehicle], or null. */
  const below = s => { for (const kit of [trucks, trailers, carts]) for (const c of kit.list) if (kit.done(c) && silos.over(s, kit, c)) return [kit, c]; return null; };
  /** Why a silo can't pour now, or null. at: what below() gave. */
  const noPour = (s, at) => !s.n ? 'The silo is empty' : !at ? `Park a truck, trailer or cart under the ${s.long ? 'pipe' : 'silo'} first` : at[0].fits(at[1], s.kind) ? null : at[0].refusal(at[1], s.kind);
  let socketAt = null;      // the place for a tap on a well that is aimed at with iron in the hands
  let bareAt = null; const backGhost = ghostDisplay(false);      // the tanker whose back is aimed at with a screen in the hands, and how a screen would look there
  /** Shows where a screen could go on the closest tanker. */
  function teaseBack(on) {
    let near = on ? bareAt : null, least = 12; if (on && !near) for (const t of [...trucks.list, ...trailers.list]) { if (!t.model.vessel || t.gauge || !t.done) continue; const d = Math.hypot(t.x - player.pos.x, t.z - player.pos.z); if (d < least) { least = d; near = t; } }
    if (!near) return backGhost.object.removeFromParent(); if (backGhost.object.parent !== near.body) near.atBack(backGhost.object); backGhost.bright(near === bareAt);
  }
  let slotAt = null;      // the place for a screen at a silo that is aimed at with one in the hands
  let opened = null, pulling = false, levered = false;      // opened: the silo whose lever the player holds down, and the vehicle below it. pulling: the hand is on the lever. levered: the player looks at a lever, so Space doesn't jump
  /** At the lever of a silo: it is open for as long as Space is held, or the button on a phone. */
  function atLever(s, wantsBuild) {
    levered = true; unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; heldFor = 0; $('aim').classList.add('on'); if (wantsBuild) { builder.open(); player.hold(items.inHands); return tell(null, null, 'Cancel'); }
    const at = below(s), no = noPour(s, at), held = !chat.open && (input.braking() || coarse && input.using), left = `Silo: ${s.n ? some(s.n, s.kind) : 'empty'}`;
    if (held) { const hand = freeHand(); turnTo(silos.grip(s)); if (!no) { opened = [s, at[1]]; if (hand) { player.crank = { hand, at: silos.grip(s), up: 1 }; pulling = true; } } }
    const info = no ?? `${left}, ${at[1].load.length} on the ${at[0].nameOf(at[1])}`;
    tell((no || held ? '' : `<b>Hold Space</b> Open the silo above the ${at[0].nameOf(at[1])} `) + `<span class="info">${info}</span>`, no ? null : 'Hold: open', null, info);
  }
  const a1 = kind => isMass(kind) ? nameOf(kind) : a(kind);
  /** In the cab, with something of the row under a silo. Gives whether it told what to do there. */
  function loading() {
    const s = silos.list.find(s => silos.done(s) && [...row()].some(t => silos.over(s, trucks.list.includes(t) ? trucks : trailers, t))); if (!s || Math.abs(truck.speed) > 1) return false;
    const no = noPour(s, below(s)), left = no ?? `Silo: ${some(s.n, s.kind)}. Get out and hold its lever to load`; if (noteFor > 0) { noteFor -= 1 / 60; tell(`<span class="info">${note}</span> <b>F</b> Get out`, 'Get out', null, note); return true; }
    tell(`<b>F</b> Get out <span class="info">${left}</span>`, 'Get out', null, left); return true;
  }
  /** The fork, worked from the seat of a forklift. */
  function forking(space) {
    const button = input.takeHitch(), tapped = coarse && button || space && Math.abs(truck.speed) < 0.4;      // Space brakes while it rolls, and only the next press once it stands lifts or sets down
    if (input.takePick()) forks.next(truck); const { now, task, load } = truck, exit = '<b>F</b> Get out';
    if (!input.active || out) return tell(null); if (task) return tell(null, 'Get out');
    if (tapped && now?.ready) { if (now.problem) say(now.problem); else if (forks.act(truck)) return tell(null, 'Get out'); }
    if (noteFor > 0) { noteFor -= 1 / 60; return tell(`<span class="info">${note}</span>`, 'Get out', now?.ready ? load.length || truck.bears ? 'Set down' : 'Lift' : null, note); }
    const parking = markets.list.some(m => markets.done(m) && inYard(markets.yard(m), truck.x, truck.z)) && !load.length && !truck.bears, sell = 'Get out here to sell it at the market', keys = '<b>W S</b> Drive <b>A D</b> Steer <b>Space</b> Brake ';
    if (now?.ready && now.problem) return tell(`<span class="info">${now.problem}</span> ${exit}`, 'Get out', load.length || truck.bears ? 'Set down' : 'Lift', now.problem);
    if (now?.head) {
      const name = now.up ? now.name : HEADERS[truck.bears.kind].name, many = now.of > 1 ? now.up ? `Header ${now.nth} of ${now.of}` : 'Other shelf' : '', verb = now.up ? 'Lift' : 'Set down', does = now.up ? `Lift the ${name}` : `Set the ${name} down${now.name ? ` ${now.name}` : ''}`;
      return now.ready ? tell(`<b>Space</b> ${does} ${many ? `<b>V</b> ${many} ` : ''}${exit}`, 'Get out', verb, does) : tell(`<span class="info">Drive the fork up to ${now.up ? `the ${name}` : now.name.replace('on ', '')}</span> ${many ? `<b>V</b> ${many} ` : ''}${exit}`, 'Get out', null, `Drive closer to ${now.up ? `the ${name}` : now.name.replace('on ', '')}`);
    }
    if (now?.up) { const many = now.of > 1 ? `Pallet ${now.nth} of ${now.of}` : ''; if (now.ready) return tell(`<b>Space</b> Lift ${now.two ? 'both pallets' : 'the pallet'} ${many ? `<b>V</b> ${many} ` : ''}${exit}`, 'Get out', 'Lift', many || undefined); return tell(`<span class="info">Drive the fork up to the pallet</span> ${exit}`, 'Get out', null, 'Drive the fork up to the pallet'); }
    if (now?.down) return tell(`<b>Space</b> Set ${secondOf(load) ? 'both' : 'it'} down ${now.name ? now.name + ' ' : ''}${exit}`, 'Get out', 'Set down', now.name ? `Set ${secondOf(load) ? 'both' : 'it'} down ${now.name}` : undefined);
    if (load.length) return tell(`<span class="info">Drive closer to set it down</span> ${exit}`, 'Get out', null, 'Drive closer to set it down');
    tell(driveTime < 7 || parking || Math.abs(truck.speed) < 0.5 && driveTime > 12 ? (parking ? '' : keys) + exit + (parking ? ` <span class="info">${sell}</span>` : '') : null, 'Get out', null, parking ? sell : undefined);
  }
  /** Hitching from the cab, and what the prompt says there. On foot it is done at the trailer, see gather. */
  function hitching(space, switches, pipes) {
    if (truck.model.fork) return forking(space); const { farm, able } = truck, live = input.active && !out && !chat.open;
    if (switches && live) { if (able) truck.working = !truck.working; else if (truck.model.reaps) say('Work mode needs a header on the harvester'); else if (truck.model.tools) say('Work mode needs a seeder, a cultivator or a sprayer on the tractor'); }
    if (truck.model.reaps && live) for (const key of pipes) if (truck[key].n || truck.spouts[key].open) truck.spouts[key].open = !truck.spouts[key].open; else say(key === 'grain' ? 'The crop tank is empty' : 'The seed tank is empty');
    if (able && coarse && live) { $('build').hidden = false; $('build').textContent = truck.working ? 'Stop work' : 'Work mode'; }
    if (input.takePick()) chooseNext(); if (!row().includes(chosen)) chosen = truck;
    const still = Math.abs(truck.speed) < 0.5, pressed = input.takeHitch(), above = input.active && !out && !wantsTow && (loading() || spraying() || (!truck.model.reaps && truck.tool && chosen === truck && (truck.tool.claw ? clawing(pressed, space) : scooping(pressed, space))) || dumping(pressed, space)); if (above) return; const tapped = pressed && coarse || wantsTow, near = chosen === truck ? trailers.behind(truck) : null, front = chosen === truck && !near ? loaders.before(truck) : null, worn = chosen === truck && !near && !!truck.tool, cradle = worn ? loaders.onto(truck) : null, bare = !near && chosen === truck ? trailers.behind(truck, true) : null, what = near?.kind === 'dolly' || near?.kind === 'cultivator' || near?.kind === 'sprayer' || near?.kind === 'seeder' ? near.kind : 'trailer';      // near: a loose one that the back of the row stands right for
    if (tapped && still) { if (near) { trailers.hitch(near, truck.tail); } else if (front) loaders.mount(truck, front); else if (worn) { const no = loaders.drop(truck); if (no) say(no); else driveTime = 0; } else if (truck.trailer) { trailers.unhitch(chosen === truck ? truck.trailer : chosen); chosen = truck; } }
    if (!input.active || out) return tell(null);
    const parking = markets.list.some(m => markets.done(m) && inYard(markets.yard(m), truck.x, truck.z)), sows = truck.train.find(t => t.kind === 'seeder'), sprays = truck.train.find(t => t.kind === 'sprayer'), { reaps } = truck.model, sell = parking ? 'Get out here to sell it at the market' : sows ? seedText(sows) : sprays ? `${sprayText(sprays)}${sprayers.lays(sprays) ? !truck.works ? '. Turn on work mode to lay asphalt' : coarse ? '. Select it in the small picture to lay asphalt' : '. Press V to select it and lay asphalt' : ''}` : farm ? `Cultivator: ${truck.works ? 'down' : 'up'}` : reaps ? (truck.tool ? '' : 'It needs a header to cut. ') + (harvesters.waits(truck) || harvesters.text(truck)) : '', mode = (able ? `<b>X</b> ${truck.works ? 'Stop work mode' : 'Work mode'} ` : '') + (reaps ? ['grain', 'grist'].map((key, i) => `<b>${',.'[i]}</b> ${truck.spouts[key].open ? `Close ${key === 'grain' ? 'crop' : 'seed'} pipe` : `${key === 'grain' ? 'Crop' : 'Seed'} pipe`} `).join('') : ''), loose = near && !near.front, hookText = !still ? null : loose ? hitchWord(near) : front ? 'Put on' : cradle ? 'Put down' : worn ? 'Take off' : truck.trailer ? hitchWord(truck.trailer, true) : null;
    if (noteFor > 0) { noteFor -= 1 / 60; return tell(`<span class="info">${note}</span> <b>F</b> Get out`, 'Get out', hookText, note); }
    const no = truck.stuck ?? (truck.denied && (truck.tool?.header ? `Take the ${wornName(truck.tool)} off first, it is too wide for the ${truck.denied.model.name}` : `The ${truck.model.name} is too long for the ${truck.denied.model.name}`)) ?? truck.train.filter(t => t.denied).map(t => `The ${t.model.name} is too long for the ${t.denied.model.name}`)[0]; if (no) return tell(`<span class="info">${no}</span> <b>F</b> Get out` + (still && truck.trailer ? ` <b>Q</b> ${hitchWord(truck.trailer, true)}` : ''), 'Get out', hookText, no);
    if (truck.folded) return tell('The trailer is against the truck. Straighten the wheels and drive forward', 'Get out', hookText, 'The trailer is against the truck. Straighten the wheels and drive forward');
    if (bare) { const no = `The ${truck.tail.model.name} needs ${truck.tail.has.hitch ? 'a second' : 'a'} hitch to pull the ${bare.model.name}`; return tell(`<span class="info">${no}</span> <b>F</b> Get out`, 'Get out', hookText, no); }
    if (front) { const name = front.bears ? HEADERS[front.bears.kind].name : front.model.name; return tell(still ? `<b>Q</b> Put on the ${name} <b>F</b> Get out` : `Stop here to put on the ${name}`, 'Get out', hookText, still ? undefined : `Stop here to put on the ${name}`); }
    if (cradle) return tell(still ? `<b>Q</b> Put the ${wornName(truck.tool)} on the trailer <b>F</b> Get out` : `Stop here to put the ${wornName(truck.tool)} on the trailer`, 'Get out', hookText, still ? undefined : `Stop here to put the ${wornName(truck.tool)} on the trailer`);
    if (loose) return tell(still ? `<b>Q</b> ${hitchWord(near)} the ${what} <b>F</b> Get out` : `Stop here to ${hitchWord(near).toLowerCase()} the ${what}`, 'Get out', hookText, still ? undefined : `Stop here to ${hitchWord(near).toLowerCase()} the ${what}`);
    if ((farm || reaps) && !still && !parking && driveTime >= 7) return tell(`${mode}<span class="info">${sell}</span>`, 'Get out', hookText, sell);      // while it works only that
    tell(driveTime < 7 || still && (driveTime > 12 || chosen !== truck) || sell ? (parking || farm || reaps || chosen !== truck ? '' : '<b>W S</b> Drive <b>A D</b> Steer <b>Space</b> Brake ') + mode + '<b>F</b> Get out' + (worn && reaps && (truck.works || !truck.trailer) ? truck.works ? '' : ' <b>Q</b> Take off' : worn ? ` <b>Q</b> Take off the ${wornName(truck.tool)}${truck.trailer ? ` <b>V</b> Select the ${truck.trailer.model.fixed ? truck.trailer.model.name : 'trailer'}` : ''}` : truck.trailer ? ` <b>Q</b> ${hitchWord(chosen === truck ? truck.trailer : chosen, true)}${chosen === truck && !truck.trailer.model.fixed ? '' : ` the ${(chosen === truck ? truck.trailer : chosen).model.name}`}` : '') + (sell ? ` <span class="info">${sell}</span>` : '') : null, 'Get out', hookText, sell || undefined);
  }

  /** What lies on the ground near the player, and the holes and saplings there. */
  const lying = () => [...items.near, ...planting.list, ...fields.list];
  sheep.water = chickens.water = pigs.water = horses.water = foals.water = troughs;
  sheep.pens = chickens.pens = pigs.pens = horses.pens = foals.pens = houses; horses.foals = foals;
  horses.food = foals.food = foodOf(['carrot']);
  const HERDS = [[sheep, 'sheep', 'sheep'], [chickens, 'chicken', 'chickens'], [pigs, 'pig', 'pigs'], [horses, 'horse', 'horses'], [foals, 'foal', 'foals']], meatOf = (kit, s) => kit.young?.(s) ? 0 : kit === sheep ? MEAT : kit === chickens ? DRUMSTICKS : kit === pigs ? pigMeat(s) : 0;
  const carve = (s, n) => n && items.tumble('meat', n, [0, 1, -1].map(d => ({ x: s.x + Math.cos(s.turn) * 0.45 * d, z: s.z - Math.sin(s.turn) * 0.45 * d, turn: s.turn + d })), 0.3);
  /** Something that has to be read even when the player looks elsewhere: it also stays in the chat for a while. */
  const tellAll = text => { say(text); chat.add(text, 'game'); };
  // ---------- the bank ----------
  const loans = new Bank(saved.bank);
  /** Money from a sale. While something is late, half of it goes to the bank. */
  function earn(n) {
    const share = loans.share(n); money += n - share; if (!share) return; const done = loans.pay(share); if (done) loanDone(); else chat.add(`${euro(share)} of the sale went to the bank. ${loans.loan.late ? `You are still ${euro(loans.loan.late)} late` : 'You are not late any more'}`, 'game');
  }
  function loanDone() { tellAll(loans.open > 1 && SIZES[loans.open - 1] ? `Your loan is paid back. The bank lends you up to ${euro(SIZES[loans.open - 1])} now` : 'Your loan is paid back'); save(true); }
  /** Every morning the bank takes its part. */
  function bankStep() {
    const got = loans.step(minutes, money); if (!got) return; money -= got.paid; if (got.paid) shine(); if (got.done) return loanDone();
    if (got.late) tellAll(`You are ${euro(got.late)} late at the bank. Until you have caught up, it takes half of everything you sell`); else chat.add(`The bank took ${euro(got.paid)}. You still owe ${euro(loans.loan.left)}`, 'game'); save(true);
  }
  /** Pays with the money the player has: all of it, or only what is late. */
  function payBank(late) {
    const { loan } = loans, due = late ? loan.late : loans.price; if (money < due) return say(`You need ${euro(due)}. You have ${euro(money)}`); money -= due; shine();
    if (loans.pay(late ? due : loan.left)) loanDone(); else { say('You are not late any more'); save(true); }
  }
  /** The feather of a grown chicken. */
  const pluck = s => !chickens.young(s) && items.tumble('feather', 1, [1, -1].map(d => ({ x: s.x - Math.sin(s.turn) * 0.35 * d, z: s.z - Math.cos(s.turn) * 0.35 * d, turn: s.turn })), 0.4);
  // Animals that got no water, or horses that got no carrot. Sheep leave their meat, chickens a feather, the others nothing.
  for (const [kit, one, many] of HERDS) kit.mourn = gone => {
    for (const { s } of gone) { if (kit === horses) { if (s === horses.ridden) getDown(); if (s.cart && s.cart === carts.pulled) letGo(); } kit.remove(s); if (kit === chickens) pluck(s); else if (kit !== pigs) carve(s, meatOf(kit, s)); }
    for (const why of ['thirst', 'hunger']) { const n = gone.filter(g => g.of === why).length, babies = gone.every(g => g.of !== why || kit !== foals && kit.young?.(g.s)); if (n) tellAll(`${n === 1 ? `A ${babies ? kit.cub : one}` : `${n} ${babies ? kit.cub + 's' : many}`} died of ${why}`); }
  };
  /** Some time before it is too late: how many animals still lack something they die without. */
  let warnedAt = null; const WARN = [[isThirsty, 'no water', DRIES, [16 * 60, 17 * 60]], [starving, 'no carrot', EATS, [10 * 60, 20 * 60]]];
  function warn() {
    const was = warnedAt; warnedAt = minutes; if (was === null || was > minutes) return;
    for (const [test, word, hour, at] of WARN) { if (!at.some(h => days(minutes, h) > days(was, h))) continue; const n = HERDS.reduce((sum, [kit]) => sum + kit.list.filter(s => test(kit, s)).length, 0); if (n) tellAll(n === 1 ? `One animal has had ${word}. It dies ${until(minutes, hour)} if it gets none` : `${n} animals have had ${word}. They die ${until(minutes, hour)} if they get none`); }
  }
  for (const kit of [sheep, chickens, pigs, horses]) kit.announce = cub => say(cub === 'chick' ? 'A chick has hatched' : `A ${cub} was born`);
  const fenceAt = (type, f) => { if (f && !f.problem && FENCES.includes(type)) f.problem = markets.covers(f.x, f.z, 0.9) ? 'Keep the parking area free' : f.level ? null : halls.why(f.x, f.z, 0.1) ?? power.area(f.x, f.z, 0.1); return f; };
  const partPlans = kinds => kinds.map(type => ({ name: nameOfPart(type), needs: needsOfPart(type), base: type.endsWith('base'), near: 1.5, ghost: () => ghostPart(type), find: (camera, pos, yaw, quarters, spot) => fenceAt(type, houses.find(type, camera, pos, yaw, quarters, spot, [...lying(), ...bushes.near])), place: found => houses.lay(type, found), ...(['leaf', 'swing', 'wicket'].includes(type) && { wheel: f => ({ word: 'Move the hinges', info: `Hinges on the ${f.side}`, touch: `Hinges on the ${f.side}. Look further ${f.side === 'left' ? 'right' : 'left'} to change that` }) }) })), houseParts = partPlans(PARTS), stoneParts = partPlans(STONES), fenceParts = partPlans(FENCES), [gatePlan] = partPlans(['swing']);
  houses.touch = coarse;
  /** A number for things that are placed together. */
  const freshSet = () => 1 + Math.max(0, ...[houses, beds, silos, belts, markets, furnaces, power].flatMap(kit => kit.list.map(p => p.set ?? 0)));
  /** The question what missing foundations are made of, for what stands on either kind, or null when there are none to lay. n: how many are missing. */
  const askBase = n => n ? { title: n === 1 ? 'Which foundation?' : 'Which foundations?', options: [['Stone', 'stone', 'stone base'], ['Wood', null, 'base']].map(([name, mat, type]) => ({ name, mat, needs: `${n} foundation${n === 1 ? '' : 's'}, ${needsOfPart(type, n)}` })) } : null;
  /** Whole homes: every part of them as a blueprint, with the beds. */
  const tilesOfHome = (plan, x, z, turn) => placeHome(plan, x, z, turn).parts.filter(p => p.type === 'base'), missing = (...at) => tilesOfHome(...at).filter(p => !houses.has('base', p.x, p.z, 0)).length;
  const homePlans = mat => Object.values(HOMES).map(plan => ({ name: (mat ? 'Stone ' : '') + (mat ? plan.name.toLowerCase() : plan.name), needs: `${needsOfHome(plan, mat, BED, RACK)}, ${tilesOfHome(plan, 0, 0, 0).length} ${mat ? 'stone ' : ''}foundations`, near: 3 + plan.size[1] / 2, ghost: () => ghostHome(plan, mat, ghostBed, ghostWallRack, HANG.wall), size: plan.size, cell: 2,
    door: plan.parts.find(([type]) => type === 'door').slice(1, 3), check: (x, z, turn, things = [...lying(), ...bushes.near]) => houses.checkHome(plan, x, z, turn, things, mat) ?? taken(tilesOfHome(plan, x, z, turn)),
    ask: mat ? null : (x, z, turn) => askBase(missing(plan, x, z, turn)),
    place: (x, z, turn, picked) => { const set = freshSet(), at = placeHome(plan, x, z, turn), under = mat ?? picked?.mat ?? undefined, bases = Array(missing(plan, x, z, turn)).fill(under ? 'stone base' : 'base'); houses.layHome(plan, mat, x, z, turn, set, under); for (const b of at.beds) beds.lay(b.x, b.z, b.turn, set);
      for (const r of at.racks) if (houses.has('wall', r.on.x, r.on.z, 0)?.type === 'wall') racks.lay({ ...r, set }); return `${mat ? 'Stone ' + plan.name.toLowerCase() : plan.name} for ${plan.hires === 1 ? '1 worker' : `${plan.hires} workers`}. Bring ${needsOfHome(plan, mat, BED, RACK, bases)}`; } }));
  /** The blueprints of a home that nothing was brought to yet, or null. */
  const untouched = it => { const all = houses.whole(houses.list.includes(it) ? it : it.set && houses.list.find(p => p.set === it.set) || it), own = all && beds.list.filter(b => b.set === it.set), hung = all && racks.list.filter(r => r.set && r.set === it.set), machines = all && halls.list.filter(h => h.set && h.set === it.set), works = all && [silos, belts, markets, furnaces, power, troughs].flatMap(kit => kit.list.filter(s => s.set && s.set === it.set).map(s => [kit, s])); return all && !works.some(([, s]) => ['iron', 'beam', 'log', 'plank', 'stick', 'stone'].some(k => s[k] || s.have?.[k] || s.has?.[k]) || s.have?.wire || s.have?.steel) && ![...own, ...hung].some(b => b.plank + b.stick + (b.iron || 0)) && !machines.some(h => h.plank + h.iron) ? { all, own, hung, machines, works } : null; };
  /** Everything done by hand: picking up, putting down and building. Shelters can't be built any more, but those of older games still work. */
  /** The machines of a factory, each on 3 by 2 stone foundations, a refinery on 3 by 3. things: what lies and grows around a place. */
  const unitPlans = Object.values(UNITS).map(({ unit, name, tiles }) => ({ name, needs: `${UNIT.iron} iron bars, ${UNIT.plank} planks, ${tiles.length} stone foundations`, near: 4.6, ghost: () => halls.ghostUnit(unit), size: tiles.length < 9 ? [6, 4] : [6, 6], ahead: tiles.length < 9 ? -1 : 0, cell: 2, floor: true, sides: true, blockers: () => halls.blockers,
    check: (x, z, turn, things = [...lying(), ...bushes.near]) => halls.checkUnit(unit, x, z, turn, things, notForHall), place: (x, z, turn) => { halls.layUnit(unit, x, z, turn, freshSet()); say(`${name}: finish the stone foundations first, then bring ${UNIT.iron} iron bars and ${UNIT.plank} planks`); } }));
  /** What already stands on foundations that are there, also as a blueprint, or null. tiles: their middles. */
  // An older warehouse gets its second ramp only where nothing else of the player's stands.
  warehouses.crowded = (tiles, set) => belts.across(tiles.map(t => [t.x, t.z])) || !!taken(tiles) || tiles.some(t => notForHall(t.x, t.z) || houses.list.some(p => p.set !== set && p.type !== 'base' && p.type !== 'ramp' && Math.abs(p.x - t.x) < 1.05 && Math.abs(p.z - t.z) < 1.05));
  warehouses.told = () => tellAll('There is no room for the second ramp of your warehouse. Clear 4 by 4 metres outside its other side wall');
  const taken = tiles => { for (const t of tiles) { const p = houses.has('base', t.x, t.z, 0), no = p && propped(p); if (no) return no; if (p && [beds, desks, tables, sawmills, wells, troughs].some(kit => kit.list.some(o => !o.y && (kit === tables ? tables.apart(o, t) < 0.95 : Math.max(Math.abs(o.x - t.x), Math.abs(o.z - t.z)) < 1.2)))) return 'Something is in the way'; } return null; };
  /** The mines, which can be placed from the build menu and on the map. */
  const minePlans = Object.keys(MINES).map(kind => ({ name: MINES[kind].name, needs: `${MINE.log} logs, ${MINE.plank} planks, ${MINE.stone} stones`, size: [4, 4], place: (x, z, turn) => { mines.lay(x, z, turn, kind); } })), pits = minePlans.map(plan => ({ ...plan, near: 3, ghost: ghostMine, size: [4, 4], check: (x, z, turn) => mines.check(x, z, turn, lying()) }));
  const builder = new Builder(scene, [
    { name: 'Crafting table', needs: `${TABLE.stick} sticks, ${TABLE.stone} stones`, ghost: ghostTable, size: [2, 1], check: (x, z, turn) => tables.check(x, z, lying(), turn, houses.list.filter(p => (p.type === 'door' || p.type === 'swing') && !p.level)), place: (x, z, turn) => tables.lay(x, z, turn) },
    { name: 'Vehicles', needs: 'carts, trucks, trailers', plans: [
      { name: 'Handcart', needs: `${CART.log} log, ${CART.plank} planks, ${CART.stick} sticks`, near: 2, ghost: ghostCart, size: [2, 3], ahead: 0.5, check: (x, z, turn) => carts.check(x, z, turn, lying()), place: (x, z, turn) => carts.lay(x, z, turn), anywhere: true },
      { name: 'Horse cart', needs: `${HORSE_CART.log} logs, ${HORSE_CART.plank} planks, ${HORSE_CART.stick} sticks`, near: 3.5, ghost: ghostWagon, size: [2, 6], ahead: 1, check: (x, z, turn) => carts.check(x, z, turn, lying(), true), place: (x, z, turn) => carts.lay(x, z, turn, true), anywhere: true },
      { name: 'Truck', needs: `${TRUCK.plank} planks, parts and electronics`, near: 3.6, ghost: () => ghostTruck(), size: [3, 6], check: (x, z, turn) => trucks.check(x, z, turn, lying()), place: (x, z, turn) => trucks.lay(x, z, turn), anywhere: true },
      { name: 'Small trailers', needs: 'tipper, logs, tank, home and more', plans: [
        { name: 'Trailer', needs: `${TRAILER.plank} planks, parts from machines`, near: 2.8, ghost: () => ghostTrailer(), size: [3, 5], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'trailer'), place: (x, z, turn) => trailers.lay(x, z, turn, 'trailer'), anywhere: true },
        { name: 'Small tanker trailer', needs: `${SMALL_TANK.panel} panels, parts from machines`, near: 2.8, ghost: () => ghostTrailer('smalltank'), size: [3, 5], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'smalltank'), place: (x, z, turn) => trailers.lay(x, z, turn, 'smalltank'), anywhere: true },
        { name: 'Small log trailer', needs: `${SMALL_LOG.beam} beams, ${SMALL_LOG.wheel} wheels`, near: 2.8, ghost: () => ghostTrailer('smalllog'), size: [3, 5], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'smalllog'), place: (x, z, turn) => trailers.lay(x, z, turn, 'smalllog'), anywhere: true },
        { name: 'Trailer home', needs: `for one worker, ${HOME.panel} panels, ${HOME.plank} planks, ${HOME.glass} glass`, near: 3.4, ghost: () => ghostTrailer('home'), size: [3, 6], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'home'), place: (x, z, turn) => trailers.lay(x, z, turn, 'home'), anywhere: true },
        { name: 'Small tipper trailer', needs: `${SMALL_TIP.panel} panels, parts from machines`, near: 2.8, ghost: () => ghostTrailer('smalltip'), size: [3, 5], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'smalltip'), place: (x, z, turn) => trailers.lay(x, z, turn, 'smalltip'), anywhere: true },
        { name: 'Header trailer', needs: `${HEAD_TRAILER.beam} beams, ${HEAD_TRAILER.wheel} wheels, ${HEAD_TRAILER.iron} iron bars`, near: 3.4, ghost: () => ghostTrailer('headtrailer'), size: [3, 7], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'headtrailer'), place: (x, z, turn) => trailers.lay(x, z, turn, 'headtrailer'), anywhere: true },
        { name: 'Sprayer', needs: `for the tractor, ${SPRAYER.panel} panels, parts`, near: 2.8, ghost: () => ghostTrailer('sprayer'), size: [3, 5], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'sprayer'), place: (x, z, turn) => trailers.lay(x, z, turn, 'sprayer'), anywhere: true } ] },
      { name: 'Semi-truck', needs: 'parts and electronics', near: 3.6, ghost: () => ghostTruck('semi'), size: [3, 6], check: (x, z, turn) => trucks.check(x, z, turn, lying()), place: (x, z, turn) => trucks.lay(x, z, turn, 'semi'), anywhere: true },
      { name: 'Semi-trailers', needs: 'long or short, flat or with a ramp', plans: [
        { name: 'Semi-trailer', needs: `${SEMI_TRAILER.plank} planks, parts from machines`, near: 5, ghost: () => ghostTrailer('semi'), size: [3, 10], ahead: 2, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'semi'), place: (x, z, turn) => trailers.lay(x, z, turn, 'semi'), anywhere: true },
        { name: 'Short semi-trailer', needs: `${SHORT_SEMI.plank} planks, parts from machines`, near: 4, ghost: () => ghostTrailer('shortsemi'), size: [3, 7], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'shortsemi'), place: (x, z, turn) => trailers.lay(x, z, turn, 'shortsemi'), anywhere: true },
        { name: 'Ramp semi-trailer', needs: `${RAMP_SEMI.iron} iron bars, parts from machines`, near: 5, ghost: () => ghostTrailer('rampsemi'), size: [3, 10], ahead: 2, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'rampsemi'), place: (x, z, turn) => trailers.lay(x, z, turn, 'rampsemi'), anywhere: true },
        { name: 'Short ramp semi-trailer', needs: `${SHORT_RAMP.iron} iron bars and parts`, near: 4, ghost: () => ghostTrailer('shortramp'), size: [3, 7], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'shortramp'), place: (x, z, turn) => trailers.lay(x, z, turn, 'shortramp'), anywhere: true } ] },
      { name: 'Dolly', needs: 'parts from machines', near: 3, ghost: () => ghostTrailer('dolly'), size: [3, 4], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'dolly'), place: (x, z, turn) => trailers.lay(x, z, turn, 'dolly'), anywhere: true },
      { name: 'Pickup', needs: `${PICKUP.plank} planks, parts and electronics`, near: 3.2, ghost: () => ghostTruck('pickup'), size: [2, 5], check: (x, z, turn) => trucks.check(x, z, turn, lying(), 'pickup'), place: (x, z, turn) => trucks.lay(x, z, turn, 'pickup'), anywhere: true },
      { name: 'Forklift, farm machines', needs: 'and what goes on them', plans: [
        { name: 'Forklift', needs: `${FORKLIFT.iron} iron bars, parts and electronics`, near: 3, ghost: () => ghostTruck('forklift'), size: [2, 3], check: (x, z, turn) => trucks.check(x, z, turn, lying(), 'forklift'), place: (x, z, turn) => trucks.lay(x, z, turn, 'forklift'), anywhere: true },
        { name: 'Tractor', needs: `${TRACTOR.panel} panels, parts and electronics`, near: 3, ghost: () => ghostTruck('tractor'), size: [2, 4], check: (x, z, turn) => trucks.check(x, z, turn, lying(), 'tractor'), place: (x, z, turn) => trucks.lay(x, z, turn, 'tractor'), anywhere: true },
        { name: 'Front loader', needs: `${LOADER.beam} beams, ${LOADER.panel} panels, ${LOADER.iron} iron bars`, near: 3, ghost: () => ghostTrailer('loader'), size: [2, 4], check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'loader'), place: (x, z, turn) => trailers.lay(x, z, turn, 'loader'), anywhere: true },
        { name: 'Log claw', needs: `${CLAW.beam} beams, ${CLAW.iron} iron bars`, near: 3, ghost: () => ghostTrailer('claw'), size: [2, 4], check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'claw'), place: (x, z, turn) => trailers.lay(x, z, turn, 'claw'), anywhere: true },
        { name: 'Seeder', needs: `${SEEDER.beam} beams, ${SEEDER.panel} panels, ${SEEDER.iron} iron bars`, near: 2.4, ghost: () => ghostTrailer('seeder'), size: [2, 2], check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'seeder'), place: (x, z, turn) => trailers.lay(x, z, turn, 'seeder'), anywhere: true },
        { name: 'Cultivator', needs: `${CULTIVATOR.beam} beams, ${CULTIVATOR.wheel} wheels, ${CULTIVATOR.iron} iron bars`, near: 2.8, ghost: () => ghostTrailer('cultivator'), size: [2, 4], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'cultivator'), place: (x, z, turn) => trailers.lay(x, z, turn, 'cultivator'), anywhere: true },
        { name: 'Harvester', needs: `${HARVESTER.panel} panels, parts and electronics`, near: 3.6, ghost: () => ghostTruck('harvester'), size: [3, 6], check: (x, z, turn) => trucks.check(x, z, turn, lying(), 'harvester'), place: (x, z, turn) => trucks.lay(x, z, turn, 'harvester'), anywhere: true },
        { name: 'Wheat header', needs: `${WHEAT_HEAD.beam} beam, ${WHEAT_HEAD.panel} panels, ${WHEAT_HEAD.iron} iron bars`, near: 3.2, ghost: () => ghostTrailer('wheathead'), size: [4, 2], check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'wheathead'), place: (x, z, turn) => trailers.lay(x, z, turn, 'wheathead'), anywhere: true },
        { name: 'Corn header', needs: `${CORN_HEAD.beam} beam, ${CORN_HEAD.panel} panels, ${CORN_HEAD.iron} iron bars`, near: 3.2, ghost: () => ghostTrailer('cornhead'), size: [4, 2], check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'cornhead'), place: (x, z, turn) => trailers.lay(x, z, turn, 'cornhead'), anywhere: true },
        { name: 'Root header', needs: `${ROOT_HEAD.beam} beams, ${ROOT_HEAD.panel} panel, ${ROOT_HEAD.iron} iron bars`, near: 3.2, ghost: () => ghostTrailer('roothead'), size: [4, 2], check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'roothead'), place: (x, z, turn) => trailers.lay(x, z, turn, 'roothead'), anywhere: true } ] },
      { name: 'Tippers, tankers, logs', needs: 'for one kind of load', plans: [
        { name: 'Tipper', needs: `${TIPPER.panel} panels, parts and electronics`, near: 3.6, ghost: () => ghostTruck('tipper'), size: [3, 6], check: (x, z, turn) => trucks.check(x, z, turn, lying()), place: (x, z, turn) => trucks.lay(x, z, turn, 'tipper'), anywhere: true },
        { name: 'Tipper trailer', needs: `${TIP_TRAILER.panel} panels, parts from machines`, near: 5, ghost: () => ghostTrailer('tiptrailer'), size: [3, 10], ahead: 2, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'tiptrailer'), place: (x, z, turn) => trailers.lay(x, z, turn, 'tiptrailer'), anywhere: true },
        { name: 'Short tipper trailer', needs: `${SHORT_TIP.panel} panels, parts from machines`, near: 4, ghost: () => ghostTrailer('shorttip'), size: [3, 7], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'shorttip'), place: (x, z, turn) => trailers.lay(x, z, turn, 'shorttip'), anywhere: true },
        { name: 'Tanker truck', needs: `${TANKER.panel} panels, parts and electronics`, near: 3.6, ghost: () => ghostTruck('tanker'), size: [3, 6], check: (x, z, turn) => trucks.check(x, z, turn, lying(), 'tanker'), place: (x, z, turn) => trucks.lay(x, z, turn, 'tanker'), anywhere: true },
        { name: 'Tanker trailer', needs: `${TANK_TRAILER.panel} panels, parts from machines`, near: 5, ghost: () => ghostTrailer('tanktrailer'), size: [3, 10], ahead: 2, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'tanktrailer'), place: (x, z, turn) => trailers.lay(x, z, turn, 'tanktrailer'), anywhere: true },
        { name: 'Short tanker trailer', needs: `${SHORT_TANK.panel} panels, parts from machines`, near: 4, ghost: () => ghostTrailer('shorttank'), size: [3, 7], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'shorttank'), place: (x, z, turn) => trailers.lay(x, z, turn, 'shorttank'), anywhere: true },
        { name: 'Log truck', needs: `${LOG_TRUCK.beam} beams, parts and electronics`, near: 3.6, ghost: () => ghostTruck('logtruck'), size: [3, 6], check: (x, z, turn) => trucks.check(x, z, turn, lying(), 'logtruck'), place: (x, z, turn) => trucks.lay(x, z, turn, 'logtruck'), anywhere: true },
        { name: 'Log semi-trailer', needs: `${LOG_SEMI.beam} beams, ${LOG_SEMI.wheel} wheels`, near: 5, ghost: () => ghostTrailer('logsemi'), size: [3, 10], ahead: 2, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'logsemi'), place: (x, z, turn) => trailers.lay(x, z, turn, 'logsemi'), anywhere: true },
        { name: 'Short log semi-trailer', needs: `${SHORT_LOG.beam} beams, ${SHORT_LOG.wheel} wheels`, near: 4, ghost: () => ghostTrailer('shortlog'), size: [3, 7], ahead: 1, check: (x, z, turn) => trailers.check(x, z, turn, lying(), 'shortlog'), place: (x, z, turn) => trailers.lay(x, z, turn, 'shortlog'), anywhere: true } ] },
    ] },
    { name: 'Well', needs: `${WELL.stone} stones, ${WELL.log} logs, ${WELL.plank} planks`, near: 2, ghost: ghostWell, size: [2, 2], check: (x, z, turn) => wells.check(x, z, turn, lying()), place: (x, z, turn) => wells.lay(x, z, turn) },
    { name: 'Sawmill', needs: `${SAWMILL.log} logs, ${SAWMILL.stick} sticks, ${SAWMILL.stone} stones`, near: 2, ghost: ghostSawmill, size: [3, 2], check: (x, z, turn) => sawmills.check(x, z, turn, lying()), place: (x, z, turn) => sawmills.lay(x, z, turn) },
    { name: 'House', needs: 'walls, floors, roofs', plans: [{ name: 'Wood parts', title: 'House', needs: 'walls, floors, roofs', plans: houseParts }, { name: 'Stone parts', title: 'Stone house', needs: 'the same in stone', plans: stoneParts }, gatePlan] },
    { name: 'Furniture', needs: 'racks, bed, desk, table', plans: [{ name: 'Tool rack', needs: `${RACK.plank} plank, ${RACK.stick} sticks`, once: true, near: 1.2, ghost: () => racks.ghost(), find: (camera, pos, yaw, quarters, spot) => racks.find(camera, pos, yaw, quarters, spot, lying()), place: found => racks.lay(found), anywhere: true },
      { name: 'Bed', needs: `${BED.plank} planks, ${BED.stick} sticks, ${BED.wool} wool`, near: 1.5, ghost: ghostBed, size: [1, 2], check: (x, z, turn) => beds.check(x, z, turn, lying(), houses.list.filter(p => (p.type === 'door' || p.type === 'swing') && !p.level)), place: (x, z, turn) => beds.lay(x, z, turn) },
      { name: 'Office desk', needs: `${DESK.plank} planks, ${DESK.stick} sticks, ${DESK.wool} wool`, near: 1.8, storeys: true, ghost: ghostDesk, size: [2, 2], check: (x, z, turn, y) => desks.check(x, z, turn, lying(), houses.list.filter(p => p.type === 'door' || p.type === 'swing'), y), place: (x, z, turn, y) => desks.lay(x, z, turn, y) },
      { name: 'Restaurant table', needs: `${FITTINGS.table.cost.plank} planks, ${FITTINGS.table.cost.stick} sticks`, near: 1.8, ghost: ghostDinner, size: [2, 2], check: (x, z, turn) => diners.check(x, z, turn, lying()), place: (x, z, turn) => { diners.lay('table', x, z, turn); return 'It has seats for 4 workers'; } },
      { name: 'Fuel rack', needs: `${FUEL_RACK.iron} iron bars, for 2 canisters`, once: true, near: 1.2, ghost: () => racks.ghost('fuel'), find: (camera, pos, yaw, quarters, spot) => racks.find(camera, pos, yaw, quarters, spot, lying(), 'fuel'), place: found => racks.lay({ ...found, fuel: true }), anywhere: true },
      { name: 'Hose rack', needs: `${HOSE_RACK.iron} iron bars, for 2 hoses`, once: true, near: 1.2, ghost: () => racks.ghost('hose'), find: (camera, pos, yaw, quarters, spot) => racks.find(camera, pos, yaw, quarters, spot, lying(), 'hose'), place: found => racks.lay({ ...found, hose: true }), anywhere: true },
      { name: 'Parts rack', needs: `${PARTS_RACK.plank} planks, ${PARTS_RACK.iron} iron bars, for 3 vehicle parts`, once: true, near: 1.2, ghost: () => racks.ghost('part'), find: (camera, pos, yaw, quarters, spot) => racks.find(camera, pos, yaw, quarters, spot, lying(), 'part'), place: found => racks.lay({ ...found, spare: true }), anywhere: true },
      { name: 'Header rack', needs: `${HEAD_RACK.beam} beams, ${HEAD_RACK.iron} iron bars, for a forklift`, near: 2.6, ghost: () => ghostTrailer('headrack'), size: [4, 2], check: (x, z, turn) => (houses.ceiling(x, z, groundAt(x, z)) < 5 ? 'It is too high for this roof' : null) ?? trailers.check(x, z, turn, lying(), 'headrack'), place: (x, z, turn) => trailers.lay(x, z, turn, 'headrack') }] },
    { name: 'Industry', needs: 'mines, furnace, poles', plans: [
      ...pits.slice(0, 4),
      { name: 'Furnace', needs: `${FURNACE.stone} stones, 1 foundation`, near: 2, ghost: ghostFurnace, size: [2, 2], cell: 2, check: (x, z, turn) => furnaces.check(x, z, turn, [...lying(), ...bushes.near]) ?? taken([{ x, z }]),
        ask: (x, z) => askBase(furnaces.bare(x, z) ? 1 : 0), place: (x, z, turn, picked) => { furnaces.lay(x, z, turn, { set: freshSet(), mat: picked?.mat ?? null }); say(`Furnace: ${houses.done(houses.has('base', x, z, 0)) ? '' : 'finish the foundation first, then '}bring ${FURNACE.stone} stones`); } },
      { name: 'Bunker', needs: `${BUNKER.stone} stones`, near: 3.4, ghost: ghostBunker, size: [4, 4], check: (x, z, turn) => bunkers.check(x, z, turn, lying()), place: (x, z, turn) => { bunkers.lay(x, z, turn); say(`Bunker: bring ${BUNKER.stone} stones to it`); } },
      { name: 'Power pole', needs: `${POWERED.pole.cost.log} log`, near: 1.4, ghost: () => ghostPower('pole'), size: [0, 0], corner: true, check: (x, z, turn) => power.check('pole', x, z, turn, lying()), place: (x, z, turn) => power.lay('pole', x, z, turn) },
      ...pits.slice(4),      // the later ones at the end, so that the numbers of the others stay
      { name: 'Light pole', needs: `${LAMP.beam} frame beam, ${LAMP.glass} glass, ${LAMP.wire} copper wire`, near: 1.4, ghost: () => ghostPower('lamp'), size: [0, 0], corner: true, check: (x, z, turn) => power.check('lamp', x, z, turn, lying()), place: (x, z, turn) => power.lay('lamp', x, z, turn) },
    ] },
    belts.plan(cells => builder.keep(cells), () => [...lying(), ...bushes.near], text => say(text), coarse),
    { name: 'Fences and troughs', needs: 'for animals', plans: [...fenceParts, ...Object.entries(TROUGHS).map(([kind, { name, cost }]) => ({ name, needs: kind === 'food' ? `${cost.plank} planks, ${cost.stick} sticks` : `${cost.stone} stones`, near: 1.6, ghost: () => ghostTrough(kind), size: [2, 1], slide: true, check: (x, z, turn) => troughs.check(x, z, turn, lying(), houses.list.filter(p => !p.level && (p.type === 'door' || p.type === 'swing' || p.type === 'wicket'))), place: (x, z, turn) => troughs.lay(x, z, turn, kind) }))] },
    { name: 'Campfire', needs: `${NEEDS.stone} stones, ${NEEDS.stick} sticks`, ghost: ghostFire, size: [1, 1], check: (x, z) => fires.check(x, z, lying()), place: (x, z) => fires.lay(x, z) },
  ], open => { if (!coarse && input.active) input.cursor(open || lap.open); });
  /** The buildings that are placed on the map. They are only there, not in the build menu, except for the mines. */
  const mapPlans = [], energy = [];      // energy: what makes power and fuel, a group of its own
  // From the map they can be far from the player, so what lies there is looked up around the place itself.
  const things = (x, z) => [...items.loose.filter(o => Math.hypot(o.x - x, o.z - z) < 8), ...planting.list, ...fields.list, ...bushes.at(x, z)];
  const mapped = plan => ({ ...plan, zoom: 11, check: (x, z, turn) => plan.check(x, z, turn, things(x, z)) }), refinery = unitPlans.find(p => p.name === 'Refinery'), crafter = unitPlans.find(p => p.name === 'Electric crafter'), mill = unitPlans.find(p => p.name === 'Powder mill'); for (const plan of unitPlans) if (plan !== refinery && plan !== crafter && plan !== mill) mapPlans.push(mapped(plan));
  const homes = []; mapPlans.push({ name: 'Homes, restaurant, barn', needs: 'for workers and animals', plans: homes });
  for (const plan of [...homePlans(), ...homePlans('stone')]) {
    let at = null;
    homes.push({ ...plan, zoom: 11, check: (x, z, turn) => { at = { x, z, turn }; return plan.check(x, z, turn, things(x, z)); },
      blockers: () => { const { x, z, turn } = at, s = Math.sin(turn), c = Math.cos(turn), [w, l] = plan.size, own = o => [(o.x - x) * c - (o.z - z) * s, (o.x - x) * s + (o.z - z) * c]; return [...obstaclesNear(x, z), ...things(x, z).map(o => ({ x: o.x, z: o.z, r: 0.12 }))].filter(o => { const [a, b] = own(o); return !o.house && Math.abs(a) < w / 2 + o.r && Math.abs(b) < l / 2 + o.r; }); } });
  }
  // A restaurant: the hall and its kitchen. The tables are in the build menu.
  for (const mat of [undefined, 'stone']) {
    let at = null; const near = (x, z) => [...items.loose.filter(o => Math.hypot(o.x - x, o.z - z) < 9), ...planting.list, ...fields.list, ...bushes.at(x, z)], fitted = { ...DINER, beds: [0] }, needs = bases => needsOfHome(fitted, mat, FITTINGS.kitchen.cost, null, bases), name = mat ? 'Stone restaurant' : 'Restaurant';
    homes.push({ name, needs: `${needs()}, ${tilesOfHome(DINER, 0, 0, 0).length} ${mat ? 'stone ' : ''}foundations`, size: DINER.size, cell: 2, floor: true, zoom: 12, draw: drawDiner, labels: [[0, 6, 'Way in'], [2, -6, 'Food']],
      check: (x, z, turn) => { at = { x, z, turn }; const tiles = tilesOfHome(DINER, x, z, turn); if (belts.across(tiles.map(t => [t.x, t.z]))) return 'A conveyor is in the way'; let no = houses.checkHome(DINER, x, z, turn, near(x, z), mat, 'stone restaurant') ?? taken(tiles); if (!no) for (const t of tiles) if (no = builder.keep({ x: t.x, z: t.z, hw: 0.95, hl: 0.95 })) break; return no; },
      blockers: () => [...obstaclesNear(at.x, at.z), ...near(at.x, at.z).map(o => ({ x: o.x, z: o.z, r: 0.12 }))].filter(o => { const s = Math.sin(at.turn), c = Math.cos(at.turn), a = (o.x - at.x) * c - (o.z - at.z) * s, b = (o.x - at.x) * s + (o.z - at.z) * c; return !o.house && Math.abs(a) < 3 + o.r && Math.abs(b) < 5 + o.r; }),
      ask: mat ? null : (x, z, turn) => askBase(missing(DINER, x, z, turn)),
      place: (x, z, turn, picked) => { const set = freshSet(), under = mat ?? picked?.mat ?? undefined, bases = Array(missing(DINER, x, z, turn)).fill(under ? 'stone base' : 'base'); houses.layHome(DINER, mat, x, z, turn, set, under); diners.lay('kitchen', x, z, turn, set); return `${name} placed. Bring ${needs(bases)}. Tables are in B, Furniture`; } });
  }
  // The barn and the coop, see BARNS in houses.js, with their troughs.
  for (const [kind, plan] of Object.entries(BARNS)) {
    let at = null; const [w, l] = plan.size, dry = plan.parts.filter(([form]) => form !== 'base'), extra = {}; for (const [what] of plan.troughs) for (const [k, n] of Object.entries(TROUGHS[what].cost)) extra[k] = (extra[k] ?? 0) + n;
    const needs = n => needsOfHome({ parts: dry, beds: [0], racks: [] }, undefined, extra, null, Array(n).fill('stone base')), near = (x, z) => [...items.loose.filter(o => Math.hypot(o.x - x, o.z - z) < 12), ...planting.list, ...fields.list, ...bushes.at(x, z)];
    const seen = o => { const s = Math.sin(at.turn), c = Math.cos(at.turn); return [(o.x - at.x) * c - (o.z - at.z) * s, (o.x - at.x) * s + (o.z - at.z) * c]; }, run = () => { const s = Math.round(Math.sin(at.turn)), c = Math.round(Math.cos(at.turn)); return plan.run.map(([a, b]) => ({ x: at.x + c * a + s * b, z: at.z - s * a + c * b })); };
    const trees = () => { const [front, back, wide] = kind === 'barn' ? [3, 3, 2] : kind === 'coop' ? [1.5, 0, 3] : [2, 2, 1]; return obstaclesNear(at.x, at.z).filter(o => { if (!o.tree) return false; const [a, b] = seen(o); return Math.abs(a) < wide + o.r && b < l / 2 + front + o.r && (b > l / 2 - (kind === 'coop' ? 6 : 0) || back && b < -l / 2 && b > -l / 2 - back - o.r); }); };      // in the run, and in front of the gates
    homes.push({ name: plan.name, needs: needs(plan.parts.length - dry.length), size: plan.size, cell: 2, floor: true, zoom: 12, draw: drawBarn(kind), labels: [[0, l / 2 + 1.6, { barn: 'Gates', coop: 'Fence gate', greenhouse: 'Gate' }[kind]], ...(kind === 'coop' ? [] : [[0, -l / 2 - 1.6, kind === 'barn' ? 'Gates' : 'Gate']])],
      check: (x, z, turn) => {
        at = { x, z, turn }; const tiles = tilesOfHome(plan, x, z, turn), out = run(), all = [...tiles, ...out]; if (belts.across(all.map(t => [t.x, t.z]))) return 'A conveyor is in the way';
        if (out.some(t => houses.has('base', t.x, t.z, 0))) return kind === 'coop' ? 'The run has to be on grass' : 'The beds have to be on grass'; if (out.some(t => [...obstaclesNear(t.x, t.z).filter(o => !o.house), ...near(x, z).map(o => ({ x: o.x, z: o.z, r: 0.12 }))].some(o => Math.abs(o.x - t.x) < 1 + o.r && Math.abs(o.z - t.z) < 1 + o.r))) return 'Something is in the way';
        let no = houses.checkHome(plan, x, z, turn, near(x, z), 'stone', plan.name.toLowerCase()) ?? taken(tiles) ?? (trees().length ? 'A tree is in the way' : null); if (!no) for (const t of all) if (no = builder.keep({ x: t.x, z: t.z, hw: 0.95, hl: 0.95 })) break; return no;
      },
      blockers: () => [...obstaclesNear(at.x, at.z), ...near(at.x, at.z).map(o => ({ x: o.x, z: o.z, r: 0.12 }))].filter(o => { const [a, b] = seen(o); return !o.house && Math.abs(a) < w / 2 + o.r && Math.abs(b) < l / 2 + o.r; }).concat(trees()),
      place: (x, z, turn) => { const set = freshSet(), n = missing(plan, x, z, turn); houses.layHome(plan, 'stone', x, z, turn, set, 'stone'); barns.lay(kind, x, z, turn, set); return `${plan.name} placed. Bring ${needs(n)}`; } });
  }
  // The silo is only placed here, together with its foundations and the belt that leads into it.
  {
    let at = null; const around = (x, z) => [...items.loose.filter(o => Math.hypot(o.x - x, o.z - z) < 12), ...planting.list, ...fields.list, ...bushes.at(x, z)], { beam, plank } = LONG;
    const store = []; mapPlans.push({ name: 'Storage', needs: 'warehouse, silo, garages', plans: store });
    store.push(warehousePlan()); store.push({ name: 'Silo', needs: `${beam} beams, ${plank} planks, 12 stone foundations`, size: [12, 4], cell: 2, floor: true, zoom: 14, labels: [[-4, 3.6, 'Unload'], [4, 3.6, 'Load'], [-0.5, -3.6, 'Belts']], draw: drawSilo,
      check: (x, z, turn) => { const lie = around(x, z); at = { x, z, turn }; const tiles = tilesOf({ x, z, turn, long: true }); if (belts.across(tiles)) return 'A conveyor is in the way'; let no = silos.check(x, z, turn, lie, true); if (!no) for (const [a, b] of tiles) if (no = builder.keep({ x: a, z: b, hw: 0.95, hl: 0.95 })) break; return no; },
      blockers: () => { const s = Math.sin(at.turn), c = Math.cos(at.turn); return [...obstaclesNear(at.x, at.z).filter(o => !o.house), ...around(at.x, at.z).map(o => ({ x: o.x, z: o.z, r: 0.12 }))].filter(o => { const a = (o.x - at.x) * c - (o.z - at.z) * s, b = (o.x - at.x) * s + (o.z - at.z) * c; return Math.abs(a) < 6 + o.r && Math.abs(b) < 2 + o.r; }); },
      place: (x, z, turn) => { const set = freshSet(); silos.lay(x, z, turn, set, true); belts.layHatch({ x, z, turn }); return `Silo placed. Finish the stone foundations first, then bring ${beam} frame beams and ${plank} planks`; } });
    store.push(...garagePlans());
  }
  {
    let at = null; const around = (x, z) => [...items.loose.filter(o => Math.hypot(o.x - x, o.z - z) < 12), ...planting.list, ...fields.list, ...bushes.at(x, z)], needs = `${MARKET.log} logs, ${MARKET.plank} planks and ${MARKET.stick} sticks`;
    mapPlans.push({ name: 'Market', needs: `${needs.replace(' and', ',')}, 26 foundations`, size: [4, 2], cell: 2, floor: true, zoom: 11, draw: drawMarket,
      check: (x, z, turn) => { at = { x, z, turn }; let no = markets.check(x, z, turn, around(x, z)); if (!no) for (const [a, b] of markets.floor(at)) if (no = builder.keep({ x: a, z: b, hw: 1, hl: 1 })) break; return no; },
      blockers: () => markets.blockers(at, around(at.x, at.z)),
      ask: (x, z, turn) => askBase(markets.bare({ x, z, turn })),
      place: (x, z, turn, picked) => { markets.lay(x, z, turn, freshSet(), picked?.mat); return `Market placed. Finish the two foundations under the stall first, then bring ${needs}`; } });
  }
  {
    let at = null; const plans = minePlans.map(plan => ({ ...plan, zoom: 11, draw: drawMine, labels: [[-0.5, 5, 'Way in']], check: (x, z, turn) => { at = { x, z, turn }; return mines.check(x, z, turn, things(x, z)); },
      blockers: () => [...obstaclesNear(at.x, at.z), ...things(at.x, at.z).map(o => ({ x: o.x, z: o.z, r: 0.12 }))].filter(o => Math.abs(o.x - at.x) < 2 + o.r && Math.abs(o.z - at.z) < 2 + o.r) }));
    mapPlans.push({ name: 'Mines', needs: 'stone, ores, coal, sand', plans });
  }
  {
    const { iron, wire, plank } = POWERED.generator.cost, needs = `${iron} iron bars, ${wire} copper wires`; let at = null;
    energy.push({ name: 'Generator', needs: `${iron} iron bars, ${wire} wires, ${plank} planks`, size: [2, 2], cell: 2, floor: true, zoom: 11, check: (x, z, turn) => { at = { x, z, turn }; return power.check('generator', x, z, turn, things(x, z)) ?? taken([{ x, z }]) ?? notForHall(x, z); }, blockers: () => power.blockers(at.x, at.z, at.turn, things(at.x, at.z)),
      place: (x, z, turn) => { power.lay('generator', x, z, turn, freshSet()); return `Generator placed. Finish the stone foundation first, then bring ${needs} and ${plank} planks`; } });
  }
  {
    const { beam, steel, iron, wire } = POWERED.pump.cost; let at = null; const [w, l] = HALF.map(n => n * 2);
    mapPlans.push({ name: 'Power and oil', needs: 'generators, oil, gas station', plans: energy });
    energy.push({ name: 'Oil pump', needs: `${beam} beams, ${steel} steel, ${iron} iron, ${wire} wires`, size: [w, l], cell: 2, floor: true, zoom: 11, draw: drawPump, labels: [[HALF[0] - 1, HALF[1] + 0.8, 'Barrels']], check: (x, z, turn) => { at = { x, z, turn }; return power.check('pump', x, z, turn, things(x, z)); }, blockers: () => power.blockers(at.x, at.z, at.turn, things(at.x, at.z), 'pump'),
      place: (x, z, turn) => { power.lay('pump', x, z, turn, freshSet()); return `Oil pump placed. Finish the ${POWERED.pump.tiles.length} stone foundations first, then bring ${beam} frame beams, ${steel} steel bars, ${iron} iron bars and ${wire} copper wires`; } });
    energy.push(mapped(refinery));
  }
  {
    const { engine, tank, wire, plank } = POWERED.fuelgen.cost; let at = null;
    energy.push({ name: 'Fuel generator', needs: `${engine} small engine, ${tank} medium fuel tank, ${wire} wires, ${plank} planks`, size: [2, 2], cell: 2, floor: true, zoom: 11, check: (x, z, turn) => { at = { x, z, turn }; return power.check('fuelgen', x, z, turn, things(x, z)) ?? taken([{ x, z }]) ?? notForHall(x, z); }, blockers: () => power.blockers(at.x, at.z, at.turn, things(at.x, at.z)),
      place: (x, z, turn) => { power.lay('fuelgen', x, z, turn, freshSet()); return `Fuel generator placed. Finish the stone foundation first, then bring a small engine, a medium fuel tank, ${wire} copper wires and ${plank} planks`; } });
  }
  energy.push(mapped(crafter), mapped(mill));
  {
    const { beam, steel, hose, screen } = POWERED.station.cost, around = (x, z) => [...items.loose.filter(o => Math.hypot(o.x - x, o.z - z) < 12), ...planting.list, ...fields.list, ...bushes.at(x, z)]; let at = null;
    // Trees where trucks drive into the lanes and out of them, and those that would grow through the roof.
    const gates = () => { const s = Math.sin(at.turn), c = Math.cos(at.turn), all = new Set([-3, 3].flatMap(a => [-11, 3, 11].flatMap(b => obstaclesNear(at.x + c * a + s * b, at.z - s * a + c * b)))); return [...all].filter(o => { const dx = o.x - at.x, dz = o.z - at.z, a = dx * c - dz * s, b = Math.abs(dx * s + dz * c); return o.tree && (Math.abs(a) < 5 && b > 9 && b < 12.5 || Math.abs(a) < 6 && b <= 9); }); };
    energy.push({ name: 'Gas station', needs: `${beam} beams, ${steel} steel, ${hose} hoses, ${screen} screens`, size: STATION_HALF.map(n => n * 2), cell: 2, floor: true, zoom: 13, draw: drawStation, labels: [[0, 10, 'Pumps'], [0, -10, 'Tank']],
      check: (x, z, turn) => {
        at = { x, z, turn }; const s = Math.round(Math.sin(turn)), c = Math.round(Math.cos(turn)), tiles = STATION_TILES.map(([a, b]) => [x + c * a + s * b, z - s * a + c * b]); if (belts.across(tiles)) return 'A conveyor is in the way';
        let no = power.check('station', x, z, turn, around(x, z)) ?? (gates().length ? 'A tree is in the way' : null); if (!no) for (const [a, b] of tiles) if (no = builder.keep({ x: a, z: b, hw: 0.95, hl: 0.95 })) break; return no;
      },
      blockers: () => [...power.blockers(at.x, at.z, at.turn, around(at.x, at.z), 'station'), ...gates()],
      place: (x, z, turn) => { power.lay('station', x, z, turn, freshSet()); return `Gas station placed. Finish the ${STATION_TILES.length} stone foundations first, then bring ${beam} frame beams, ${steel} steel bars, ${hose} hoses and ${screen} screens`; } });
  }
  /** The hall with an open front, where forklifts load what stands along it. On the map its middle is that of the hall with the ramp at its side. */
  function warehousePlan() {
    let at = null; const hall = (x, z, turn) => { const s = Math.round(Math.sin(turn)), c = Math.round(Math.cos(turn)); return { x: x + c + s, z: z - s + c, turn }; }, bases = tilesOfHome(HALL, 0, 0, 0).length, dry = HALL.parts.filter(([form]) => form !== 'base'), needs = n => needsOfHome({ ...HALL, parts: dry }, undefined, BED, RACK, Array(n).fill('stone base'));
    const near = (x, z) => [...items.loose.filter(o => Math.hypot(o.x - x, o.z - z) < 16), ...planting.list, ...fields.list, ...bushes.at(x, z)], seen = (o, { x, z, turn }) => { const s = Math.sin(turn), c = Math.cos(turn); return [(o.x - x) * c - (o.z - z) * s, (o.x - x) * s + (o.z - z) * c]; };
    // Trees where trucks drive into the lane, or the forklift to its ramps.
    const yard = w => [[-10, 6], [8, 6], [0, 6], [12, 0], [-14, 0]].flatMap(([a, b]) => { const s = Math.sin(w.turn), c = Math.cos(w.turn); return obstaclesNear(w.x + c * a + s * b, w.z - s * a + c * b); }).filter(o => { if (!o.tree) return false; const [a, b] = seen(o, w); return a > -15 && a < 13 && b > 4 && b < 8 + o.r || (a > 8 && a < 15 || a < -10 && a > -17) && Math.abs(b) < 2 + o.r; });
    return { name: 'Warehouse', needs: needs(bases), size: HALL.size, cell: 2, floor: true, zoom: 13, draw: drawWarehouse, labels: [[0, 10, 'Trucks'], [11, -2, 'Ramp'], [-11, -2, 'Ramp']],
      check: (x, z, turn) => { const w = at = hall(x, z, turn), tiles = tilesOfHome(HALL, w.x, w.z, turn); if (belts.across(tiles.map(t => [t.x, t.z]))) return 'A conveyor is in the way'; let no = houses.checkHome(HALL, w.x, w.z, turn, near(x, z), 'stone', 'warehouse') ?? taken(tiles) ?? (yard(w).length ? 'A tree is in the way of the trucks' : null); if (!no) for (const t of tiles) if (no = builder.keep({ x: t.x, z: t.z, hw: 0.95, hl: 0.95 })) break; return no; },
      blockers: () => [...obstaclesNear(at.x, at.z), ...near(at.x, at.z).map(o => ({ x: o.x, z: o.z, r: 0.12 }))].filter(o => { const [a, b] = seen(o, at); return !o.house && Math.abs(a + 1) < (Math.abs(b) < 2 + o.r ? 13 : 9) + o.r && b > HALL.back - o.r && b < 8 + o.r; }).concat(yard(at)),
      place: (x, z, turn) => { const w = hall(x, z, turn), set = freshSet(), n = missing(HALL, w.x, w.z, turn); houses.layHome(HALL, 'stone', w.x, w.z, turn, set, 'stone'); warehouses.lay(w.x, w.z, turn, set); return `Warehouse placed. Bring ${needs(n)}`; } };
  }
  /** The garages, see GARAGES in houses.js. */
  function garagePlans() {
    return Object.entries(GARAGES).map(([kind, plan]) => {
      let at = null; const dry = plan.parts.filter(([form]) => form !== 'base'), needs = n => needsOfHome({ parts: dry, beds: [], racks: plan.shelves }, undefined, BED, PARTS_RACK, Array(n).fill('stone base')), [w, l] = plan.size, wide = Math.max(...plan.lanes) + 2;
      const near = (x, z) => [...items.loose.filter(o => Math.hypot(o.x - x, o.z - z) < 16), ...planting.list, ...fields.list, ...bushes.at(x, z)], seen = (o, { x, z, turn }) => { const s = Math.sin(turn), c = Math.cos(turn); return [(o.x - x) * c - (o.z - z) * s, (o.x - x) * s + (o.z - z) * c]; };
      // Trees in front of the gates, where vehicles come out.
      const yard = g => (plan.through ? [1, -1] : [1]).flatMap(e => plan.lanes.flatMap(a => { const b = e * (l / 2 + 2), s = Math.sin(g.turn), c = Math.cos(g.turn); return obstaclesNear(g.x + c * a + s * b, g.z - s * a + c * b); })).filter(o => { if (!o.tree) return false; const [a, b] = seen(o, g), out = plan.through ? Math.abs(b) : b; return Math.abs(a) < wide + o.r && out > l / 2 && out < l / 2 + 4 + o.r; });
      return { name: plan.name, needs: needs(plan.parts.length - dry.length), size: plan.size, cell: 2, floor: true, zoom: kind === 'big' ? 13 : 12, draw: drawGarage(kind), labels: plan.through ? [[0, l / 2 + 3, 'Gates'], [0, -l / 2 - 3, 'Gates']] : [[0, l / 2 + 3, plan.lanes.length > 1 ? 'Gates' : 'Gate']],
        check: (x, z, turn) => { at = { x, z, turn }; const tiles = tilesOfHome(plan, x, z, turn); if (belts.across(tiles.map(t => [t.x, t.z]))) return 'A conveyor is in the way'; let no = houses.checkHome(plan, x, z, turn, near(x, z), 'stone', 'garage') ?? taken(tiles) ?? (yard(at).length ? 'A tree is in the way of the gates' : null); if (!no) for (const t of tiles) if (no = builder.keep({ x: t.x, z: t.z, hw: 0.95, hl: 0.95 })) break; return no; },
        blockers: () => [...obstaclesNear(at.x, at.z), ...near(at.x, at.z).map(o => ({ x: o.x, z: o.z, r: 0.12 }))].filter(o => { const [a, b] = seen(o, at); return !o.house && Math.abs(a) < w / 2 + o.r && Math.abs(b) < l / 2 + o.r; }).concat(yard(at)),
        place: (x, z, turn) => {
          const set = freshSet(), n = missing(plan, x, z, turn), s = Math.round(Math.sin(turn)), c = Math.round(Math.cos(turn)); houses.layHome(plan, 'stone', x, z, turn, set, 'stone'); garages.lay(kind, x, z, turn, set);
          // A shelf that would hang on a neighbour's window goes to the closest free wall, those behind the lane last.
          const plain = ([a, b]) => houses.has('wall', x + c * a + s * b, z - s * a + c * b, 0)?.type === 'wall', spare = plan.shelves.map(([a, b]) => a + ',' + b), hung = plan.shelves.filter(plain);
          const others = plan.parts.filter(([form, a, b, level]) => form === 'wall' && !level && (Math.abs(a) === w / 2 || b === -l / 2) && !spare.includes(a + ',' + b) && plain([a, b])).map(([, a, b]) => [a, b, a === -w / 2 ? Math.PI / 2 : a === w / 2 ? -Math.PI / 2 : 0]).sort((p, q) => (Math.abs(q[0]) - Math.abs(p[0])) || q[1] - p[1]);
          hung.push(...others.slice(0, plan.shelves.length - hung.length));
          for (const [a, b, q] of hung) { const wx = x + c * a + s * b, wz = z - s * a + c * b; if (houses.has('wall', wx, wz, 0)?.type === 'wall') racks.lay({ mount: 'wall', x: wx + Math.sin(turn + q) * 0.095, z: wz + Math.cos(turn + q) * 0.095, turn: turn + q, base: BASE, wall: [wx, wz, 0].join(), set, spare: true }); }
          return `${plan.name} placed. Bring ${needs(n)}`;
        } };
    });
  }
  function notForHall(x, z) { return markets.covers(x, z) ? 'Keep the parking area free' : halls.why(x, z) ?? power.area(x, z); }
  // Foundations can go on the parking area of a market.
  builder.keep = (cells, up) => (up ? null : fields.keep(cells)) ?? (builder.mode === 'place' && builder.plan?.base ? null : markets.keep(cells)) ?? halls.keep(cells, up) ?? power.keep(cells) ?? tower.keep(cells) ?? (up ? null : silos.keep(cells));
  /** Where a hole would be dug, see find in planting.js. */
  const holeAt = (at, y = player.pos.y) => { const f = planting.find(at, y, [...items.near, ...bushes.near]); if (!f.problem && markets.covers(f.x, f.z, 0.5)) f.problem = 'Keep the parking area free'; f.problem ??= halls.why(f.x, f.z, 0.5) ?? power.area(f.x, f.z, 0.5) ?? (fields.at(f.x, f.z) ? 'A field is in the way' : null); return f; };
  /** Where the hoe would make a field, see find in fields.js. */
  const fieldAt = at => { const f = fields.find(at, player.pos.y, [...planting.list, ...bushes.near]); if (f && !f.problem && !f.again) f.problem = markets.covers(f.x, f.z, 0.5) ? 'Keep the parking area free' : houses.list.some(p => !p.level && !FENCES.includes(p.type) && Math.abs(p.x - f.x) < 1.6 && Math.abs(p.z - f.z) < 1.6) ? 'Something is in the way' : halls.why(f.x, f.z, 0.5); return f; };
  /** The build menu and placing the ghost. */
  function building(wantsUse, cancel, wantsBuild, { click, digit }) {
    const yes = wantsUse || click === 1, no = wantsBuild || cancel || click === 2;
    if (builder.mode === 'menu') {
      if (digit) builder.choose(digit - 1); else if (no) builder.back(); else if (yes) builder.choose(builder.chosen);
      deskNote(noteFor > 0 ? note : ''); return tell(null, null, desk?.lap ? null : desk && !desk.w ? 'Get up' : desk || builder.up ? 'Back' : 'Cancel');
    }
    builder.aim(camera, player.pos, view.yaw, settings.firstPerson ? 0 : view.side);
    if (no) { builder.close(); return tell(null); }
    if (yes && builder.place()) { if (builder.asked) return tell(null, null, 'Cancel'); player.land = 0.7; return tell(null); }
    const wheel = !builder.problem && builder.plan.wheel?.(builder.found);
    tell((builder.problem ? `<span>${builder.problem}</span> ` : `<b>Click</b> ${builder.plan.word?.() ?? 'Place it here'} `) + (builder.plan.word && !builder.plan.turns ? '' : `<b>Wheel</b> ${wheel ? wheel.word : 'Turn'} `) + `<b>Right click</b> ${builder.plan.find && !builder.plan.once ? 'Stop' : 'Cancel'}` + (wheel ? ` <span class="info">${wheel.info}</span>` : ''), builder.problem ? null : 'Place', 'Cancel', builder.problem ?? (wheel ? wheel.touch : undefined));
  }
  const LIKES = 'It likes berries', LATER_FOOD = `It isn't hungry. It eats again at ${EATS / 60}:00`;
  // What a menu says about kinds of things.
  const grain = kind => kind === 'wheat', kernels = kind => kind === 'corn', swill = kind => SWILL.includes(kind), carrots = kind => kind === 'carrot', treat = kind => kind === 'berries';      // treat: what makes a grown animal ready for a baby
  const a = kind => kind === 'shears' ? nameOf(kind) : (/^[aeiou]/.test(nameOf(kind)) ? 'an ' : 'a ') + nameOf(kind);
  const many = kind => isMass(kind) ? nameOf(kind) : namesOf(kind), some = (n, kind) => `${n} ${n === 1 ? nameOf(kind) : many(kind)}`;
  /** The backpack that is looked at, on the ground or on a vehicle: [it, list, vehicle]. */
  let packAt = null;
  const packThere = ([it, kit, c]) => kit ? c.load.includes(it) : items.loose.includes(it);
  const offPack = ([it, kit, c]) => { if (kit) kit.off(c, it); else items.forget(it); player.land = 0.6; heldFor = 0; };
  /** Takes it into the hands with everything in it, or puts it on the back. */
  function liftPack(sack) { if (!items.room('backpack')) return say('Your hands are full'); offPack(sack); items.give('backpack', player.pos.x, player.pos.z, sack[0].wear); player.hold(items.inHands); }
  function shoulderPack(sack) { if (bag.on) return say('You already wear a backpack'); offPack(sack); bag.wear(true, sack[0].wear || 0); say(WORN()); }
  const WORN = () => coarse ? 'Tap the backpack button to take it in your hands' : 'The backpack is on your back';
  /** Between the back and the hands. */
  function wearPack() { if (bag.on) return say('You already wear a backpack'); const id = items.wear[items.order.findLast(h => items.held[h] === 'backpack')] || 0; items.use(k => k === 'backpack'); bag.wear(true, id); player.hold(items.inHands); player.land = 0.5; heldFor = 0; say(WORN()); }
  function unwearPack() { if (!items.room('backpack')) return say('Empty a hand to take the backpack off'); const { id } = bag; bag.wear(false); items.give('backpack', player.pos.x, player.pos.z, id); player.hold(items.inHands); player.land = 0.5; heldFor = 0; say('Place the backpack on the ground or on a vehicle to use it'); }
  /** What E, a click and F do at one that lies there. at: the place in it that is looked at, takes: the slot that E takes from, puts: whether what is held goes in, lifts: whether E picks the whole backpack up. */
  function packWork([it, kit, c]) {
    bag.open(it); const frame = kit ? kit.packFrame(c, it) : it, at = placeIn(frame, passes), s = bag.slotAt(at), no = bag.why(), takes = s && items.room(s.kind) ? s : null, puts = !no;
    return { at, s, no, takes, puts, click: puts && !armed() && !items.holds('bow'), lifts: !takes && !items.next };
  }
  let packMark = null;
  /** Draws the backpacks that lie around open. */
  function showPacks() {
    const list = []; for (const it of items.near) if (it.kind === 'backpack') list.push({ it, parent: scene, x: it.x, y: it.y, z: it.z });
    for (const kit of [carts, trucks, trailers]) for (const c of kit.list) if (c.load?.length && Math.hypot(c.x - player.pos.x, c.z - player.pos.z) < 60) for (const it of c.load) if (it.kind === 'backpack') { const top = kit.topOf(c); list.push({ it, parent: c.cargo ?? c.body, x: it.x, y: top.base + it.y, z: it.z + (c.cargo ? 0 : top.mid) }); }
    if (list.length || bag.views.size) bag.show(list, packMark); packMark = null;
  }
  function craft(table) {
    const make = r => {
      const missing = tables.lacks(table, r);
      if (missing.length) return say(`You need ${missing.map(([k, n]) => some(n, k)).join(' and ')} on the table`);
      if (tables.full(table)) return say('Take the finished tools off the table first');
      player.land = 0.5; heldFor = 0;
      tables.craft(table, r); say(`You made ${r.count > 1 ? some(r.count, r.makes) : a(r.makes)}`);
    }, row = r => ({ name: r.name, needs: Object.entries(r.from).map(([k, n]) => some(n, k)).join(', '), off: tables.lacks(table, r).length, go: () => make(r) }), coil = RECIPES.find(r => r.makes === 'wire'), rope = RECIPES.find(r => r.makes === 'cable'), sack = RECIPES.find(r => r.makes === 'backpack'), potion = RECIPES.find(r => r.makes === 'medicine'), painter = RECIPES.find(r => r.makes === 'brush'), hunt = ['bow', 'arrow'].map(k => RECIPES.find(r => r.makes === k)), rows = [{ name: 'Stone tools', needs: 'for the start', plans: RECIPES.filter(r => !r.from.iron && !r.from.steel && r !== coil && r !== rope && r !== sack && r !== potion && r !== painter && !hunt.includes(r)).map(row) }, { name: 'Iron tools', needs: 'and shears', plans: RECIPES.filter(r => r.from.iron).map(row) }, { name: 'Steel tools', needs: 'last longest', plans: RECIPES.filter(r => r.from.steel).map(row) }, { ...row(coil), needs: `1 copper ingot for ${coil.count}` }, { ...row(rope), needs: '1 copper wire, 1 rubber' }, ...hunt.map(row), row(sack), row(potion), row(painter)];
    builder.list('Craft', rows, i => rows[i].go());
  }
  /** The menu of a factory: the parts of a truck. Several can be put in line, so it stays open. */
  function assemble(factory, at = 0) {
    const missing = r => factories.lacks(factory, r), count = k => factory.jobs.filter(j => j === k).length;
    builder.list(factory.jobs.length ? `Small iron factory: making ${factory.jobs.length}` : 'Small iron factory', TRUCK_PARTS.map(r => ({ name: nameOf(r.makes).replace(/^./, c => c.toUpperCase()) + (count(r.makes) ? ` (${count(r.makes)})` : ''), needs: Object.entries(r.from).map(([k, n]) => some(n, k)).join(', '), off: missing(r).length, stay: !missing(r).length })), i => {
      const r = TRUCK_PARTS[i], no = missing(r); if (no.length) return say(`You need ${no.map(([k, n]) => some(n, k)).join(' and ')} on the workbench`);
      factories.start(factory, r); player.land = 0.3; heldFor = 0; assemble(factory, i);
    });
    builder.mark(at);
  }
  /** What a machine makes in several sizes or levels: one row opens a menu with those. of: the kinds in it, the row stands where base does. */
  const FOLDS = [{ of: Object.keys(ENGINES), base: 'engine', name: 'Engine', many: 'engines', needs: 'small, medium or large' }, { of: ['minitank', 'tank', 'bigtank'], base: 'tank', name: 'Fuel tank', many: 'fuel tanks', needs: 'small, medium or large' }, { of: ['screen', 'laptop', 'smartphone'], base: 'screen', name: 'Electronics', many: 'electronics', needs: 'screen, laptop or smartphone' }];
  const foldOf = (kind, all) => FOLDS.find(f => f.of.includes(kind) && all.filter(r => f.of.includes(r.makes)).length > 1), folded = all => all.filter(r => (foldOf(r.makes, all)?.base ?? r.makes) === r.makes), inFold = (f, all) => f.of.map(kind => all.find(r => r.makes === kind)).filter(Boolean);
  /** The menu of a machine in a factory. Several parts can be put in line, so it stays open. A machine that makes only one thing has none. */
  function runMachine(hall, k, at = 0, fold = null) {
    const m = hall.plan.machines[k], { jobs } = hall.work[k], start = r => { const no = halls.lacks(hall, k, r); if (no.length && r.sip) return say(`You need ${no.map(([k, n]) => inBarrel(k) ? `${r.sip * LITRES} L of ${m.vat} in the tank` : `${some(n, k)} on the input`).join(' and ')} of the ${m.name}`); const part = m.tanks && no.length && no[0][0] !== 'barrel' && halls.standing(hall).map(o => inBarrel(o.kind)).find(b => b?.kind === m.vat && b.n > 0); if (part) return say(`That barrel holds only ${part.n * LITRES} L. The ${m.name} takes a full one, with ${BARREL * LITRES} L of crude oil`); if (no.length) return say(`You need ${m.vat && no[0][0] === 'barrel' ? `room in the ${OUTS[r.tank].kind} tank or an empty barrel` : no.map(([k, n]) => some(n, k)).join(' and ')} ${hall.plan.unit ? `on the input of the ${m.name}${m.vat && no[0][0] !== 'barrel' ? `, or ${BARREL * LITRES} L in its tank` : ''}` : `on the table of the ${m.name}`}`); const dark = halls.dark(hall, r.makes); if (dark && !jobs.length) return say(`The ${m.name} has no power, ${dark}`); halls.start(hall, k, r); player.land = 0.3; heldFor = 0; return true; };
    if (m.recipes.length === 1) return void start(m.recipes[0]);      // nothing to choose: it just starts
    const count = kind => jobs.filter(j => j === kind).length;
    const rows = fold ? inFold(fold, m.recipes) : folded(m.recipes), opens = r => fold ? null : foldOf(r.makes, m.recipes);      // fold: the menu with only its sizes or levels
    builder.list((fold ? fold.name : capital(m.name)) + (jobs.length ? `: making ${jobs.length}` : ''), rows.map(r => { const f = opens(r); if (f) { const all = inFold(f, m.recipes), n = all.reduce((n, r) => n + count(r.makes), 0); return { name: `${f.name}${n ? ` (${n})` : ''}`, needs: f.needs, off: all.every(r => halls.lacks(hall, k, r).length), stay: true }; } const no = halls.lacks(hall, k, r).length, dim = no || !jobs.length && !!halls.dark(hall, r.makes); return { name: capital(r.count ? many(r.makes) : nameOf(r.makes)) + (count(r.makes) ? ` (${count(r.makes)})` : ''), needs: (hall.crude >= BARREL && (halls.pipes(hall, k, r) || no) ? `${BARREL * LITRES} L from the tank${!r.into ? '' : halls.pipes(hall, k, r) === 2 ? `, into the ${OUTS[r.tank].kind} tank` : ', 1 empty barrel'}` : Object.entries(r.from).map(([k, n]) => some(n, k)).join(', ')) + (r.count ? ` for ${r.count}` : '') + (r.back && !halls.pipes(hall, k, r) ? `, ${nameOf(r.back)} back` : ''), off: dim, stay: !dim }; }), i => {
      const f = opens(rows[i]); if (f) return runMachine(hall, k, 0, f); if (start(rows[i])) runMachine(hall, k, i, fold);
    });
    builder.mark(at);
  }
  // ---------- beds and workers ----------
  const workers = new Workers(scene, { beds, trailers, houses, halls, drop: (kind, at, n) => items.put({ kind, x: at.x + Math.sin(n * 2.4) * 0.35, z: at.z + Math.cos(n * 2.4) * 0.35, turn: n }), news: text => say(text), announce: text => tellAll(text) }), contracts = new Contracts(scene, workers);
  Object.assign(tower, { items, bunkers, power, standing: () => workers.jobs.standing(), say: text => tellAll(text) });
  // ---------- the weather ----------
  /** Whether something keeps the rain off a place. */
  const roofed = (x, z, y = 0) => houses.ceiling(x, z, y) < 90 || y < 4 && power.under({ x, z }) || markets.list.some(m => markets.done(m) && Math.hypot(m.x - x, m.z - z) < 1.6);
  const weather = new Weather(scene, saved.weather, minutes, { small: coarse, calm, covers: (x, z, far) => [...houses.covers(x, z, far), ...markets.list.filter(m => markets.done(m) && Math.hypot(m.x - x, m.z - z) < far).map(m => { const side = Math.abs(Math.sin(m.turn)) > 0.7; return { x0: m.x - (side ? 1 : 2), x1: m.x + (side ? 1 : 2), z0: m.z - (side ? 2 : 1), z1: m.z + (side ? 2 : 1), y: 2.2 }; })] });
  /** What rain and storms did since the last time: it waters the fields, fills the water troughs, puts fires out and sends workers home. */
  const POURS = { rain: 5, storm: 10 };      // litres an hour into each water trough
  function soak() {
    for (const { kind, from, to } of weather.since(minutes)) {
      fields.rain(from, roofed); for (const t of troughs.list) if (t.kind === 'water' && troughs.done(t) && t.water < LITRES_IN && !roofed(t.x, t.z)) { const full = Math.floor(t.water); t.water = Math.min(LITRES_IN, t.water + POURS[kind] * (to - from) / 60); if (Math.floor(t.water) !== full) troughs.show(t); }
    }
    const e = weather.storm(minutes); if (!e) return; const close = fires.glows(player.pos.x, player.pos.z, 30); if (fires.drown(roofed) && close && !close.lit) say('The rain puts the campfire out'); workers.storm(minutes, e.to, p => roofed(p.x, p.z, p.y));
  }
  /** The picture beside the clock. */
  const SKIES = { sun: ['Sunny', '<circle cx="12" cy="12" r="4.500" fill="#d98a1f" stroke="none"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100" stroke="#d98a1f"/>'], night: ['Clear', '<path d="M19 14.500A8 8 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z" fill="#4d6a9c" stroke="none"/>'],
    ...Object.fromEntries(Object.entries({ cloud: ['Clouds come up', ''], rain: ['Rain', '<path d="M8 17.500l-1.200 3.500M12.500 17.500l-1.200 3.500M17 17.500l-1.200 3.500" stroke="#2c7391"/>'], storm: ['Thunderstorm', '<path d="M13 13l-3.500 5h3l-1.500 4.500 4.500-6h-3l1.500-3.500z" fill="#d98a1f" stroke="none"/>'] }).map(([k, [name, more]]) => [k, [name, `<path d="M7 15.500a4 4 0 0 1-.3-8A5.500 5.500 0 0 1 17 6.500a4.500 4.500 0 0 1 .5 9z" fill="#7d868c" stroke="none"/>${more}`]])), fog: ['Fog', '<path d="M4 7.500h12M7 11.500h13M4 15.500h11M8 19.500h11" stroke="#7d868c"/>'] };
  let skyShown = '', soaked = 0, patted = 0;
  const skyNow = () => { const k = weather.now(minutes), h = minutes / 60 % 24; return k === 'sun' && (h < 6 || h >= 20) ? 'night' : k; };
  function showSky() { const k = skyNow(); if (k === skyShown) return; skyShown = k; const [name, inside] = SKIES[k]; $('sky').innerHTML = inside; $('sky').setAttribute('aria-label', name); }
  const forecast = () => { const day = Math.floor(minutes / 1440); return { now: SKIES[skyNow()][0].toLowerCase(), days: [['Today', weather.told(day, timeText)], ['Tomorrow', weather.told(day + 1, timeText)]] }; };
  function callWeather(text) {
    const kind = { sunny: 'sun', thunder: 'storm', thunderstorm: 'storm' }[text.trim().toLowerCase()] ?? text.trim().toLowerCase(); if (!kind) return `You can type: ${KINDS.map(k => `/weather ${k}`).join(', ')}. ${forecast().days.map(d => d.join(': ')).join('. ')}`; if (!KINDS.includes(kind)) return null;
    const e = weather.call(kind, minutes); save(true); return kind === 'sun' ? 'Sunny for the rest of the day' : `${SKIES[kind][0]} until ${timeText(e.to)}`;
  }
  /** Once a frame. dt: 0 while the game stands still. */
  function updateWeather(dt) {
    const cab = !!truck?.driver && settings.firstPerson; weather.update(dt, minutes, camera.position, cab, Math.min(1, Math.max(0.12, Math.min(minutes / 60 % 24 - 5, 21 - minutes / 60 % 24) / 1.5)), thunder); slippery.wet = weather.wet; showSky(); if (!dt || !input.active || out) return;
    if ((soaked -= dt) <= 0) { soaked = 1; soak(); } if ((patted -= dt) <= 0) { patted = 0.25; if (weather.wet > 0.01) patter(weather.wet * (cab ? 0.5 : houses.ceiling(player.pos.x, player.pos.z, player.pos.y) < 90 ? 0.35 : 1)); }
  }
  workers.diners = diners; furnaces.halls = halls; workers.jobs = new Jobs(workers, { piped: t => hoses.list.some(h => h.b.o?.pipe && barns.over(h.b.o, t)), items, trees, mines, silos, bunkers, belts, sawmills, furnaces, planting, fields, troughs, wells, sheep, herds: [[sheep, 'wheat', 10], [chickens, 'corn', 10], [pigs, 'potato', 10], [horses, 'carrot', 14], [foals, 'carrot', 10]], clip: (s, from) => clip(s, from), reap: f => reapField(f), halls, grid: power, houses, racks, markets, tables, loads: [carts, trucks, trailers], sites: [houses, beds, desks, diners, racks, tables, sawmills, mines, furnaces, wells, troughs, silos, bunkers, belts, power, halls, markets, carts, trucks, trailers, tower], bushes, pickBush: (b, from) => pickBerries(b, from), holeAt: at => holeAt(at, 0), news: text => say(text),
    finished: (kit, it) => { if (kit.done(it) && kit === houses) newHome(it); }, dust: (at, pos) => trees.spray({ x: at.x, y: 0.1, z: at.z }, pos, dirt), chips: (at, a, pos, kind) => trees.spray({ x: at.x + Math.sin(a) * 0.45, y: 0.5, z: at.z + Math.cos(a) * 0.45 }, pos, kind === 'sand' ? grit : stone) });
  workers.jobs.wary = b => bears.about(b, 40);
  /** What is said at a bed: who sleeps there, or whether someone could. */
  function aboutBed(bed) {
    const w = workers.of(bed); if (w) return workers.doing(w, minutes, many);
    if (!bed.set) return 'Your bed'; const { problem, name, hires, live } = workers.homeOf(bed); return problem ?? `${name}: ${live} of ${some2(hires)}`;
  }
  const some2 = n => `${n} ${n === 1 ? 'worker' : 'workers'}`;
  /** Whether the work of someone is on a contract. Without a way into the house there is none, and then their bed opens it. */
  const signed = w => contracts.list.some(c => c.w === w);
  /** The menu of a bed: sleeping, and in a home from the build menu also letting a worker have it again. When someone has it, it is only told where their contract is. */
  /** E at a bed sleeps, without a menu. A bed that someone lives in says whose it is. */
  function useBed(bed) {
    const w = workers.of(bed); if (w) return signed(w) ? say(`This is the bed of ${w.name}. The contract beside the front door says what they do`) : openWorker(w);
    if (canSleep()) sleep(bed); else say(LATER);
  }
  /** Whether a bed of a preset home that the player keeps can go to a worker again, and that. */
  const free = bed => bed.set && bed.kept && !workers.of(bed) && !workers.refuses(bed), LATER = `You can sleep here from ${LATE / 60}:00`;
  const lets = t => t.done && free(t.berth);      // the same for a trailer home
  function giveBed(bed) { bed.kept = false; bed.offered = true; workers.look = 0; heldFor = 0; say(`You offered the ${bed.trailer ? 'trailer home' : 'bed'} to a worker. Someone will move in`); }
  /** Pays someone what they are owed, or as many days as the money is enough for. Gives how much that was. */
  function payWorker(w) { const paid = workers.settle(w, money); if (paid) { money -= paid; shine(); save(true); } return paid; }
  function openWorker(w, at = 0, title = w.name) {
    const { bed } = w, busy = w.where === 'field' || w.where === 'hall', later = job => (busy && w.job !== job ? ', once the last thing is done' : '') + (w.hunger >= 0 ? '. First they need breakfast' : ''), rows = [], least = w.owed ? PAY : EXTRA, show = (title, rows, at = 0) => { builder.list(title, rows, i => { heldFor = 0; rows[i].go(); }); if (at) builder.mark(at); };
    const days = n => `${n} ${n === 1 ? 'day' : 'days'}`, pay = () => payWorker(w);
    const work = job => { const { name, does, tool, needs = tool ?? '' } = JOBS[job], a = tool === 'axe' ? 'an axe' : `a ${tool}`; return { name, needs: w.job === job ? 'now' : needs, go: () => {
      const wait = later(job); workers.order(w, job); contracts.wait = 0; say(`${w.name} ${does} from 9:00 to 17:00 for ${euro(PAY)} a day${wait}${!tool || baseOf(w.tool?.kind) === tool || workers.jobs.toolAt(bed, tool) ? '' : workers.jobs.racksOf(bed).length ? `. Hang ${a} on the rack at the house` : `. The house needs a tool rack with ${a}`}`); } }; };
    // Running one of the machines that stand by themselves: one row for everything each can make.
    const units = () => halls.list.filter(h => h.plan.unit && halls.done(h)).sort((a, b) => Math.hypot(a.x - bed.x, a.z - bed.z) - Math.hypot(b.x - bed.x, b.z - bed.z));
    const machines = only => (only ? [only] : units()).flatMap(h => foldRows(h, h.plan.machines[0].recipes.map(r => ({ makes: r.makes, name: `${h.plan.name}: ${many(r.makes)}`, needs: w.job === 'run' && w.unit === h && workers.recipe(h, 0) === r ? 'now' : `${Math.round(Math.hypot(h.x - bed.x, h.z - bed.z))} m`, go: () => {
      const wait = busy && (w.job !== 'run' || w.unit !== h) ? ', once the last thing is done' : ''; w.unit = h; h.work[0].last = r.makes; workers.order(w, 'run'); contracts.wait = 0; say(`${w.name} ${doesOf(w)} and makes ${many(r.makes)} from 9:00 to 17:00 for ${euro(PAY)} a day${wait}`); } }))));
    /** Sizes and levels are chosen in a menu of their own. */
    const foldRows = (h, rows) => folded(rows).map(r => { const f = foldOf(r.makes, rows); if (!f) return r; const all = inFold(f, rows); return { name: `${h.plan.name}: ${f.many}`, needs: (all.find(r => r.needs === 'now') ?? r).needs, stay: true, go: () => show(`${w.name}: ${f.many}`, all.map(o => ({ ...o, name: capital(o.name.slice(h.plan.name.length + 2)) }))) }; });
    /** Above ten rows, one for each machine, the closest ten: what it makes is chosen after that. */
    const byMachine = all => all.length <= 10 ? all : units().slice(0, 10).map(h => { const makes = machines(h); return makes.length === 1 ? makes[0] : { name: h.plan.name, needs: makes.find(r => r.needs === 'now') ? 'now' : makes[0].needs, stay: true, go: () => show(`${w.name}: ${h.plan.name.toLowerCase()}`, makes.map(r => ({ ...r, name: capital(r.name.slice(h.plan.name.length + 2)) }))) }; });
    const factory = (at = 0) => {
      const idle = workers.idle(bed), all = workers.places(bed), { hall } = w, list = [['all', 'Do all the work'], ['feed', 'Only bring materials'], ['clear', 'Only put away goods']].map(([job, name]) => ({ name, needs: w.job === job ? 'now' : '', off: !!idle, go: () => {
        if (idle) return say(idle); const wait = later(job); workers.order(w, job); contracts.wait = 0; say(`${w.name} ${WORK[job]} in the ${w.hall.plan.name.toLowerCase()}, from 9:00 to 17:00 for ${euro(PAY)} a day${wait}`); } }));
      if (hall) list.push({ name: 'Work place', needs: `${hall.plan.name}, ${Math.round(Math.hypot(hall.x - bed.x, hall.z - bed.z))} m`, off: all.length < 2, stay: all.length > 1, go: () => { if (!workers.move(w)) return say(all.length ? 'There is no other factory' : 'There is no finished factory'); factory(3); } });
      show(`${w.name}: factory work`, list, at);
    };
    // What to gather: everything, or any of the kinds. A choice takes a kind in or out, and the menu stays open for the next.
    // What comes from animals is chosen in a list of its own.
    const picked = (at = 0, drops = false) => {
      const on = w.job === 'gather', only = on ? w.items : null, choose = (items, k) => { const wait = later('gather'); w.items = items; if (!on) workers.order(w, 'gather'); w.why = null; w.thought = 0; contracts.wait = 0; say(`${w.name} gathers ${items ? items.map(gathered).join(', ') : 'everything'} from 9:00 to 17:00 for ${euro(PAY)} a day${wait}`); picked(k, drops); }, all = k => only && k.every(kind => only.includes(kind)), some = only?.filter(k => DROPS.includes(k)) ?? [];
      const turn = (kinds, k) => { const off = all(kinds), next = GATHER.filter(q => kinds.includes(q) ? !off : only?.includes(q)); choose(next.length && next.length < GATHER.length ? next : null, k); }, row = (kind, i) => ({ name: capital(gathered(kind)), needs: only?.includes(kind) ? 'now' : '', stay: true, go: () => turn([kind], i + 1) });
      if (drops) { show(`${w.name}: animal drops`, [{ name: 'All of them', needs: all(DROPS) ? 'now' : '', stay: true, go: () => turn(DROPS, 0) }, ...DROPS.map(row)], at); return builder.below(() => picked(9)); }
      show(`${w.name}: gather`, [{ name: 'Everything', needs: on && !only ? 'now' : '', stay: true, go: () => choose(null, 0) }, ...GATHER.filter(k => !DROPS.includes(k)).map(row), { name: 'Animal drops', needs: some.length ? some.map(gathered).join(', ') : 'wool, meat, eggs', stay: true, go: () => picked(0, true) }], at);
    };
    if (!w.coming) {
      rows.push({ name: `Pay ${workers.due(w) ? euro(workers.due(w)) : w.name}`, needs: workers.due(w) ? `for ${[w.owed && days(w.owed), w.over && (w.owed ? `${w.over} overtime` : w.over === 1 ? 'overtime' : `${w.over} times overtime`)].filter(Boolean).join(' + ')}` : `${euro(PAY)} a day, all paid`, off: !workers.due(w) || money < least, go: () => {
        if (!workers.due(w)) return say(`${w.name} is paid for every day`); const paid = pay(); say(!paid ? `You need at least ${euro(least)}` : workers.due(w) ? `You paid ${w.name} ${euro(paid)}. You still owe ${euro(workers.due(w))}` : `You paid ${w.name} ${euro(paid)}`); } });
      rows.push({ name: 'Machines', needs: WORK[w.job] || ['saw', 'melt', 'run'].includes(w.job) ? 'now' : 'parts, saw, furnace', stay: true, go: () => { const all = machines(), other = [...(halls.list.some(h => !h.plan.unit) ? [{ name: 'Factory work', needs: WORK[w.job] ? 'now' : '', off: !!workers.idle(bed), stay: true, go: () => factory() }] : []), work('saw'), work('melt')], one = all.length + other.length <= 10; show(`${w.name}: machines`, one ? [...all, ...other] : [{ name: 'Run a machine', needs: w.job === 'run' ? 'now' : 'choose which', stay: true, go: () => show(`${w.name}: run a machine`, byMachine(all)) }, ...other]); } },
        // Work with vehicles is still to come.
        { name: 'Farming and livestock', needs: w.job === 'farm' || w.job === 'stock' ? 'now' : 'hoe, bucket', stay: true, go: () => show(`${w.name}: farming and livestock`, [work('stock'), work('farm'), { name: 'Vehicle farming', needs: 'not yet', off: true, stay: true, go: () => say('Farming with vehicles comes later') }]) },
        { name: 'Trees and mining', needs: w.job === 'wood' || JOBS[w.job]?.mine ? 'now' : 'axe, pickaxe', stay: true, go: () => show(`${w.name}: trees and mining`, ['wood', 'stone', 'iron', 'coal', 'copper', 'zinc', 'any', 'sand'].map(work)) }, work('build'), { name: 'Gather things', needs: w.job !== 'gather' ? 'choose what' : !w.items ? 'everything' : w.items.length > 2 ? `${w.items.length} kinds` : w.items.map(gathered).join(', '), stay: true, go: () => picked() });
      rows.push({ name: 'Stay at home', needs: w.job ? '' : 'now', go: () => { const wait = later(null); workers.order(w, null); contracts.wait = 0; say(`${w.name} stays at home${wait}`); } });
    }
    rows.push({ name: `Send ${w.name} away`, needs: workers.due(w) ? `costs ${euro(workers.due(w))}` : 'frees the bed', off: money < workers.due(w), go: () => { if (money < workers.due(w)) return say(`You owe ${w.name} ${euro(workers.due(w))}. Pay that first`); const paid = pay(); workers.letGo(w); contracts.wait = 0; say(`${w.name} moved out${w.phone ? ' and took the phone along' : ''}${paid ? `. You paid the last ${euro(paid)}` : ''}`); } });
    // Overtime: one evening only, so it is chosen anew every day. The menu stays open to show the change.
    if (!w.coming) {
      const on = workers.overtime(w, minutes), begun = workers.begun(w, minutes), tired = !begun && workers.tired(w, minutes), next = workers.evening(minutes) > Math.floor(minutes / 1440), when = next ? 'tomorrow' : 'today', until = timeText(LATE), evening = rows.length;
      rows.push({ name: 'Overtime', needs: begun ? `on until ${until}` : tired ? `not ${when}, after overtime` : on ? `on ${when}, ${euro(EXTRA)}` : next ? `off, ${euro(EXTRA)} tomorrow` : `off, ${euro(EXTRA)} for 4 hours`, off: begun || tired || !w.job, stay: !begun && !tired && !!w.job, go: () => {
        if (begun) return say(`${w.name} is doing overtime already, until ${until}`); if (!w.job) return say(`Give ${w.name} some work first`); if (tired) return say(`${w.name} did overtime the day before and can't do it ${when}`);
        workers.setOvertime(w, minutes, !on); contracts.wait = 0; say(on ? `No overtime for ${w.name} ${when}` : `${w.name} works until ${until} ${when}, for ${euro(EXTRA)} extra, and eats the next morning`); openWorker(w, evening, title); } });
      // Bringing coal and food to where they run out.
      rows.push({ name: 'Supplier and cook', needs: w.job === 'cook' ? 'cook' : w.job !== 'supply' ? 'coal, food, cooking' : w.supplies ?? 'coal and food', stay: true, go: () => show(`${w.name}: supplier and cook`, [...[null, ...Object.keys(SUPPLIES)].map(what => ({ name: what ? SUPPLIES[what].name : 'Coal and food', needs: w.job === 'supply' && w.supplies === what ? 'now' : what ? SUPPLIES[what].to : 'what is needed most', go: () => {
        const wait = later('supply'); w.supplies = what; workers.order(w, 'supply'); contracts.wait = 0; say(`${w.name} ${doesOf(w)} from 9:00 to 17:00 for ${euro(PAY)} a day${wait}`); } })), work('cook')]) });
    }
    show(w.coming ? `${w.name} is on the way` : title, rows, at);
  }
  // ---------- the office desk ----------
  // desk: { it, from, facing, w, at } while the player sits at one. from: where they stood. w: whose contract is open, or null at the list. at: the row in that list
  /** What is said at a kitchen or a table of a restaurant. */
  function dinerText(d) {
    const r = d.kind === 'kitchen' ? d : diners.over(d); if (!r) return 'Restaurant table'; if (!r.open) return `${FITTINGS[d.kind].name}. The restaurant isn't finished`; const { n, raw } = diners.meals(r), seats = diners.seats(r), used = workers.list.filter(w => w.seat?.r === r).length;
    return d.kind === 'kitchen' ? `Restaurant: ${r.plates} of ${PLATES} plates ready, ${n} ${n === 1 ? 'meal' : 'meals'} in all${raw ? `, and raw food for ${raw} more` : ''}` : `${used} of ${seats} seats taken`;
  }
  let desk = null; const NOBODY = 'There are no contracts yet. A home from the build menu of the map brings a worker';
  function sitDown(it) {
    if (!workers.list.length) return say(NOBODY);
    stopPlacing(); const s = desks.chair(it); desk = { it, from: { ...player.pos }, facing: player.facing, w: null, at: 0 }; builder.seated = back => { if (back && !desk.w) standUp(); else openDesk(); };
    $('plans').classList.add('beside'); noteFor = 0; view.yaw = s.facing + Math.PI; if (settings.firstPerson) view.pitch = 0.45; atChair(0); openDesk();
  }
  function atChair(dt) { const s = desks.chair(desk.it); player.pos.set(s.x, s.y, s.z); player.vel.set(0, 0, 0); player.grounded = true; player.facing = s.facing; player.write(dt); player.object.position.copy(player.pos); player.object.rotation.y = s.facing; }
  /** What is said while the menu of the desk is open: in the menu, above its buttons. Its lines are kept free when there is nothing to say, so that nothing moves; on a phone, where the rows are above it, they aren't. */
  function deskNote(text) {
    if (!desk) return; const line = $('plans-note'), word = desk.w || desk.lap ? 'Back' : 'Get up'; if (line.textContent !== text) line.textContent = text; line.hidden = !text && coarse; if ($('plans-esc').textContent !== word) $('plans-esc').textContent = word;
  }
  function standUp() {
    if (!desk) return; deskNote(''); $('plans-note').hidden = true; $('plans').classList.remove('beside'); $('plans-esc').textContent = 'Close'; const { from, facing, lap: onLap } = desk; desk = null; builder.seated = null; builder.close(); if (onLap) { $('plans').classList.remove('inside'); lap.run(null); return; } player.stand(from.x, from.z, facing); player.pos.y = from.y; player.hold(items.inHands); heldFor = 0;
  }
  /** The contracts of everyone, one for each row. More than ten are on more pages. */
  function openDesk() {
    const all = workers.sorted, { w, at } = desk; desk.w = null; if (!all.length) { standUp(); lap.say(NOBODY); return say(NOBODY); }
    const paged = all.length > 10, pages = paged ? Math.ceil(all.length / 9) : 1; let page = Math.min(desk.page ?? 0, pages - 1); desk.page = page;
    const rows = (paged ? all.slice(page * 9, page * 9 + 9) : all).map((w, i) => ({ name: w.name, needs: w.coming ? 'on the way' : wording(w)[1] + (workers.overtime(w, minutes) ? ', overtime' : '') + (workers.due(w) ? `, owed ${euro(workers.due(w))}` : ''), go: () => { if (!all.includes(w)) return; desk.w = w; desk.at = i; openWorker(w, 0, `Contract of ${w.name}`); } }));
    if (paged) rows.push({ name: 'Next page', needs: `${page + 1} of ${pages}`, go: () => { desk.page = (page + 1) % pages; desk.at = 0; openDesk(); } });
    const due = all.reduce((sum, w) => sum + (w.coming ? 0 : workers.due(w)), 0); builder.list('Contracts' + (due ? `: you owe ${euro(due)}` : ''), rows, i => { heldFor = 0; rows[i].go(); }); builder.mark(Math.min(at, rows.length - 1));
  }
  /** At someone, who tells what is going on, or at the contract of someone, which is where their work is changed. */
  function atWorker(w, wantsUse, wantsBuild, contract = null) {
    unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; $('aim').classList.add('on');
    if (wantsBuild) { builder.open(); player.hold(items.inHands); return tell(null, null, 'Cancel'); }
    if (wantsUse) { turnTo(contract ?? w.body.pos); if (contract) { openWorker(w, 0, `Contract of ${w.name}`); return tell(null, null, 'Cancel'); } const words = talk(workers, w, minutes, timeText); say(`<span class="talk"><strong>${w.name}</strong>${words}</span>`); noteFor = 2.5 + words.length / 15; }
    player.hold(items.inHands); $('build').textContent = 'Build'; if (noteFor > 0) return tell(note, contract ? 'Contract' : 'Talk', items.next ? 'Place' : null, note);
    const gift = !contract && !w.phone && items.holds('smartphone'); const left = workers.doing(w, minutes, many) + (workers.due(w) && workers.willing(w, minutes) ? `. You owe ${euro(workers.due(w))}` : ''); tell(`<b>E</b> ${contract ? `Change the contract of ${w.name}` : `Talk to ${w.name}`} ${gift ? `<b>Click</b> Give ${w.name} the phone ` : ''}<span class="info">${left}</span>`, contract ? 'Contract' : gift ? 'Give phone' : 'Talk', items.next ? 'Place' : null, left);
  }
  /** Tells the player when a part of a house was the last one a home needed. */
  function newHome(part) {
    const beside = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => houses.homeAt(part.x + a, part.z + b)).find(h => h?.hires && !told.has(h.tiles[0].x + ',' + h.tiles[0].z + h.name)); if (!beside) return;
    told.add(beside.tiles[0].x + ',' + beside.tiles[0].z + beside.name); if (!beds.list.some(b => houses.homeAt(b.x, b.z) === beside)) say('The house is finished. With a bed in it you can sleep here');
  }
  const told = new Set();
  /** What a machine makes in one go, in words. */
  const made = (m, kind) => { const { count } = m.recipes.find(r => r.makes === kind); return count ? some(count, kind) : a(kind); };
  /** At a spot of a bay or at a machine in a factory. Without a full grip E takes from it, else it puts down what is held. */
  /** A hitch on a finished vehicle that nothing hangs on. */
  function atHitch({ it, i }, wantsUse, pressed, wantsBuild) {      // pressed: F, or the second button on a phone, which takes it off there
    unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; $('aim').classList.add('on');
    if (wantsBuild) { builder.open(); player.hold(items.inHands); return tell(null, null, 'Cancel'); }
    const tapped = coarse ? pressed : wantsUse; if (pressed && !coarse && kitOf(it) === trucks && climbIn(it)) return tell(null);
    if (tapped) { turnTo(it); kitOf(it).unmount(it, i); items.give('hitch'); player.land = 0.6; heldFor = 0; say(`You took the hitch off the ${it.model.name}`); }
    player.hold(items.inHands); $('build').textContent = 'Build'; const text = `The hitch of the ${it.model.name}`, tows = kitOf(it) !== trailers ? null : it.front ? 'Unhitch' : trailers.before(it) ? 'Hitch' : null;
    if (noteFor > 0) return tell(note, tapped ? null : tows, tapped ? 'Place' : 'Take off', note);
    tell((tows ? `<b>Q</b> ${tows} ` : '') + `<b>E</b> Take the hitch off ${kitOf(it) === trucks && !items.next ? '<b>F</b> Drive ' : ''}<span class="info">${text}</span>`, tows, 'Take off', text);
  }
  /** An engine under an open bonnet, with empty hands. */
  function atMotor(t, wantsUse, pressed, wantsBuild) {      // pressed: F, or the second button on a phone, which closes the bonnet there
    unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; $('aim').classList.add('on'); const { name } = HOODS[t.kind];
    if (wantsBuild) { builder.open(); player.hold(items.inHands); return tell(null, null, 'Cancel'); }
    if (pressed && !coarse && climbIn(t)) return tell(null); if (pressed && coarse) t.turnHood();
    else if (wantsUse && t.turbo) { turnTo(t); trucks.pullTurbo(t); items.give('turbo'); player.land = 0.6; heldFor = 0; say(`You took the turbo off the engine of the ${t.model.name}`); }
    else if (wantsUse) { turnTo(t); const kind = trucks.pullMotor(t); items.give(kind); player.land = 0.6; heldFor = 0; say(`You took the ${nameOf(kind)} out of the ${t.model.name}`); }
    player.hold(items.inHands); $('build').textContent = 'Build'; if (noteFor > 0) return tell(note, null, items.next ? 'Place' : null, note);
    const text = `Look at the ${name} to close it`; tell(`<b>E</b> Take the ${t.turbo ? 'turbo off' : `${nameOf(t.motorKind)} out`} <b>F</b> Drive <span class="info">${text}</span>`, t.turbo ? 'Take off' : 'Take out', 'Close', `The ${nameOf(t.motorKind)} of the ${t.model.name}${t.turbo ? ', with a turbo' : ''}`);
  }
  /** A fuel tank on a finished vehicle, with empty hands. */
  function atTank({ t, i }, wantsUse, pressed, wantsBuild) {      // pressed: F, or the second button on a phone, which drives
    unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; $('aim').classList.add('on');
    if (wantsBuild) { builder.open(); player.hold(items.inHands); return tell(null, null, 'Cancel'); }
    if (pressed && climbIn(t)) return tell(null);
    if (wantsUse && !pressed) { if (hoses.list.some(h => h.a.o === t || h.b.o === t)) say(`Take the hose off the ${t.model.name} first`); else { turnTo(t); const kind = t.tankKind(i), n = trucks.pullTank(t, i); items.give(kind, player.pos.x, player.pos.z, n); player.land = 0.6; heldFor = 0; say(`You took ${t.model.parts.tank > 1 ? 'a' : 'the'} ${nameOf(kind)} off the ${t.model.name}, ${n ? `with ${n} L in it` : 'it is empty'}`); } }
    player.hold(items.inHands); $('build').textContent = 'Build'; if (noteFor > 0) return tell(note, null, items.next ? 'Place' : null, note);
    const text = trucks.tankText(t); tell(`<b>E</b> Take the ${nameOf(t.tankKind(i))} off ${t.misses ? '' : '<b>F</b> Drive '}<span class="info">${text}</span>`, 'Take off', t.misses ? null : 'Drive', text);
  }
  /** A fuel tank with a canister on it, or where the one in the hands could go. */
  function atCan({ t, i }, wantsUse, pressed, wantsBuild, clicks) {      // pressed: F
    unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; $('aim').classList.add('on'); const on = t.hasCan(i), hand = on ? null : items.jug(n => n > 0) ?? items.jug(() => true), { name } = t.model;
    if (wantsBuild) { builder.open(); player.hold(items.inHands); return tell(null, null, 'Cancel'); }
    if (pressed && climbIn(t)) return tell(null);
    if (on && wantsUse && !pressed) { if (!items.room('canister')) say('Your hands are full'); else { const n = t.cans[i]; turnTo(t.canPoints(i)[1]); t.setCan(i); items.give('canister', player.pos.x, player.pos.z, n); player.land = 0.5; heldFor = 0; say(`You took the canister off, ${n ? `with ${n} L in it` : 'it is empty'}`); } }
    else if (hand && !pressed && (wantsUse || clicks)) {
      if (!items.wear[hand]) say('The canister is empty'); else if (hoses.onTank(t, i)) say('Take the hose off this fuel tank first'); else if (t.roomIn(i) < 1) say('This fuel tank is full');
      else { const n = items.wear[hand]; items.last === hand || items.order.push(items.order.splice(items.order.indexOf(hand), 1)[0]); items.release(); t.setCan(i, n); turnTo(t.canPoints(i)[1]); player.land = 0.6; heldFor = 0; say('The canister runs into the fuel tank. Take it off before you drive'); }
    }
    player.hold(items.inHands); $('build').textContent = 'Build'; const now = t.hasCan(i), text = (now ? `Canister: ${t.cans[i]} L. ` : hand && !items.wear[hand] ? 'The canister is empty. ' : '') + trucks.tankText(t);
    if (noteFor > 0) return tell(note, now ? 'Take off' : 'Put on', items.next ? 'Place' : null, note);
    tell(`${now ? '<b>E</b> Take the canister off' : '<b>Click</b> Put the canister on the fuel tank'} <span class="info">${text}</span>`, now ? 'Take off' : 'Put on', items.next ? 'Place' : null, text);
  }
  const pos0 = () => player.pos;
  let stood = null;
  function atHall({ hall, store, machine, tank }, wantsUse, tapped, wantsBuild, wantsClick) {
    unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; $('aim').classList.add('on');
    const s = store === null ? null : halls.about(hall, store), m = machine === null ? null : hall.plan.machines[machine], kind = items.next, refuses = k => isTank(k) && items.next === k && items.wear[items.last] ? 'There is fuel in this tank' : halls.refuses(hall, halls.into(hall, store, k), k, many), puts = !!s && !!kind && !refuses(kind), on = s && halls.top(hall, store), takes = !!on && items.room(on), { into, out } = on ? packing(on) : {};
    // With a crate in the arms: pours: it is emptied here, fills: what lies here goes in.
    const lets = k => !!s && !refuses(k), pours = !!items.box?.n && !puts && lets(items.box.kind), fills = !!s && (!m || s.tray) && !!on && !!packed(kind, on);
    const put = () => { halls.put({ hall, store: halls.into(hall, store, kind) }, items.pass()); player.land = 0.5; heldFor = 0; }, take = () => { items.give(halls.take({ hall, store })); player.land = 0.6; heldFor = 0; };
    if (wantsBuild) { builder.open(); player.hold(items.inHands); return tell(null, null, 'Cancel'); }
    if (wantsUse || tapped) turnTo(hallPoint({ hall, store, machine }));
    // At a tank for fuel, bitumen or sulfur a click fills the canister or the barrel that is held.
    const drum = tank === undefined ? null : OUTS[tank], amount = drum ? hall.goods[tank] : 0, inIt = drum && inHand(inBarrel) ? inBarrel(inHand(inBarrel)) : null, fillsUp = !amount ? null : drum.kind === 'fuel' && items.jug(() => true) ? 'canister' : inIt && inIt.n < BARREL && (!inIt.n || inIt.kind === drum.kind) ? 'barrel' : null;
    if (fillsUp && (coarse ? wantsUse : wantsClick)) { let n = 0; if (fillsUp === 'canister') { const left = draw(null, amount); if (left !== null) n = amount - left; } else { n = Math.min(BARREL - inIt.n, amount); items.refill(barrelOf(drum.kind, inIt.n + n)); player.land = 0.5; heldFor = 0; } halls.stash(hall, tank, -n); wantsUse = tapped = false; }
    // A barrel of sulfur is poured into the tank of a powder mill.
    const cask = m?.recipes[0].sip && inHand(inBarrel) ? inBarrel(inHand(inBarrel)) : null, pourIn = !s && cask?.n && cask.kind === m.vat && hall.crude < VAT.most;
    if (pourIn && (coarse ? wantsUse : wantsClick)) { const n = Math.min(cask.n, VAT.most - hall.crude); halls.pump(hall, n); items.refill(barrelOf(cask.kind, cask.n - n)); player.land = 0.5; heldFor = 0; wantsUse = tapped = false; return tell(null); }
    stood = on ?? null; const taps = !!s && draws(on); if (taps && (coarse ? wantsUse : wantsClick)) { const now = draw(on); if (now) halls.turnTop({ hall, store }, now); wantsUse = tapped = false; }
    if (pours && wantsUse) { let n = 0; while (items.box.n && lets(items.box.kind)) { halls.put({ hall, store: halls.into(hall, store, items.box.kind) }, { kind: items.box.kind }); items.refill(unpacked(items.next)); n++; } player.land = 0.5; heldFor = 0; wantsUse = false; }
    else if (fills && (tapped && !m || wantsUse)) { while (halls.top(hall, store) && packed(items.next, halls.top(hall, store))) items.refill(packed(items.next, halls.take({ hall, store }))); player.land = 0.6; heldFor = 0; wantsUse = tapped = false; }
    else if (into && wantsUse) { items.release(); halls.turnTop({ hall, store }, into); player.land = 0.5; heldFor = 0; wantsUse = false; }
    else if (out && tapped && !m) { halls.turnTop({ hall, store }, unpacked(on)); items.give(out); player.land = 0.5; heldFor = 0; tapped = false; }
    const stuck = !coarse && !!m && !!s && !s.tray && !!kind && !isTool(kind) && !puts && !takes;      // stuck: what is held doesn't go on this table, which E then says
    if (m && !m.auto && (tapped || wantsUse && !puts && !takes && !stuck)) { runMachine(hall, machine); if (builder.mode === 'menu') return tell(null, null, 'Cancel'); }
    if (wantsUse && puts) put(); else if (takes && (wantsUse || tapped)) take(); else if (wantsUse && kind && s) say(refuses(kind));
    player.hold(items.inHands); $('build').textContent = 'Build';
    const next = items.next, now = s && halls.top(hall, store), can = !!s && !!next && !refuses(next), more = !!now && items.room(now), n = now ? halls.count(hall, store, now) : 0; let left;
    if (m) {
      const { jobs } = hall.work[machine], dark = halls.dark(hall), where = hall.plan.unit ? 'input' : 'table', lies = ['iron', 'steel', 'coal', 'plank', 'log', 'ore', 'copperore', 'copper', 'zincore', 'zinc', 'brass', 'gunpowder', 'sand', 'rubber', 'plastic', 'glass', 'wire', 'cable', 'circuit', 'screen', 'meat', 'egg', 'potato', ...(m.picks ? [...Object.keys(m.recipes[0].from), 'barrel'] : [])].map(k => [halls.has(hall, machine, k), k]).filter(o => o[0]).map(o => some(...o)).join(', ');
      left = capital(m.name) + (s?.tray && now ? `: ${some(n, now)} ready` : dark ? `: no power, ${dark}` : jobs.length ? halls.fits(hall, machine) ? `: making ${made(m, jobs[0])}, ${halls.wait(hall, machine)} s${jobs.length > 1 ? `, ${jobs.length - 1} more after it` : ''}` : `: waiting, the ${hall.plan.unit ? 'output' : 'tray'} is full` : lies ? `: ${lies} on the ${where}` : m.tanks && hall.crude >= BARREL ? ': ready' : `: put ${rawOf(m)} on the ${where}${m.tanks ? ' or connect a hose' : ''}`) + (m.vat ? `. ${m.tanks ? 'Tank' : 'Sulfur'}: ${(hall.crude * LITRES).toLocaleString('en-US')} of ${(VAT.most * LITRES).toLocaleString('en-US')} L` : ''); if (drum) left = `${capital(drum.kind)} tank: ${(hall.goods[tank] * LITRES).toLocaleString('en-US')} of ${(drum.most * LITRES).toLocaleString('en-US')} L${jobs.length || dark ? `. ${left.replace(/\. Tank: .*/, '')}` : ''}`;
    } else left = `${s.name}: ${now ? `${n} of ${some(halls.most(hall, store, now), now)}` : `room for ${s.takes.map(many).join(', ')}`}`;
    const only = m?.recipes.length === 1 && m.recipes[0], menu = m?.auto ? null : only ? 'Make' : m?.feeds || m?.picks || m?.asks ? 'Choose' : 'Parts', verb = only ? `Make ${made(m, only.makes)}` : m?.feeds ? 'Choose' : m?.picks || m?.asks ? 'Choose what it makes' : 'Make parts', does = can ? 'Put down' : more ? items.needs(now) ? 'Load' : 'Pick up' : m ? menu : null, hook = next ? 'Place' : m && does !== menu ? menu : null;
    if (noteFor > 0) return tell(note, does, hook, note);
    if (pourIn) return tell(`<b>Click</b> Pour the sulfur in ${m.auto ? '' : `<b>F</b> ${verb} `}<span class="info">${left}</span>`, 'Pour in', hook, left);
    if (taps || fillsUp && hall.goods[tank]) return tell(`<b>Click</b> Fill the ${fillsUp ?? 'canister'} ${m && !m.auto ? `<b>F</b> ${verb} ` : ''}<span class="info">${left}</span>`, 'Fill', hook, left);
    // What crates change: the same questions again, since the hands may hold something else by now.
    const pack = now ? packing(now) : {}, pour = !!items.box?.n && !can && !!s && !refuses(items.box.kind), fill = !!s && (!m || s.tray) && !!now && !!packed(next, now);
    if (pour || fill || pack.into || pack.out && !m) {
      const word = pour ? 'Empty' : fill ? 'Fill' : pack.into ? 'Put in' : more ? 'Pick up' : 'Take out', info = pack.into || pack.out ? crateText(now) : left;
      return tell((pour ? '<b>E</b> Empty the crate here ' : '') + (fill ? `<b>${pour ? 'F' : 'E'}</b> Fill the crate ` : '') + (pack.into ? `<b>E</b> Put the ${nameOf(next)} in the crate ` : more ? '<b>E</b> Pick up the crate ' : '') + (pack.out && !m ? `<b>F</b> Take ${a(pack.out)} out ` : '') + (m && !m.auto ? `<b>F</b> ${verb} ` : '') + `<span class="info">${info}</span>`, word, next ? 'Place' : pack.out ? 'Take out' : hook, info);
    }
    tell((can ? `<b>E</b> Put the ${nameOf(next)} here ` + (more && !m ? '<b>F</b> Take one more ' : '') : more ? `<b>E</b> ${lifting(now)} the ${nameOf(now)} ` : '') + (m && !m.auto ? `<b>${can || more || stuck && next ? 'F' : 'E'}</b> ${verb} ` : '') + `<span class="info">${left}</span>`, does, hook, left);
  }
  const rawOf = m => [...new Set(m.recipes.flatMap(r => Object.keys(r.from)))].map(many).join(', ').replace(/, ([^,]*)$/, ' and $1');      // all that a machine uses, in words
  const capital = text => text.replace(/^./, c => c.toUpperCase()), hallPoint = goal => halls.near(goal.hall, player.pos).find(([o]) => o.store === goal.store && o.machine === goal.machine)?.[1][0] ?? player.pos;
  /** Laying wire and cables, which are the only ones for poles: with some in the hands a click on a generator, a pole or a machine begins a wire there, and a click on another one connects them. Doing that where there is one already takes it off. does: whether there was such a click. other: whether something else is being done, which goes first. Gives whether the hands are busy with it. */
  function wiring(seen, on, does, other) {
    const isCable = k => k === 'cable', isWire = k => k === 'wire' || isCable(k), cable = items.has(isCable), it = cable ? items.has(k => k === 'wire') ? 'wire or cable' : 'cable' : 'wire'; if (!on || !input.active || out || !items.has(isWire) || seen.power && !power.done(seen.power)) { if (!items.has(isWire)) power.from = null; power.show(null); return false; }
    let post = null, least = Infinity; const { from } = power, { pos } = player; for (const o of power.posts(pos)) { const points = power.postPoints(o), m = miss(points, o.plan.post ? 0.3 : 0.5); if (m < least && !hidden(points)) { least = m; post = o; } }
    const old = from && post && power.between(from, post), why = from && post && post !== from && !old ? power.why(from, post, cable) : null, hand = { x: pos.x + Math.sin(player.facing) * 0.35, y: pos.y + 1.05, z: pos.z + Math.cos(player.facing) * 0.35 }, far = from ? Math.hypot(from.x - pos.x, from.z - pos.z) : 0;
    power.show(!from ? null : post && post !== from ? power.knob(post, from) : hand, post && post !== from ? !why : far <= WIRE_REACH); if (!from && !post || other) return false;
    unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; $('aim').classList.toggle('on', !!post);
    if (does) {
      if (post) turnTo(post); player.land = 0.5; heldFor = 0;
      if (!post) say('Click a generator, a pole or a machine'); else if (!from) { if (power.poled(post) && !cable) say(ONLY); else power.from = post; } else if (post === from) { power.from = null; say(`You let go of the ${it}`); } else if (old) { power.part(old); items.give(old.kind); power.from = null; say(`You took the ${old.kind} off`); } else if (why) say(why);
      else { const kind = power.poled(from, post) || !items.has(k => k === 'wire') ? 'cable' : 'wire'; items.use(k => k === kind); power.join(from, post, kind); power.from = null; const h = [post, from].find(o => o.plan.unit || o.plan.pumps), no = h && power.lacks(h); const light = [from, post].find(o => o?.plan.light); say(!h ? light ? power.left(light) : 'Connected' : no ? `Connected, but ${no}` : `The ${power.nameOf(h)} has power now`); }
      power.show(null); player.hold(items.inHands);
    }
    const now = power.from, name = post && power.nameOf(post), can = post && post !== now, again = now && can && power.between(now, post), no = now ? can && !again ? power.why(now, post, cable) : null : power.poled(post) && !cable ? ONLY : null, info = no ?? (now ? `${Math.round(Math.hypot(power.ground(now).x - (can ? power.ground(post) : pos).x, power.ground(now).z - (can ? power.ground(post) : pos).z))} of ${WIRE_REACH} m` : power.list.includes(post) ? power.left(post) : power.lacks(post) ? `No power, ${power.lacks(post)}` : 'It has power');
    const word = !items.has(isWire) || no || !post ? null : !now ? `Start the ${it} at the ${name}` : !can ? null : again ? `Take this ${again.kind} off` : `Connect the ${name}`; $('build').textContent = 'Build';
    if (noteFor > 0) tell(note, word && (now ? again ? 'Take off' : 'Connect' : 'Start'), now ? 'Let go' : 'Place', note);
    else tell((word ? `<b>Click</b> ${word} ` : now && !no ? '<b>Click</b> a pole, a machine or a generator ' : '') + (now ? '<b>Right click</b> Let go ' : '') + `<span class="info">${info}</span>`, word && (now ? again ? 'Take off' : 'Connect' : 'Start'), now ? 'Let go' : 'Place', info);
    return true;
  }
  /** Laying a hose, the same way: a click on a tap, a barrel, a vehicle or a fuel generator begins it, and a click on another one connects them. Without one in the hands: E takes off the one that is looked at. */
  function hosing(seen, on, does, other, takes) {
    const isHose = k => k === 'hose', { pos } = player, gun = hoses.from?.type === 'nozzle'; if (gun && (out || items.next)) hoses.from = null; if (!on || !input.active || out) { hoses.show(null); return false; }      // gun: the hose of a pump of a gas station is in the hand
    if (gun && hoses.from && (takes && !coarse || Math.hypot(hoses.where(hoses.from).x - pos.x, hoses.where(hoses.from).z - pos.z) > HOSE + 0.5)) { say(takes ? 'You put the hose back on the pump' : `The hose is ${HOSE} m long. It is back on the pump`); hoses.from = null; hoses.show(null); return true; }
    if (!hoses.from && hoses.list.length) {
      const at = hoses.aimed(pos, p => passes([p])); if (at && !hidden([at]) && (at.hose.a.type === 'nozzle' || items.room('hose'))) {
        unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; $('aim').classList.add('on'); $('build').textContent = 'Build'; hoses.show(null);
        if (at.hose.a.type === 'nozzle') { const info = hoses.about(at.hose); if (takes) { turnTo(at); hoses.part(at.hose); player.land = 0.5; heldFor = 0; say('The hose is back on the pump'); return true; } if (noteFor > 0) tell(note, 'Put back', items.next ? 'Place' : null, note); else tell(`<b>E</b> Put the hose back <span class="info">${info}</span>`, 'Put back', items.next ? 'Place' : null, info); return true; }
        if (takes) { turnTo(at); hoses.part(at.hose); items.give('hose'); player.hold(items.inHands); player.land = 0.5; heldFor = 0; say('You took the hose off'); return true; }
        const info = hoses.about(at.hose); if (noteFor > 0) tell(note, 'Take off', items.next ? 'Place' : null, note); else tell(`<b>E</b> Take the hose off <span class="info">${info}</span>`, 'Take off', items.next ? 'Place' : null, info); return true;
      }
    }
    if (!items.has(isHose) && !hoses.from) { hoses.show(null); return false; } if (!items.has(isHose) && hoses.from.type !== 'nozzle') { hoses.from = null; hoses.show(null); return false; }
    let end = null, least = Infinity; const { from } = hoses; for (const [e, points] of hoses.near(pos)) { const m = Math.min(miss(points, e.type === 'barrel' ? 0.25 : 0.4), e.type === 'out' ? miss(points.slice(0, 2), 0.4) - 0.2 : Infinity) - (e.type === 'barrel' ? 0.15 : e.type === 'pump' ? 0.3 : 0); if (m < least && !hidden(points)) { least = m; end = e; } }
    const own = from && end && from.o === end.o, to = end && !own ? end : null, old = from && to && hoses.between(from, to), why = from && to && !old ? hoses.why(from, to) : null, hand = { x: pos.x + Math.sin(player.facing) * 0.35, y: pos.y + 1.05, z: pos.z + Math.cos(player.facing) * 0.35 }, far = from ? Math.hypot(hoses.where(from).x - pos.x, hoses.where(from).z - pos.z) : 0;
    hoses.show(!from ? null : to ? hoses.plug(to, hoses.where(from)) : hand, to ? !why : far <= HOSE); if (!from && !end || other) return false;
    unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; $('aim').classList.toggle('on', !!end);
    if (does) {
      if (end) turnTo(hoses.where(end)); player.land = 0.5; heldFor = 0;
      if (!end && hoses.from?.type === 'nozzle') say('Click the fuel tank of a vehicle, a fuel generator or a barrel'); else if (!end) say('Click a barrel, the fuel tank of a vehicle, a tanker, the tap of a well or a water trough, a fuel generator, or the tap of an oil pump, a refinery or a powder mill'); else if (!from) hoses.from = end; else if (own) { hoses.from = null; say('You let go of the hose'); } else if (old) say('There is a hose between them already'); else if (why) say(why);
      else { if (from.type !== 'nozzle') items.use(isHose); const h = hoses.join(from, to); hoses.from = null; say(hoses.about(h).replace('Hose: ', 'Connected: ')); }
      hoses.show(null); player.hold(items.inHands); if (!hoses.from && !items.has(isHose)) return true;
    }
    const now = hoses.from, can = end && now?.o !== end.o, no = now && can ? hoses.between(now, end) ? 'There is a hose between them already' : hoses.why(now, end) : null, info = no ?? (now ? `${Math.round(Math.hypot(hoses.where(now).x - (can ? hoses.where(end) : pos).x, hoses.where(now).z - (can ? hoses.where(end) : pos).z))} of ${HOSE} m${can ? `. ${hoses.text(end)}` : ''}` : hoses.text(end));
    const word = no || !end ? null : !now ? `Start the hose at the ${hoses.nameOf(end)}` : can ? `Connect the ${hoses.nameOf(end)}` : null; $('build').textContent = 'Build';
    if (noteFor > 0) tell(note, word && (now ? 'Connect' : 'Start hose'), now ? 'Let go' : 'Place', note);
    else tell((word ? `<b>Click</b> ${word} ` : now && !no ? now.type === 'nozzle' ? '<b>Click</b> a fuel tank ' : '<b>Click</b> what it should go to ' : '') + (now?.type === 'nozzle' ? '<b>E</b> Put it back ' : now ? '<b>Right click</b> Let go ' : '') + `<span class="info">${info}</span>`, word && (now ? 'Connect' : 'Start hose'), now ? 'Let go' : 'Place', info);
    return true;
  }
  /** At a gas station that is finished: a click takes the hose of a pump, or fills the canister or the barrel that is held. At the tank those are poured in. E switches its light. Gives whether that is all that can happen now. */
  function atStation(o, does, takes) {
    const { pos } = player, n = power.partOf(o, pos), hand = items.jug(() => true), cask = inHand(inBarrel) ? inBarrel(inHand(inBarrel)) : null; if (items.next && !hand && !cask) return false;
    const busy = n > 0 && hoses.busy(o, n), fits = hand ? JUG - items.wear[hand] : cask && (!cask.n || cask.kind === 'fuel') ? (BARREL - cask.n) * LITRES : 0, holds = hand ? items.wear[hand] : cask?.kind === 'fuel' ? cask.n * LITRES : 0, what = hand ? 'canister' : 'barrel';
    const act = !items.next ? n ? busy ? 'Put the hose back' : 'Take the hose' : null : n ? fits > 0.5 ? `Fill the ${what}` : null : holds ? 'Pour it in' : null, light = !items.next && power.ends(o).length > 0 && !(coarse && act);
    unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; $('aim').classList.add('on'); $('build').textContent = 'Build';
    if (act && does || busy && takes) {
      turnTo(n ? hoses.power.spout(o, n) : { x: o.x, z: o.z }); player.land = 0.5; heldFor = 0;
      if (!items.next) { if (busy) { const h = hoses.list.find(h => h.a.type === 'nozzle' && h.a.o === o && h.a.s === n); if (h) hoses.part(h); say('The hose is back on the pump'); } else if (o.fuel < 1) say('The tank is empty. Fill it from a tanker or a barrel first'); else { hoses.from = { type: 'nozzle', o, s: n }; say('Click the fuel tank of a vehicle with it'); } }
      else if (n) { const m = hand ? Math.min(fits, Math.floor(o.fuel)) : Math.min(fits, Math.floor(o.fuel / LITRES) * LITRES); if (m < 1) say('The tank of the gas station is empty'); else { o.fuel = Math.max(0, o.fuel - Math.ceil(m)); if (hand) { items.wear[hand] = Math.min(JUG, items.wear[hand] + m); player.pour(); } else items.refill(barrelOf('fuel', cask.n + m / LITRES)); say(`${Math.round(m)} L filled in. ${capital(power.tankText(o))} left`); } }
      else { const room = o.plan.most - o.fuel, m = hand ? Math.min(holds, room) : Math.min(holds, Math.floor(room / LITRES) * LITRES); if (m < 0.5) say('The tank of the gas station is full'); else { power.pourIn(o, m); if (hand) { items.wear[hand] -= m; player.pour(); } else items.refill(barrelOf('fuel', cask.n - m / LITRES)); say(`${Math.round(m)} L poured in. ${power.tankText(o)}`); } }
      player.hold(items.inHands); return true;
    }
    if (light && takes) { power.lamps.flip(o); player.land = 0.5; return true; }
    const info = power.left(o), turn = light ? o.off ? 'Turn the light on' : 'Turn the light off' : null; if (noteFor > 0) tell(note, act ?? turn, items.next ? 'Place' : null, note); else tell((act ? `<b>Click</b> ${act} ` : '') + (turn ? `<b>E</b> ${turn} ` : '') + (items.next ? '<b>Right click</b> Place ' : '') + `<span class="info">${info}</span>`, act ?? turn, items.next ? 'Place' : null, info); return true;
  }
  /** With shears in the hands a click cuts the wire or cable that is looked at. It falls down right there. Gives whether there is one. */
  function snipping(seen, on, does, other) {
    if (!on || !input.active || out || !items.holds('shears') || power.from || seen.sheep) return false; const at = power.aimed(player.pos, p => passes([p])); if (!at || hidden([at]) || other) return false;
    unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; $('aim').classList.add('on'); $('build').textContent = 'Build'; const { pos } = player;
    if (does) {
      turnTo(at); power.part(at.wire); items.tumble(at.wire.kind, 1, [0, 0.2, 0.4, 0.6, 0.8].map(u => ({ x: at.x + (pos.x - at.x) * u, z: at.z + (pos.z - at.z) * u, turn: 0 })), at.y); player.land = 0.5; heldFor = 0; say(`You cut the ${at.wire.kind}`); wear('shears');
    }
    if (noteFor > 0) tell(note, does ? null : 'Cut', 'Place', note); else tell(`<b>Click</b> Cut the ${at.wire.kind}`, 'Cut', 'Place'); return true;
  }
  // The crank of a sawmill is turned for as long as E is held. mill: which one, side: the crank on which side, there: whether the player stands at it yet, time: how long ago it began.
  let cranking = null; const freeHand = () => items.heavy ? null : ['R', 'L'].find(h => !items.held[h]) ?? null;
  function takeCrank(mill) {
    const side = sawmills.sideAt(mill, player.pos); heldFor = 0;
    if (!freeHand()) say('You need a free hand to turn the crank'); else if (!side) say('Go to the crank in the middle of the sawmill'); else cranking = { mill, side, there: false, time: 0 };
  }
  /** Walks up to the crank and turns it, or lets go of it. Sets wish while the player walks there. */
  function crank(dt, m) {
    const { mill, side } = cranking, hand = freeHand(), p = sawmills.stand(mill, side), dx = p.x - player.pos.x, dz = p.z - player.pos.z, d = Math.hypot(dx, dz);
    if (!input.active || out || !input.holding() || !hand || !mill.job || !sawmills.list.includes(mill) || Math.hypot(m.x, m.y) > 0.1 || d > 2.2) { cranking = player.crank = null; return; }
    cranking.time += dt; if (d < 0.1) cranking.there = true;
    if (!cranking.there) { if (cranking.time > 2) { say('There is no room at the crank on this side'); cranking = null; } else wish.set(dx, 0, dz).multiplyScalar(Math.min(1, 0.25 + d) / d); return; }
    const at = sawmills.handle(mill, side), to = Math.atan2(mill.x - player.pos.x, mill.z - player.pos.z) - player.facing; wish.set(0, 0, 0); player.facing += Math.atan2(Math.sin(to), Math.cos(to)) * (1 - Math.exp(-14 * dt));
    player.crank = { hand, at, up: Math.min(1, Math.max(0, (at.y - mill.group.position.y - 0.72) / 0.4)) };
  }
  /** What is said while the crank is turned. */
  function atCrank() {
    unmark(); items.mark(null); chopping = false; wrecking = digging = mining = null; heldFor = 0; $('aim').classList.add('on');
    const { mill } = cranking, left = `Sawing ${SAWN.find(r => r.makes === mill.job.makes).name}: ${sawmills.left(mill)} s`; tell(`<span class="info">${left}</span>`, 'Turn', null, left);
  }
  /** The menu of a sawmill: what it makes from every log that is placed on it. */
  function setMill(mill) {
    builder.list('Sawmill', SAWN.map(r => ({ name: r.name.replace(/^./, c => c.toUpperCase()), needs: `${r.count} from a log` })), i => { mill.makes = SAWN[i].makes; heldFor = 0; say(`The sawmill makes ${SAWN[i].name} now`); });
    builder.mark(SAWN.indexOf(sawmills.chosen(mill)));
  }
  /** Which list a cart, a truck or a trailer belongs to, whether a list is one of those, and everything with wheels that is parked at a market. */
  const kitOf = c => trucks.list.includes(c) ? trucks : trailers.list.includes(c) ? trailers : carts, wheeled = kit => kit === carts || kit === trucks || kit === trailers, parkedAt = market => [carts, trucks, trailers].flatMap(kit => markets.parked(market, kit));
  /** The horses at a market: on its parking area, also in front of a cart, or beside the stall, where a new one waits. */
  const horsesAt = market => horses.list.filter(h => h !== horses.ridden && !h.to && (h.cart && parkedAt(market).includes(h.cart) || inYard(markets.yard(market), h.x, h.z, 0.3) || Math.hypot(h.x - market.x, h.z - market.z) < 6.5));
  /** The sheep there, in the same way. */
  const flockAt = (market, kit) => kit.list.filter(s => inYard(markets.yard(market), s.x, s.z, 0.3) || Math.hypot(s.x - market.x, s.z - market.z) < 6.5);
  const heapsAt = market => bunkers.list.filter(b => b.pile && b.n && inYard(markets.yard(market), b.x, b.z, 0.5));
  /** Everything that can be sold at a market now, as [kind, how many]: from its table for selling, from the ground and the handcarts on its parking area, and from the hands. */
  function goods(market) {
    if (items.stale) items.refresh();      // so that nothing that was just sold is counted again
    const heaps = heapsAt(market).flatMap(b => Array(b.n).fill({ kind: b.kind })), all = [...markets.selling(market), ...heaps, ...parkedAt(market).filter(c => !c.berth).flatMap(c => c.load), ...markets.lying(market, items.near)].map(it => it.kind).concat(items.all).flatMap(k => inCrate(k)?.n ? Array(inCrate(k).n).fill(inCrate(k).kind) : [k]);      // what is in crates too
    return Object.keys(PRICES).map(kind => [kind, all.filter(k => k === kind).length]);
  }
  /** What a used thing is worth at a market, or 0 when nobody buys it: less when it is worn, more with fuel or bullets in it. */
  function oddWorth(kind, wear = 0) {
    const mag = magOf(kind); if (mag) return Math.floor(PRICES[mag.base] * mag.n / mag.most); const { gun, tool, life } = ITEMS[kind], full = ODDS[kind]; if (!full) return 0; if (kind === 'backpack') return bag.packs[wear]?.length ? 0 : full;
    if (gun) return full + Math.floor(PRICES[gun.mag] * wear / gun.holds); if (kind === 'canister' || isTank(kind)) return full + Math.floor(wear / LITRES * TEN_LITRES.fuel); return tool && life ? Math.max(1, Math.floor(full * leftOf(kind, wear))) : full;
  }
  /** Everything else at a market that somebody pays for: tools, containers, seeds, liquids. Each is { key, n, name, pays, sell }, one for every kind. goods: kinds of goods that have no row of their own. Crates and barrels only go when they are empty, and pallets when nothing is on them. */
  function oddsAt(market) {
    if (items.stale) items.refresh();
    const all = new Map(), add = (key, n, pays, name, sell) => { if (!pays) return; const o = all.get(key) ?? all.set(key, { key, n: 0, pays: 0, name, sells: [] }).get(key); o.n += n; o.pays += pays; o.sells.push(sell); };
    const one = (kind, wear, off, turn, bare) => {
      const crate = inCrate(kind), drum = inBarrel(kind), wet = drum?.n && TEN_LITRES[drum.kind];
      if (crate?.n) { if (!(crate.kind in PRICES)) add(crate.kind, crate.n, crate.n * oddWorth(crate.kind), n => some(n, crate.kind), () => turn('crate')); return; }
      if (wet) return add('liquid ' + drum.kind, drum.n, drum.n * wet, n => `${(n * LITRES).toLocaleString('en-US')} L of ${LIQUIDS[drum.kind].name}`, () => turn('barrel')); if (!bare() || kind in PRICES) return;
      const base = drum ? 'barrel' : magOf(kind)?.base ?? kind; add(base, 1, oddWorth(drum ? 'barrel' : kind, wear), n => some(n, base), off);
    };
    // Whether nothing lies on it. What is of the same kind and goes too doesn't count.
    const bareIn = (list, it) => () => { const base = baseOf(it.kind); if (base !== 'pallet' && base !== 'crate' && base !== 'barrel') return true; const wide = base === 'pallet' ? 1 : 0.35; return !list.some(o => { if (o === it || o.y < it.y + 0.05) return false; const dx = o.x - it.x, dz = o.z - it.z, s = Math.sin(it.turn), c = Math.cos(it.turn); if (base === 'pallet' ? Math.abs(dx * c - dz * s) > 0.52 || Math.abs(dx * s + dz * c) > wide : Math.hypot(dx, dz) > wide) return false; return baseOf(o.kind) !== base || !!(inCrate(o.kind)?.n || inBarrel(o.kind)?.n) || !bareIn(list, o)(); }); };
    for (const [tops, c] of [[markets, market], ...parkedAt(market).filter(c => !c.berth).map(c => [kitOf(c), c])]) for (const it of c === market ? markets.selling(c) : [...c.load]) one(it.kind, it.wear, () => tops.off(c, it), kind => tops.turnInto(c, it, kind), bareIn(c.load, it));
    const lying = markets.lying(market, [...items.near]); for (const it of lying) one(it.kind, it.wear, () => items.forget(it), kind => { it.kind = kind; items.stale = true; }, bareIn(lying, it));
    const was = { ...items.held }; for (const h of items.order) one(items.held[h], items.wear[h], () => items.use(k => k === was[h]), kind => { items.held[h] = kind; }, () => true);
    for (const c of parkedAt(market)) if (c.liquid?.n && TEN_LITRES[c.liquid.kind]) { const { kind, n } = c.liquid; add('liquid ' + kind, n, n * TEN_LITRES[kind], n => `${(n * LITRES).toLocaleString('en-US')} L of ${LIQUIDS[kind].name}`, () => hoses.fill(c, null, 0)); }
    for (const b of heapsAt(market)) if (!(b.kind in PRICES)) add(b.kind, b.n, b.n * oddWorth(b.kind), n => some(n, b.kind), () => bunkers.remove(b));
    return [...all.values()];
  }
  const worth = list => list.reduce((sum, [kind, n]) => sum + n * PRICES[kind], 0), euro = n => '€' + n.toLocaleString('en-US');
  /** A free place on the parking area of a market for something small, or for an animal, the closest to its counter first, or null. */
  function onYard(market, wide, free) {
    const { x, z, turn } = markets.yard(market), s = Math.sin(turn), c = Math.cos(turn), all = [];
    for (let b = -2.4; b <= 2.4; b += wide) for (let a = 0; a <= 7; a += wide) for (const d of a ? [a, -a] : [0]) { const ahead = b * market.side; all.push({ x: x + c * d + s * ahead, z: z - s * d + c * ahead }); } return all.find(free) ?? null;
  }
  /** Seeds and vegetables lie on the parking area. A second one of a kind makes a heap with the first, and more go into that. Gives where it went, or null when there is no room. */
  function buyLoose(market, kind) {
    const heap = heapsAt(market).filter(b => b.kind === kind && b.n < HOLDS).sort((a, b) => b.n - a.n)[0]; if (heap) { bunkers.put(heap, kind); return `heap of ${heap.n}`; }
    const mine = markets.lying(market, items.loose).filter(o => o.kind === kind && o.y < 0.5), first = mine[0], piles = bunkers.list.filter(b => b.pile), apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    if (first && !piles.some(b => apart(b, first) < bunkers.wide(b) + 0.4)) { const all = mine.filter(o => apart(o, first) < 1.3); items.lift(all); return `heap of ${bunkers.start(first, kind, all.length + 1).n}`; }
    const lies = [...items.near, ...items.loose], p = onYard(market, 0.5, p => !lies.some(o => apart(o, p) < 0.95) && !piles.some(b => apart(b, p) < bunkers.wide(b) + 0.9) && !obstaclesNear(p.x, p.z).some(o => !(o.house && o.top < 0.5) && apart(o, p) < o.r + 0.45)); if (!p) return null;
    items.put({ kind, x: p.x, z: p.z, turn: p.x * 3 + p.z }); return 'on parking';
  }
  /** Buys one thing. Gives where it went: on the table for buying, or on the parking area when that is full. */
  function buy(market, kind) {
    money -= WARES[kind]; player.land = 0.3; heldFor = 0; if (isBulk(kind)) { const went = buyLoose(market, kind); if (went) return went; }
    if (markets.shelve(market, kind)) return 'on the table';
    const lies = [...items.near, ...items.loose], p = onYard(market, 0.5, p => !lies.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.45) && !obstaclesNear(p.x, p.z).some(o => !(o.house && o.top < 0.5) && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.2)) ?? markets.yard(market);
    items.put({ kind, x: p.x, z: p.z, turn: p.x * 3 + p.z }); return 'on parking';
  }
  /** Buys an animal. It appears on the parking area, or beside the stall when that is full. */
  function buyAnimal(market, kit = horses, price = HORSE_PRICE) {
    const at = (s, a) => ({ x: market.x + Math.cos(market.turn) * s + Math.sin(market.turn) * a, z: market.z - Math.sin(market.turn) * s + Math.cos(market.turn) * a }), side = market.side;
    const free = p => [-0.6, 0, 0.6].every(d => { const x = p.x + Math.sin(market.turn) * d * side, z = p.z + Math.cos(market.turn) * d * side; return Math.hypot(x - player.pos.x, z - player.pos.z) > 1 && !obstaclesNear(x, z).some(o => Math.hypot(o.x - x, o.z - z) < o.r + 0.45); });
    const spots = [3, -3, 4.4, -4.4, 5.8, -5.8].map(s => at(s, 0.2 * side)), lot = onYard(market, 1.2, free), p = lot ?? spots.find(free) ?? spots[0], where = lot ? 'on the parking area' : 'beside the stall';
    player.land = 0.3; if (kit !== horses) { money -= price; kit.buy(p.x, p.z, market.turn + (side < 0 ? Math.PI : 0)); return lot ? 'on parking' : 'beside the stall'; }
    money -= HORSE_PRICE; const h = horses.buy(p.x, p.z, market.turn + (side < 0 ? Math.PI : 0)); say(horses.goal(h) ? 'You bought a horse. Ride it to your horse cart' : `You bought a horse. It waits ${where}`);
  }
  const shine = () => $('money').animate?.([{ background: '#b9cf7f' }, { background: '#f6e7c4' }], 1200);
  // What can be bought at a market, in groups. The vehicles cost FACTOR times what the market pays for one.
  const FACTOR = 2, LOTS = [
    ['Vehicles', 'trucks, forklift, tractor', ['Pickup', 'Truck', 'Tipper', 'Tanker truck', 'Log truck', 'Semi-truck', 'Forklift', 'Tractor', 'Harvester']],
    ['Small trailers', 'and the dolly', ['Trailer', 'Small log trailer', 'Small tipper trailer', 'Small tanker trailer', 'Trailer home', 'Dolly']],
    ['Semi-trailers', 'short and normal', ['Short semi-trailer', 'Short ramp semi-trailer', 'Short tipper trailer', 'Short tanker trailer', 'Short log semi-trailer', 'Semi-trailer', 'Ramp semi-trailer', 'Tipper trailer', 'Tanker trailer', 'Log semi-trailer']],
    ['Farm equipment', 'for tractor and harvester', ['Front loader', 'Log claw', 'Cultivator', 'Seeder', 'Sprayer', 'Header trailer', 'Wheat header', 'Corn header', 'Root header']]];
  const vehiclePrice = name => CART_PRICE[name.toLowerCase()] * FACTOR;
  function shop(market) {
    const herds = ['horse', 'sheep', 'chicken', 'pig'], all = [['Plants and seeds', 'saplings, seeds, vegetables', () => shopGoods(market, 'Plants and seeds', ['sapling', 'berry', 'seeds', 'cornseed', 'carrot', 'potato'])], ['Animals', 'horse, sheep, chicken, pig', () => shopGoods(market, 'Animals', herds)], ...LOTS.map(([name, needs, names]) => [name, needs, () => shopVehicles(market, name, names)])];
    builder.list('Buy', all.map(([name, needs]) => ({ name, needs, stay: true })), i => all[i][2]());
  }
  /** went: what was just bought and where it is. */
  function shopGoods(market, title, kinds, went) {
    const BEASTS = { horse: [HORSE_PRICE, 'a horse'], sheep: [SHEEP_PRICE, 'a sheep', sheep], chicken: [CHICKEN_PRICE, 'a chicken', chickens], pig: [PIG_PRICE, 'a pig', pigs] }, rows = kinds.map(kind => [kind, ...(BEASTS[kind] ?? [WARES[kind], a(kind)])]);
    builder.list(title, rows.map(([kind, price, name]) => ({ name: `Buy ${name}`, needs: went?.kind === kind ? went.at : euro(price), off: money < price, stay: kind !== 'horse' && money >= price })), i => {
      const [kind, price, name, kit] = rows[i]; if (money < price) return say(`You need ${euro(price)} to buy ${name}`); if (kind === 'horse') return buyAnimal(market);
      shopGoods(market, title, kinds, { kind, at: kit ? buyAnimal(market, kit, price) : buy(market, kind) }); builder.mark(i); builder.shownAt = 0;      // the next one can be bought at once
    }); builder.below(() => shop(market));
  }
  function shopVehicles(market, title, names) {
    builder.list(title, names.map(name => ({ name, needs: euro(vehiclePrice(name)), off: money < vehiclePrice(name) })), i => buyVehicle(market, names[i])); builder.below(() => shop(market));
  }
  /** Room for a vehicle on the parking area, along it, or null. */
  function lotFor(market, plan) {
    const name = plan.name.toLowerCase(), m = [...Object.values(MODELS), ...Object.values(TRAILERS)].find(m => m.name === name), back = m.mid - m.hl, front = Math.max(m.mid + m.hl, m.bar ?? -9), y = markets.yard(market), c = Math.cos(y.turn), s = Math.sin(y.turn), { pos } = player;
    for (const way of [1, -1]) for (const ahead of [1.35, -1.25, 0]) for (let from = -YARD.wide / 2 + 0.1; from + front - back <= YARD.wide / 2; from += 0.5) {
      const across = way * (from - back), b = ahead * market.side, x = y.x + c * across + s * b, z = y.z - s * across + c * b, turn = y.turn + way * Math.PI / 2, dx = pos.x - x, dz = pos.z - z, l = dx * Math.sin(turn) + dz * Math.cos(turn), w = dx * Math.cos(turn) - dz * Math.sin(turn);
      if (l > back - 0.6 && l < front + 0.6 && Math.abs(w) < m.hw + 0.6 || plan.check(x, z, turn)) continue; return { x, z, turn };
    }
    return null;
  }
  /** Buys a vehicle. It stands on the parking area, finished and with a full tank. */
  function buyVehicle(market, name) {
    const price = vehiclePrice(name), plan = spawns().find(p => p.name === name), what = name.toLowerCase(); if (money < price) return say(`You need ${euro(price)} for a ${what}. You have ${euro(money)}`);
    const lot = lotFor(market, plan); if (!lot) return say(`There is no room for a ${what} on the parking area`);
    money -= price; complete(plan, lot.x, lot.z, lot.turn); player.land = 0.5; heldFor = 0; shine(); say(`Your ${what} stands on the parking area`); save(true);
  }
  /** The carts and trucks on the parking area, sold one by one. Tool racks on them go along, for what they are made of. Nothing else may be on them. The horse in a cart stays, horses are sold on their own. */
  const motorWorth = kind => Object.entries(ENGINES[kind].from).reduce((n, [k, m]) => n + m * PRICES[k], 0);
  const racksOn = c => racks.list.filter(r => r.cart === c), paidFor = c => CART_PRICE[kitOf(c) !== carts ? kitOf(c).nameOf(c) : c.big ? 'big' : 'small'] + racksOn(c).filter(r => !isRear(r)).reduce((sum, r) => sum + r.plank * PRICES.plank + r.stick * PRICES.stick + r.iron * PRICES.iron, 0) + (c.gauge ? PRICES.screen : 0) + (c.turbo ? PRICES.turbo : 0) - (c.motorless ? motorWorth('engine') : c.motorKind ? motorWorth('engine') - motorWorth(c.motorKind) : 0) + (c.tankIron ?? 0) * PRICES.iron - Math.max(0, (c.model?.parts?.hitch ?? 0) - (c.has?.hitch ?? 0)) * PRICES.iron;      // an engine is made from four iron bars, a hitch from one, fuel tanks see TANKS
  /** Why one can't be sold now, or null. */
  const unsold = c => racksOn(c).some(r => r.load.length) ? `Take the ${racksOn(c).some(r => r.load.length && r.fuel) ? 'canisters' : racksOn(c).some(r => r.load.length && r.hose) ? 'hoses' : 'tools'} off the racks first` : holding({ kit: kitOf(c), it: c }, true);
  function sellCart(market) {
    const parked = parkedAt(market), herd = horsesAt(market), beasts = [[sheep, 'sheep', 'sheep', s => sheep.young(s) ? LAMB_WORTH : SHEEP_WORTH], [chickens, 'chicken', 'chickens', s => chickens.young(s) ? CHICK_WORTH : CHICKEN_WORTH], [pigs, 'pig', 'pigs', pigWorth], [foals, 'foal', 'foals', () => FOAL_WORTH]].map(([kit, name, names, worth]) => { const all = flockAt(market, kit).sort((a, b) => worth(a) - worth(b)); return { kit, name, names, n: all.length, it: all.at(-1), pays: all.length ? worth(all.at(-1)) : 0 }; }).filter(o => o.n);      // the one that brings the most goes first
    builder.list(herd.length || beasts.length ? 'Sell a vehicle or animal' : 'Sell a vehicle', [...parked.map(c => ({ name: kitOf(c).nameOf(c).replace(/^./, l => l.toUpperCase()), needs: c.trailer ? 'trailer on it' : kitOf(c) === trailers && c.front ? c.model.fixed ? 'on the tractor' : 'hitched' : c.load.length || c.liquid?.n || c.seeds?.n || c.grain?.n || c.grist?.n || c.bears || c.stack?.some(Boolean) || c.riders?.length ? 'not empty' : c.berth?.hired ? `${c.berth.hired.name} lives in it` : unsold(c) ? 'tools on it' : euro(paidFor(c)), off: !!unsold(c) })), ...herd.map(h => ({ name: h.cart ? 'Horse in the cart' : 'Horse', needs: euro(HORSE_WORTH) })), ...beasts.map(o => ({ name: o.n > 1 ? `One of ${o.n} ${o.names}` : capital(o.name), needs: euro(o.pays) }))], i => {
      const beast = beasts[i - parked.length - herd.length]; if (beast) { beast.kit.remove(beast.it); earn(beast.pays); player.land = 0.5; heldFor = 0; shine(); return say(`You sold a ${beast.name} for ${euro(beast.pays)}`); }
      const h = herd[i - parked.length]; if (h) { horses.remove(h); earn(HORSE_WORTH); player.land = 0.5; heldFor = 0; shine(); return say(`You sold the horse for ${euro(HORSE_WORTH)}`); }
      const c = parked[i], kit = kitOf(c), name = kit.nameOf(c), no = unsold(c); if (no) return say(no);
      const horse = !!c.horse; if (horse) horses.unhitch(c); const paid = paidFor(c), extra = racksOn(c).filter(r => !isRear(r)); unmark(); for (const r of extra) racks.remove(r); kit.remove(c); earn(paid); player.land = 0.5; heldFor = 0; shine();
      say(`You sold the ${name}${extra.length ? ` with ${extra.length} ${extra.every(r => !r.fuel && !r.hose) ? 'tool ' : extra.every(r => r.fuel) ? 'fuel ' : extra.every(r => r.hose) ? 'hose ' : ''}rack${extra.length > 1 ? 's' : ''}` : ''} for ${euro(paid)}${horse ? '. The horse stays here' : ''}`);
    });
  }
  /** The menu for all that has no row in the first one. more: goods that found no room there, as [kind, how many]. page: nine at a time. */
  function sellOdds(market, page = 0) {
    const rest = tradeRows(market).more.map(([kind, n]) => ({ kind, n, pays: n * PRICES[kind], name: n => some(n, kind) })), all = [...rest, ...oddsAt(market)], pages = Math.ceil(all.length / 9), at = page < pages ? page : 0, shown = all.slice(at * 9, at * 9 + 9); if (!all.length) return builder.close();
    builder.list('Sell something else', [...shown.map(o => ({ name: `Sell ${o.name(o.n)}`, needs: euro(o.pays), stay: all.length > 1 })), ...(pages > 1 ? [{ name: 'More', needs: `page ${at + 1} of ${pages}`, stay: true }] : [])], i => {
      if (i === shown.length) return sellOdds(market, at + 1); const { kind, key } = shown[i]; if (kind) { sellGoods(market, [[kind, goods(market).find(([k]) => k === kind)[1]]]); if (all.length > 1) sellOdds(market, at); return; }
      const now = oddsAt(market).find(o => o.key === key); if (!now) return say('That is not here any more'); for (const sell of now.sells) sell(); items.stale = true; earn(now.pays); player.land = 0.5; heldFor = 0; player.hold(items.inHands); say(`You sold ${now.name(now.n)} for ${euro(now.pays)}`); shine(); if (all.length > 1) sellOdds(market, at);
    });
  }
  /** Seven kinds of goods fit in the menu. When there are more, one that isn't here is left out, the last one first. more: those that are here and still found no room. */
  function tradeRows(market) {
    const every = goods(market), list = [...every], more = []; while (list.length > 7) { const k = list.findLastIndex(([, n]) => !n), [out] = list.splice(k < 0 ? list.length - 1 : k, 1); if (k < 0) more.unshift(out); } return { every, list, more };
  }
  /** The menu of a market: what is there and what it brings. Carts have a menu of their own, so that they are never sold along with the rest. */
  function trade(market) {
    const { every, list, more } = tradeRows(market), all = worth(every), odd = more.length + oddsAt(market).length;
    const parked = parkedAt(market).length + horsesAt(market).length + flockAt(market, sheep).length + flockAt(market, chickens).length + flockAt(market, pigs).length + flockAt(market, foals).length, rows = [{ name: 'Sell all goods', needs: euro(all), off: !all }, ...list.map(([kind, n]) => ({ name: `Sell ${n ? some(n, kind) : many(kind)}`, needs: n ? euro(n * PRICES[kind]) : `${euro(PRICES[kind])} each`, off: !n })),
      { name: 'Sell a vehicle or animal', needs: parked ? `${parked} here` : 'none here', off: !parked, stay: !!parked }, { name: 'Sell something else', needs: odd ? `${odd} ${odd === 1 ? 'kind' : 'kinds'} here` : 'tools, crates, fuel', off: !odd, stay: !!odd }];
    builder.list('Sell', rows, i => {
      if (i === rows.length - 1) return odd ? sellOdds(market) : say('Bring tools, crates, barrels or a tanker here to sell them'); if (i === rows.length - 2) return parked ? sellCart(market) : say('Bring a cart, a truck or an animal to the parking area to sell it');
      const now = goods(market), chosen = (i ? now.filter(([kind]) => kind === list[i - 1][0]) : now).filter(([, n]) => n); if (!chosen.length) return say(i ? `There ${isMass(list[i - 1][0]) ? 'is' : 'are'} no ${many(list[i - 1][0])} here to sell` : 'There are no goods here to sell');
      sellGoods(market, chosen);
    });
  }
  /** Sells all there is of some kinds of goods, as [kind, how many]. */
  function sellGoods(market, chosen) {
    for (const [kind] of chosen) {
      for (const [tops, c] of [[markets, market], ...parkedAt(market).filter(c => !c.berth).map(c => [kitOf(c), c])]) for (const it of (c === market ? markets.selling(c) : c.load).filter(it => it.kind === kind).sort((a, b) => b.y - a.y)) tops.off(c, it);
      for (const b of heapsAt(market)) if (b.kind === kind) bunkers.remove(b);
      for (const it of markets.lying(market, [...items.near]).filter(it => it.kind === kind).sort((a, b) => b.y - a.y)) items.forget(it);
      // Crates stay behind, empty.
      for (const [tops, c] of [[markets, market], ...parkedAt(market).filter(c => !c.berth).map(c => [kitOf(c), c])]) for (const it of c.load) if (inCrate(it.kind)?.kind === kind) tops.turnInto(c, it, 'crate');
      for (const it of markets.lying(market, items.near)) if (inCrate(it.kind)?.kind === kind) { it.kind = 'crate'; items.stale = true; }
      while (items.use(k => k === kind));
    }
    const got = worth(chosen); earn(got); player.land = 0.5; heldFor = 0; player.hold(items.inHands); say(`You sold ${chosen.map(([kind, n]) => some(n, kind)).join(', ')} for ${euro(got)}`);
    shine();
  }
  /** What was sawn drops to the ground. */
  const sawn = (mill, r) => items.tumble(r.makes, r.count, sawmills.drops(mill), 0.55);
  /** Bars slide out of a furnace. */
  /** A part falls beside the workbench of a factory. */
  const forged = (factory, kind) => items.tumble(kind, 1, factories.drops(factory), 0.6);
  // ---------- the crosshair ----------
  const sight = new THREE.Vector3();
  /** How far the crosshair misses a thing, in metres, or Infinity when it is not aimed at. In first person it has to be on it, give or take.
   *  In third person the camera looks down from behind, so there it is mostly left and right that counts. */
  function miss(points, r) {
    const o = camera.position, d = sight, flat = Math.hypot(d.x, d.z) || 1e-3, nx = d.x / flat, nz = d.z / flat; let best = Infinity;
    for (const p of points) {
      const x = p.x - o.x, y = p.y - o.y, z = p.z - o.z;
      if (settings.firstPerson) { const t = Math.max(0, x * d.x + y * d.y + z * d.z), off = Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) - r; if (off < 0.65) best = Math.min(best, Math.max(0, off) + (off + r) * 0.1); continue; }
      const px = p.x - player.pos.x, pz = p.z - player.pos.z, side = Math.abs(x * nz - z * nx) - r, along = x * nx + z * nz, high = Math.abs(y - d.y / flat * along);
      if ((side < 0.6 || Math.abs(px * nz - pz * nx) - r < 0.9) && px * nx + pz * nz > -0.3) best = Math.min(best, Math.max(0, side) + (side + r) * 0.1 + high * 0.25);
    }
    return best;
  }
  /** How far the middle of the look passes from the closest of some points, in metres. */
  function passes(points) {
    const o = camera.position, d = sight; return Math.min(...points.map(p => { const x = p.x - o.x, y = p.y - o.y, z = p.z - o.z, t = Math.max(0, x * d.x + y * d.y + z * d.z); return Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t); }));
  }
  /** What could be done with a crate that the player looks at or carries. into: what E turns the crate they look at into, with the thing in the hands. scoop: what the carried crate becomes with the thing they look at. out: what one of the things in the crate is that F takes out. */
  const packing = kind => { const into = items.next && packed(kind, items.next), scoop = items.next && packed(items.next, kind), has = inCrate(kind); return { into, scoop, out: has?.n && items.room(has.kind) ? has.kind : null }; };
  /** Whether the hands can do something with a thing that lies on something else. */
  const grabs = kind => { if (items.room(kind) || kind === 'backpack') return true; const { into, scoop, out } = packing(kind); return !!(into || scoop || out) || draws(kind); };
  /** Whether a canister in the hands can be filled from a thing: a barrel with fuel in it. */
  /** The finished foundation or floor at a place that has no asphalt yet, or null. */
  const slabAt = at => { const p = at && houses.slabAt(at.x, at.z, player.pos.y + 0.35); return p && houses.done(p) && !p.tar ? p : null; };
  const draws = kind => !!kind && inBarrel(kind)?.kind === 'fuel' && !!items.jug(() => true), JUG = ITEMS.canister.water;
  /** Fills the canister that has room from a barrel: gives what the barrel is then, or null. Or from many tens of litres of a tanker, and gives how many are left. */
  function draw(kind, many) {
    const hand = items.jug(n => n < JUG - 0.5), n = many ?? inBarrel(kind).n; if (!hand) { say('The canister is full'); return null; }
    const m = Math.min(n, Math.round((JUG - items.wear[hand]) / LITRES)); items.wear[hand] = n > m || items.wear[hand] + m * LITRES > JUG ? JUG : items.wear[hand] + m * LITRES; player.land = 0.5; heldFor = 0; say(`Canister: ${items.wear[hand]} of ${JUG} L of fuel`); return kind ? barrelOf('fuel', n - m) : n - m;
  }
  const crateText = kind => { const { kind: what, n } = inCrate(kind); return n ? `Crate: ${n} of ${some(crateRoom(what), what)}` : 'The crate is empty'; };
  /** Why the thing in the hands doesn't go in a crate that is looked at. */
  const unfit = kind => { const { kind: what, n } = inCrate(kind); return !packed('crate', items.next) ? 'Empty your hands to pick up the crate' : what === inCrate(packed('crate', items.next)).kind ? 'This crate is full' : `This crate is for ${many(what)}`; };
  /** Whether the player looks right at hitch number i, more than at the tailgate above it, and could take it off. */
  function onHitch(t, i) {
    if (!t.mounts(i) || t.pullsBy(i) || t.onto || !items.room('hitch') || items.holds('hammer')) return false;
    const off = passes(t.seatPoints(i).slice(0, 2)); return off < 0.22 && !(t.atGate(player.pos) && passes(t.gatePoints()) < off);
  }
  const LOADED = 'Take off what lies on the pallet first';
  /** Whether a wall of a house or a closed door is between the player and all of some points. Low walls can be reached over. */
  let around = null; const THROUGH = new Set(['part', 'door', 'hall', 'pane']);      // around: the walls close by, looked for once a look. THROUGH: these are walls themselves, or far bigger than what is in the way
  function hidden(points) {
    const { x, y, z } = player.pos, eye = y + 1.5; around ??= houses.walls.filter(w => w.y1 - w.y0 > 1.5 && w.x0 < x + 4 && w.x1 > x - 4 && w.z0 < z + 4 && w.z1 > z - 4);
    return around.length > 0 && points.every(p => around.some(w => {
      let from = 0, to = 1; const thin = w.x1 - w.x0 < w.z1 - w.z0, ax = thin ? 0.06 : 0, az = thin ? 0 : 0.06;      // only the middle of the wall counts, so that what hangs on it isn't in it
      for (const [a, b, low, high] of [[x, p.x, w.x0 + ax, w.x1 - ax], [eye, p.y, w.y0, w.y1], [z, p.z, w.z0 + az, w.z1 - az]]) {
        if (Math.abs(b - a) < 1e-6) { if (a < low || a > high) return false; continue; } const s = (low - a) / (b - a), t = (high - a) / (b - a); from = Math.max(from, Math.min(s, t)); to = Math.min(to, Math.max(s, t)); if (from > to) return false;
      }
      return true;
    }));
  }
  /** The barrel under the crosshair, also one that is out of reach, or null: what is in it is shown beside the crosshair. */
  const PEEK = 8, WIDE = 0.26;      // how far away it can be, in metres, and how wide it is around its middle
  function peek() {
    camera.getWorldDirection(sight); const { pos } = player, o = camera.position, d = sight, flat = d.x * d.x + d.z * d.z; let best = Infinity, found = null;
    const look = (kind, x, y, z) => {
      if (Math.abs(x - pos.x) > PEEK || Math.abs(z - pos.z) > PEEK || !inBarrel(kind)) return; const dx = o.x - x, dz = o.z - z; let from = 0, to = 40;
      if (flat > 1e-6) { const b = (dx * d.x + dz * d.z) / flat, c = (dx * dx + dz * dz - WIDE * WIDE) / flat, root = b * b - c; if (root < 0) return; from = Math.max(from, -b - Math.sqrt(root)); to = Math.min(to, -b + Math.sqrt(root)); } else if (dx * dx + dz * dz > WIDE * WIDE) return;
      if (Math.abs(d.y) > 1e-6) { const s = (y - o.y) / d.y, t = (y + ITEMS.barrel.high - o.y) / d.y; from = Math.max(from, Math.min(s, t)); to = Math.min(to, Math.max(s, t)); } else if (o.y < y || o.y > y + ITEMS.barrel.high) return;
      if (from <= to && from < best) { best = from; found = { kind, x, y, z }; }
    };
    for (const it of items.loose) look(it.kind, it.x, it.y ?? 0, it.z);
    for (const kit of [carts, trucks, trailers, tables, markets, factories]) for (const c of kit.list) if (c.load?.length && Math.abs((c.x ?? pos.x) - pos.x) < PEEK + 8 && Math.abs((c.z ?? pos.z) - pos.z) < PEEK + 8) for (const it of c.load) if (inBarrel(it.kind)) { const p = kit.pointsOf(c, it)[0]; if (p) look(it.kind, p.x, p.y - 0.15, p.z); }
    for (const h of halls.list) if (Math.abs(h.x - pos.x) < PEEK + 12 && Math.abs(h.z - pos.z) < PEEK + 12) for (const it of halls.allOf(h, inBarrel)) look(it.kind, it.x, it.y, it.z);
    if (found) { around = houses.walls.filter(w => w.y1 - w.y0 > 1.5 && w.x0 < pos.x + PEEK && w.x1 > pos.x - PEEK && w.z0 < pos.z + PEEK && w.z1 > pos.z - PEEK); if (hidden([0.2, 0.6].map(y => ({ x: found.x, y: found.y + y, z: found.z })))) found = null; around = null; }
    return found?.kind ?? (inBarrel(items.target?.kind) ? items.target.kind : null);
  }
  let peeked = null;      // stood: what is on the input or output of a machine that is looked at
  function showPeek() {
    const kind = $('aim').hidden || builder.mode || desk ? null : peek() ?? (inBarrel(stood) ? stood : null); stood = null; if (kind === peeked) return; peeked = kind; $('peek').hidden = !kind; if (!kind) return;
    const { kind: what, n } = inBarrel(kind), row = $('peek').children; row[0].textContent = n ? `${capital(LIQUIDS[what].name)}, ${n === BARREL ? '' : `${n * LITRES} of `}${BARREL * LITRES} L` : 'Empty barrel'; row[1].hidden = !n; row[1].style.setProperty('--v', n / BARREL); row[1].style.setProperty('--c', LIQUIDS[what]?.color ?? '');
  }
  /** What the crosshair is on and within reach: something for the hands (item, fire, table, cart or bush), wood for the axe, and with a hammer what is finished. */
  /** The thing the crosshair is right on, of everything that lies or hangs within reach, as { it, x, y, z }, or null. */
  function eyed() {
    const { pos } = player, list = items.near.filter(it => Math.hypot(it.x - pos.x, it.z - pos.z) < 3.3 && Math.abs(it.y - pos.y) < 1.7).map(it => ({ it, matrix: items.poseOf(it, new THREE.Matrix4()), ground: true })), flat = Math.hypot(sight.x, sight.z) || 1e-3;
    for (const kit of [tables, markets, factories, furnaces, carts, trucks, trailers]) for (const c of kit.reach(pos)) if (c.load?.length && !c.model?.tub && !kit.topOf(c)?.bulk) for (const it of c.load) list.push({ it, matrix: kit.poseOf(c, it) });
    for (const r of racks.reach(pos)) r.load.forEach((it, i) => { r.meshes[i].updateWorldMatrix(true, false); list.push({ it, matrix: r.meshes[i].matrixWorld }); });
    const hit = strikes(list, camera.position, sight, (x, y, z, o) => (!o.ground || Math.hypot(x - pos.x, z - pos.z) < 2.2) && (settings.firstPerson || ((x - pos.x) * sight.x + (z - pos.z) * sight.z) / flat > -0.3));      // ground: what lies there has to be close by where it is looked at. In third person not what is between the camera and the player
    if (hit) for (const b of bunkers.reach(pos)) if (b.heap?.group.visible && b.heap.mound.visible) { const m = b.heap.mound; m.updateWorldMatrix(true, false); const s = strike(m.geometry, m.matrixWorld, camera.position, sight); if (s?.solid && s.t < hit.t - 0.15) return null; }      // it lies behind a heap, or in it
    return hit;
  }
  function aimed() {
    camera.getWorldDirection(sight); const eyes = eyed(), beside = (settings.firstPerson ? 0.07 : 0.15) + (coarse ? 0.08 : 0);      // beside: how far next to a thing a look still counts, when it is right on none
    const { pos } = player, head = { x: pos.x, y: pos.y + 1.5, z: pos.z }, found = {}; let least = Infinity, near = Infinity; around = null;
    const offer = (kind, thing, points, r, bonus = 0) => { const m = miss(points, r) - bonus; if (m < least && (THROUGH.has(kind) || !hidden(points)) && (kind === 'part' || kind === 'door' || !points.every(p => houses.parted(head, p)))) { least = m; for (const k in found) if (k !== 'wood') delete found[k]; found[kind] = thing; } };
    // Of things to pick up only the one that is really looked at counts.
    const small = (kind, thing, it, points, r, bonus) => { if (eyes ? eyes.it === it : passes(points) - r < beside) offer(kind, thing, eyes ? [eyes] : points, r, bonus + (eyes ? 0.2 : 0)); };
    if (eyes?.ground) small('item', eyes.it, eyes.it, null, 0, 0); else if (!eyes) for (const [it, points] of items.reach(pos)) small('item', it, it, points, thick(it.kind), 0);
    // What is held most likely goes into the fire or the table, so those are easier to hit then.
    for (const f of fires.reach(pos)) offer('fire', f, [{ x: f.x, y: 0.25, z: f.z }], 0.5, fires.ready(f) || items.has(k => fires.takes(f, k)) ? 0.3 : 0);
    for (const t of tables.reach(pos)) offer('table', t, tables.points(t), 0.35, tables.done(t) ? tables.atBench(t, pos) ? 0.3 : 0 : items.has(k => tables.takes(t, k)) ? 0.3 : 0);
    for (const t of tables.reach(pos)) for (const it of t.load) if (grabs(it.kind)) small('top', { table: t, it }, it, tables.pointsOf(t, it), thick(it.kind), tables.meant(t, it, pos, camera.position, sight) ? 0.5 : 0.1);
    for (const s of sawmills.reach(pos)) offer('mill', s, sawmills.points(s), 0.4, sawmills.done(s) || items.has(k => sawmills.takes(s, k)) ? 0.4 : 0);
    for (const m of markets.reach(pos)) {
      if (markets.done(m)) { offer('stall', m, markets.points(m, false), 0.35, 0.4); offer('shop', m, markets.points(m, true), 0.35, 0.4); } else offer('stall', m, markets.points(m), 0.45, items.has(k => markets.takes(m, k)) ? 0.4 : 0);
      for (const it of m.load) if (grabs(it.kind)) small('top', { table: m, it, stall: true }, it, markets.pointsOf(m, it), thick(it.kind), 0.5);
    }
    const hung = racks.reach(pos), aside = r => passes(racks.points(r)), first = hung.filter(r => r.cart).sort((a, b) => aside(a) - aside(b))[0];
    for (const r of hung) {
      const own = !!eyes && r.load.includes(eyes.it); if (r.cart && r !== first && !own) continue;      // side by side the tools of one reach over to the next
      // Over a rack on a cart or a truck the player can look at the load behind it.
      if (r.cart && !own && racks.done(r) && !racks.suits(r, items.next)) { const load = r.cart.load.filter(it => grabs(it.kind)), kit = kitOf(r.cart); if (load.length && passes(load.flatMap(it => kit.pointsOf(r.cart, it))) < passes([...racks.points(r), ...r.load.flatMap(it => racks.pointsOf(r, it))]) - 0.02) continue; }
      offer('rack', r, racks.points(r), 0.2, racks.done(r) ? items.holds('hammer') ? 0.2 : 0.05 : items.has(k => racks.takes(r, k)) ? 0.6 : 0);
      // On a fuel rack the closer place counts: a full one gives its canister, a free one takes the one in the hands.
      const gaps = (r.fuel || r.hose) && racks.suits(r, items.next) ? racks.free(r).flatMap(slot => racks.pointsOf(r, { kind: items.next, slot })) : [], gap = gaps.length ? passes(gaps) : Infinity;
      if (!(r.hose && items.next === 'hose' && racks.free(r).length)) for (const it of r.load) if (items.room(it.kind) && (eyes?.it === it || passes(racks.pointsOf(r, it)) <= gap)) small('tool', { rack: r, it }, it, racks.pointsOf(r, it), 0.1, 0.5);
    }
    for (const f of factories.reach(pos)) {
      offer('works', f, factories.points(f), 0.45, factories.done(f) || items.has(k => factories.takes(f, k)) ? 0.4 : 0);
      for (const it of f.load) if (grabs(it.kind)) small('top', { table: f, it, works: true }, it, factories.pointsOf(f, it), thick(it.kind), 0.5);
    }
    for (const h of halls.reach(pos)) {
      const done = halls.done(h); if (!done || items.holds('hammer')) offer('hall', h, halls.points(h, pos), 0.3, !done && items.has(k => halls.takes(h, k)) ? 0.6 : done && h.plan.unit ? 0.5 : 0);
      const on = done ? halls.sighted(h, camera, pos) : -1, pad = on >= 0 && (!items.next || halls.top(h, on) && grabs(halls.top(h, on)) || !halls.refuses(h, on, items.next, many)) ? on : -1; if (done) for (const [o, points] of halls.near(h, pos)) { if (pad >= 0 && o.store !== null && o.store !== pad) continue; const on = o.store !== null && halls.top(h, o.store); offer('bay', o, points, 0.25, on && grabs(on) || o.store !== null && items.next && (!halls.refuses(h, o.store, items.next, many) || items.box?.n && !halls.refuses(h, o.store, items.box.kind, many)) ? 0.25 : 0); }
    }
    for (const f of furnaces.reach(pos)) {
      const gives = items.has(k => furnaces.takes(f, k)); offer('furnace', f, furnaces.points(f), 0.4, gives ? 0.4 : 0);
      for (const it of f.load) if (!gives && grabs(it.kind) && !(it.kind in MELTS && (heldFor < 0.8 || items.has(k => k in MELTS)))) small('top', { table: f, it, oven: true }, it, furnaces.pointsOf(f, it), thick(it.kind), 0.5);      // what is in the hands goes on it first, and right after that the ore on top is left alone
    }
    for (const o of power.reach(pos)) offer('power', o, power.points(o), o.plan.burns ? 0.55 : o.plan.serves ? 0.4 : 0.25, items.has(k => power.takes(o, k)) || o.plan.liquid && power.done(o) && (items.jug(n => n > 0) || inHand(k => inBarrel(k)?.kind === 'fuel')) ? 0.5 : 0);
    for (const m of mines.reach(pos)) offer('mine', m, mines.points(m), 0.45, items.has(k => mines.takes(m, k)) ? 0.6 : 0);
    for (const m of mines.rocks(pos)) offer('ore', m, mines.rockPoints(m), 0.4, items.holds(mineTool(m.kind)) ? 0.4 : 0);
    for (const s of shelters.reach(pos)) offer('shelter', s, shelters.points(s), 0.4, items.has(k => shelters.takes(s, k)) ? 0.6 : 0);
    for (const c of carts.reach(pos)) {
      if (!carts.done(c)) offer('site', c, carts.points(c), 0.4, items.has(k => carts.takes(c, k)) ? 0.6 : 0);
      else if (!items.next && !c.load.length || carts.front(c, pos)) offer('shafts', c, [...carts.shafts(c), ...carts.points(c)], 0.35);
      else {
        offer('cart', c, carts.points(c), 0.4);
        for (const it of c.load) if (grabs(it.kind)) small('cargo', { cart: c, it }, it, carts.pointsOf(c, it), thick(it.kind), 0.3);
      }
    }
    for (const t of trucks.reach(pos)) {
      if (!t.done) { offer('site', t, trucks.points(t), 0.5, items.has(k => trucks.takes(t, k)) ? 0.6 : 0); continue; }
      for (const i of t.seats) if (!t.mounts(i)) { if (items.next === 'hitch') offer('site', t, t.seatPoints(i), 0.55, 0.4); } else if (onHitch(t, i)) offer('towing', { it: t, i }, t.seatPoints(i).slice(0, 2), 0.2, 0.4);
      offer('shafts', t, trucks.cab(t), 0.4); if (!t.trailer?.model.long) offer('cart', t, trucks.points(t), 0.4);      // a semi-trailer lies over the back of its truck
      if (t.atGate(pos) && !t.seats.some(i => onHitch(t, i))) offer('gate', t, t.gatePoints(), 0.3, 0.15);
      if (!items.holds('canister') && t.atHood(pos) && !t.onto && !items.holds('hammer') && !inHand(k => k === 'hose')) {
        offer('hatch', t.hatch, t.hoodPoints(), 0.4, 0.2); if (t.hatch.open && t.hatch.ajar > 0.6 && passes(t.motorPoints()) < passes(t.hoodPoints().slice(-3)) + (HOODS[t.kind].down ? -0.22 : 0)) { if (items.next === 'turbo' && !t.turbo) offer('site', t, t.motorPoints(), 0.45, 0.6); else if (t.motorless) { if (isEngine(items.next)) offer('site', t, t.motorPoints(), 0.45, 0.6); } else if (items.room(t.turbo ? 'turbo' : 'engine')) offer('motor', t, t.motorPoints(), 0.3, 0.55); }
      }      // a hose looks for fuel tanks itself
      if (!items.holds('hammer')) for (const i of t.tankOrder) if (t.atTank(i, pos) && (t.hasCan(i) || items.jug(() => true))) { const p = t.hasCan(i) ? [...t.canPoints(i), ...t.fuelPoints(i)] : t.fuelPoints(i); offer('nozzle', { t, i }, p, 0.3, 0.6); }
      if (!t.onto && !items.holds('hammer')) for (let i = 0; i < t.model.parts.tank; i++) if (t.atTank(i, pos)) { if (t.hasCan(i)) continue; if (!t.tanksOff.includes(i)) { if (items.room('tank') && passes(t.fuelPoints(i)) < 0.25) offer('fueltank', { t, i }, t.fuelPoints(i), 0.25, 0.45); } else if (isTank(items.next)) offer('site', t, t.fuelPoints(i), 0.5, 0.5); }
      if (!t.model.tub) for (const it of t.load) if (grabs(it.kind)) small('cargo', { cart: t, it }, it, trucks.pointsOf(t, it), thick(it.kind), 0.3);
    }
    for (const t of trailers.reach(pos)) {
      if (!t.done) { offer('site', t, trailers.points(t), 0.5, items.has(k => trailers.takes(t, k)) ? 0.6 : 0); continue; }
      for (const i of t.seats) if (!t.mounts(i)) { if (items.next === 'hitch') offer('site', t, t.seatPoints(i), 0.55, 0.4); } else if (onHitch(t, i)) offer('towing', { it: t, i }, t.seatPoints(i).slice(0, 2), 0.2, 0.4);
      offer('cart', t, trailers.points(t), 0.4);
      if (t.atGate(pos) && !t.seats.some(i => onHitch(t, i))) offer('gate', t, t.gatePoints(), 0.3, 0.15);
      if (!t.model.tub) for (const it of t.load) if (grabs(it.kind)) small('cargo', { cart: t, it }, it, trailers.pointsOf(t, it), thick(it.kind), 0.3);
    }
    for (const t of [...trucks.list, ...trailers.list]) if (t.model.vessel && t.done && t.distance(pos) < 2.6 && t.behindIt(pos)) { const p = t.gaugePoints(); if (!t.gauge) { if (inHand(k => k === 'screen')) offer('bare', t, p, 0.45, 0.6); } else if (!items.holds('hammer') && !inHand(k => inBarrel(k) || k === 'canister') && passes(p) < 0.7) offer('gauge', t, p, 0.2, 0.45); }
    for (const h of horses.reach(pos)) offer('horse', h, horses.points(h), 0.35, 0.2);
    for (const f of foals.reach(pos)) offer('sheep', f, foals.points(f), 0.3, 0.2);
    if (!items.holds('hoe')) for (const f of fields.reach(pos)) offer('field', f, fields.points(f), 0.35, fields.ripe(f) || fields.ready(f) && inHand(isSeed) || fields.dry(f) && items.holds('can') || items.holds('shovel') ? 0.15 : -0.3);
    else for (const f of fields.reach(pos)) if (fields.ripe(f)) offer('field', f, fields.points(f), 0.35, 0.1);
    if (items.holds('sword')) for (const [kit, r] of [[deer, 0.33], [foxes, 0.2], [bears, 0.5], [wolves, 0.27]]) for (const d of kit.reach(pos)) offer('sheep', d, kit.points(d), r, 0.2);      // only one that can't get away is ever this close
    for (const s of wolves.near(pos)) if (s.tame || items.has(isBone)) offer('wolf', s, wolves.points(s), 0.28, 0.4);
    for (const s of sheep.reach(pos)) offer('sheep', s, sheep.points(s), 0.3, items.holds('shears') || s.hungry && items.has(grain) ? 0.4 : 0.25);
    for (const c of chickens.reach(pos)) offer('sheep', c, chickens.points(c), 0.24, c.hungry && items.has(kernels) ? 0.4 : 0);      // an egg right beside it can be picked up
    for (const p of pigs.reach(pos)) offer('sheep', p, pigs.points(p), 0.28, p.hungry && items.has(swill) ? 0.4 : 0.2);
    for (const h of houses.reach(pos, false)) offer('part', h, houses.points(h), 0.3, items.has(k => houses.takes(h, k)) ? 0.6 : -0.1);
    for (const d of houses.doors(pos)) offer(items.holds('hammer') ? 'part' : 'door', d, houses.doorPoints(d), 0.12, d.open ? -0.05 : 0.1);
    if (inHand(k => k === 'glass')) for (const h of houses.bareWindows(pos)) if (passes(houses.panePoints(h)) < 0.6) offer('pane', h, houses.panePoints(h), 0.3, 0.4);
    if (items.holds('hammer')) {
      for (const h of houses.reach(pos, true)) offer('part', h, houses.points(h), 0.2, -0.25);
    }
    if (!items.holds('hammer')) for (const c of contracts.reach(pos)) offer('contract', c, contracts.points(c), 0.2, 0.15);
    for (const w of workers.reach(pos)) if (w.where === 'porch' || !input.pressing()) offer('worker', w, workers.points(w), 0.35, 0.1);
    for (const b of beds.reach(pos)) offer('bed', b, beds.points(b), 0.4, items.has(k => beds.takes(b, k)) ? 0.5 : 0.1);
    for (const d of diners.reach(pos)) offer('diner', d, diners.points(d), 0.4, items.has(k => diners.takes(d, k)) ? 0.5 : 0.1);
    for (const d of desks.reach(pos)) offer('desk', d, desks.points(d), 0.4, items.has(k => desks.takes(d, k)) ? 0.5 : 0.1);
    for (const b of bunkers.reach(pos)) offer('bunker', b, bunkers.points(b), 0.35, items.has(k => bunkers.takes(b, k)) ? 0.5 : 0);
    for (const s of silos.reach(pos)) offer('silo', s, silos.points(s), silos.done(s) ? 0.2 : 0.4, items.has(k => silos.takes(s, k)) ? 0.5 : 0);
    if (inHand(k => k === 'screen')) for (const o of silos.slots(pos, false)) offer('slot', o, silos.slotPoints(o, true), 0.4, 0.45); else for (const o of silos.slots(pos, true)) if (passes(silos.slotPoints(o)) < 0.7) offer('display', o, silos.slotPoints(o), 0.3, 0.45);
    if (items.has(isBulk)) for (const t of silos.pitsNear(pos)) offer('grate', t, silos.pitPoints(t), 0.45, 0.4);
    for (const s of silos.list) if (silos.atLever(s, pos)) offer('lever', s, silos.lever(s), 0.3, 0.25);
    for (const b of belts.reach(pos)) offer('belt', b, belts.points(b, pos), 0.35, items.has(k => belts.takes(b, k)) ? 0.5 : items.holds('hammer') && belts.done(b) ? 0 : -0.15);
    if (inHand(k => k === 'iron')) for (const o of [...wells.tapsNear(pos, false), ...troughs.tapsNear(pos, false)]) offer('socket', o, (o.kit ?? wells).tapPoints(o), 0.35, 0.5);
    for (const o of [...wells.tapsNear(pos, true), ...troughs.tapsNear(pos, true)]) if (!hoses.list.some(h => [h.a, h.b].some(e => e.o === o.w && e.s === o.side)) && passes((o.kit ?? wells).tapPoints(o)) < 0.3) offer('spout', o, (o.kit ?? wells).tapPoints(o), 0.2, 0.55);
    for (const t of troughs.reach(pos)) offer('trough', t, troughs.points(t), 0.4, items.has(k => troughs.takes(t, k) || troughs.fits(t, k)) || t.kind === 'water' && inHand(k => k === 'waterbucket') ? 0.45 : 0);
    for (const t of tower.reach(pos)) offer('tower', t, tower.points(t, pos), 0.8, items.has(k => tower.takes(t, k)) ? 0.3 : -0.1);
    for (const w of wells.reach(pos)) offer('well', w, wells.points(w), 0.6, items.has(k => wells.takes(w, k)) ? 0.4 : 0);
    for (const p of planting.reach(pos)) offer('plot', p, planting.points(p), 0.3, planting.isReady(p) && items.has(k => k in SEEDS) || items.holds('shovel') && (!planting.isYoung(p) || planting.canLift(p)) ? 0.3 : -0.1);
    for (const b of items.holds('axe') ? bushes.close(pos) : bushes.reach(pos)) offer('bush', b, [{ x: b.x, y: 0.45, z: b.z }], 0.6);
    for (const p of mushrooms.reach(pos)) offer('shroom', p, mushrooms.points(p), 0.25, 0.1);
    if (items.holds('axe')) for (const [w, points, r] of trees.reach(pos)) { const m = miss(points, r); if (m < near) { near = m; found.wood = w; } }
    if (found.wood && near < least && found.part && houses.done(found.part)) delete found.part;      // a tree beside a house, with both tools in the hands
    // In a pile of pallets and crates it is the one that is really looked at, not the one whose middle is closest.
    const sure = !!eyes?.solid && (found.item ?? found.cargo?.it) === eyes.it;
    if (sure) ; else if (found.item && isSnap(found.item.kind)) { const on = items.facing(camera, pos); if (on && Math.hypot(on.x - pos.x, on.z - pos.z) < 2.2 && !hidden([on])) found.item = on.it; }
    else if (found.cargo && isSnap(found.cargo.it.kind)) { const { cart, it } = found.cargo, on = kitOf(cart).facing(cart, camera); found.cargo = { cart, it: on && grabs(on.kind) ? on : it }; }
    // Of beams that lie close together it is the one that is really looked at.
    if (sure) ; else if (found.item?.kind === 'beam') { const on = items.facing(camera, pos, true); if (on?.it.kind === 'beam' && Math.hypot(on.x - pos.x, on.z - pos.z) < 2.2 && !hidden([on])) found.item = on.it; }
    else if (found.cargo?.it.kind === 'beam') { const { cart } = found.cargo, on = kitOf(cart).facing(cart, camera, true); if (on?.kind === 'beam') found.cargo = { cart, it: on }; }
    // A pallet stays where it is while something lies on it. A look at the planks on it means those.
    if (found.item && isLoaded(found.item, items.near)) { const on = items.facing(camera, pos, true); if (on && isRowed(on.it.kind) && Math.hypot(on.x - pos.x, on.z - pos.z) < 2.2 && !hidden([on])) found.item = on.it; else found.loaded = true; }
    else if (found.cargo && isLoaded(found.cargo.it, found.cargo.cart.load)) { const { cart } = found.cargo, on = kitOf(cart).facing(cart, camera, true); if (on && isRowed(on.kind)) found.cargo = { cart, it: on }; else found.loaded = true; }
    if (found.wood && near < least) delete found.plot; else if (found.bush) delete found.wood;
    return found;
  }
  /** How many bullets are in a gun, in words. */
  const rounds = (kind, n) => n ? `${n} of ${gunOf(kind).holds} bullets` : 'empty';
  /** The name of a thing, with how much is left of a tool that is worn. */
  const the = it => nameOf(it.kind) + (isGun(it.kind) ? `, ${rounds(it.kind, it.wear)}` : it.kind === 'canister' || isTank(it.kind) ? it.wear ? ` with ${it.wear} L of fuel` : '' : it.kind === 'can' ? it.wear ? ` with ${Math.min(CAN, it.wear) * DRINK} L of water` : '' : it.wear ? ` (${Math.max(1, Math.round(leftOf(it.kind, it.wear) * 100))}%)` : '');
  const thick = kind => isPart(kind) ? 0.24 : kind === 'log' ? 0.16 : kind === 'plank' ? 0.12 : 0.08;
  /** In third person the player turns to what they do something with. */
  const turnTo = at => { if (!settings.firstPerson) player.facing = Math.atan2(at.x - player.pos.x, at.z - player.pos.z); };
  const stone = new THREE.MeshLambertMaterial({ color: '#c3bfb4', flatShading: true }), grit = new THREE.MeshLambertMaterial({ color: '#dcc48a', flatShading: true });
  let stabAt = null;      // the animal that the sword lands on
  const fleece = new THREE.MeshLambertMaterial({ color: '#f1ead9', flatShading: true }), bristle = new THREE.MeshLambertMaterial({ color: '#a5703f', flatShading: true }), MEALS = { cooked: 4, friedegg: 2, carrot: 1, baked: 2, berries: 0.5 }, DISH = { berries: 'berries', baked: 'potato', cooked: 'meat', friedegg: 'egg', carrot: 'carrot' };      // MEALS: how much food a cooked thing gives, of 10
  /** One hit with the sword. After the last one there is meat instead of the animal. */
  function stab(s) { if (Math.hypot(s.x - player.pos.x, s.z - player.pos.z) > 3.2) return; hurt(s, items.power('sword'), 'sword'); wear('sword'); }
  /** An animal is hit, by a sword or an arrow. */
  function hurt(s, power, by) {
    if (owls.list.includes(s)) {
      trees.spray({ x: s.x, y: s.y + 0.3, z: s.z }, player.pos, fleece); owls.kill(s); const under = [0, 0.8, -0.8].map(a => ({ x: s.x + Math.sin(s.turn + a) * 0.5, z: s.z + Math.cos(s.turn + a) * 0.5, turn: s.turn + a }));
      items.tumble('meat', 1, under, s.y); items.tumble('feather', 1, [...under.slice(1), under[0]], s.y); return say('You shot an owl. It left meat and a feather');
    }
    if (bears.list.includes(s)) {
      const at = { x: s.x, z: s.z }, { turn } = s, high = s.y + 0.5; trees.spray({ ...at, y: s.y + 1 }, player.pos, bristle); if (!bears.strike(s, by === 'gun' ? BEAR.shot : by === 'sword' ? power * BEAR.sword : power)) return;
      const spots = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: at.x + Math.sin(i * 0.785) * 0.65, z: at.z + Math.cos(i * 0.785) * 0.65, turn: turn + i })); for (let i = 0; i < BEAR.meat; i++) items.tumble('meat', 1, [spots[i], ...spots], high); return say(`You got the bear. It left ${BEAR.meat} pieces of meat`);
    }
    if (wolves.list.includes(s)) {
      const at = { x: s.x, z: s.z }, { turn } = s, high = s.y + 0.4; trees.spray({ ...at, y: s.y + 0.7 }, player.pos, bristle); if (!wolves.strike(s, power, { ...spied(), x: player.pos.x, z: player.pos.z })) return;
      items.tumble('bone', WOLF.bones, [0, 1.6, -1.6, 3.1].map(a => ({ x: at.x + Math.sin(turn + a) * 0.35, z: at.z + Math.cos(turn + a) * 0.35, turn: turn + 1 })), high); return say('You got a wolf. It left a bone');
    }
    if (foxes.list.includes(s)) {
      const at = { x: s.x, z: s.z }, high = s.y + 0.3; trees.spray({ ...at, y: s.y + 0.5 }, player.pos, bristle); if (!foxes.strike(s, power, player.pos)) return say('It is wounded and runs');
      items.tumble('bone', 1, [0, 1.6, -1.6, 3.1].map(a => ({ x: at.x + Math.sin(s.turn + a) * 0.3, z: at.z + Math.cos(s.turn + a) * 0.3, turn: s.turn + 1 })), high); return say('You got a fox. It left a bone');
    }
    if (deer.list.includes(s)) {
      trees.spray({ x: s.x, y: s.y + 1, z: s.z }, player.pos, bristle); if (!deer.strike(s, power, player.pos)) return say('It is wounded and runs');
      const spots = [[0, 0], [0.45, 0.1], [-0.45, -0.1], [0.1, -0.5]].map(([a, b]) => ({ x: s.x + a, z: s.z + b, turn: s.turn + a })); for (let i = 0; i < VENISON; i++) items.tumble('meat', 1, [spots[i], ...spots], s.y + 0.3); return say(`You got a deer. It left ${VENISON} pieces of meat`);
    }
    const { pos } = player, hen = chickens.list.includes(s), pig = pigs.list.includes(s), kit = hen ? chickens : pig ? pigs : sheep, meat = meatOf(kit, s); trees.spray({ x: s.x, y: s.group.position.y + (hen ? 0.35 : pig ? 0.45 : 0.75), z: s.z }, pos, fleece);
    if (kit.strike(s, power)) { carve(s, meat); if (hen) pluck(s); say(meat ? 'Cook the meat in a furnace, then you can eat it' : `A ${kit.cub} gives no meat`); }
  }
  /** The wool comes off a sheep, on the side of whoever cuts it. */
  function clip(s, from) { items.tumble('wool', sheep.shear(s), [-1, 1, 0].map(d => ({ x: s.x + (from.x - s.x) * 0.35 + (from.z - s.z) * 0.22 * d, z: s.z + (from.z - s.z) * 0.35 - (from.x - s.x) * 0.22 * d, turn: 0 })), 0.6); }
  // ---------- the bow ----------
  const quarry = () => [[sheep, 0.32], [chickens, 0.2], [pigs, 0.3], [owls, 0.19], [deer, 0.33], [foxes, 0.17], [bears, 0.46], [wolves, 0.25]].flatMap(([kit, r]) => kit.list.filter(s => Math.hypot(s.x - player.pos.x, s.z - player.pos.z) < 90).map(s => ({ s, points: kit.points(s), r: r * (kit.young(s) ? 0.75 : 1) })));
  const arrows = new Arrows(scene, items, quarry, ({ s }, power) => { if ([sheep, chickens, pigs, owls, deer, foxes, bears, wolves].some(k => k.list.includes(s))) hurt(s, power); }), isArrow = kind => kind === 'arrow'; arrows.missed = (x, z) => { owls.whizz(x, z); deer.whizz(x, z); foxes.whizz(x, z); wolves.whizz(x, z); };
  const hasArrow = () => !!items.has(isArrow) || !!items.lent;      // lent: one from the backpack
  let pulled = null;      // for how many seconds the string has been held, or null
  const target = () => { const { pos } = player, eye = camera.position; return arrows.aim(camera, settings.firstPerson ? 0.6 : Math.max(0.6, Math.hypot(pos.x - eye.x, pos.z - eye.z) + 0.3)); };
  function nockArrow() { if (armed()) return trigger(); if (player.loosed > 0.5) return; if (!hasArrow()) return say(bag.sheaf ? 'Empty your other hand for an arrow from the backpack' : bag.on ? 'You need an arrow in your other hand or in the backpack' : 'You need an arrow in your other hand'); pulled = 0; heldFor = 0; }
  function slack() { pulled = null; player.tension = 0; $('aim').removeAttribute('data-pull'); }
  /** While the string is held. It is let go with the mouse button, or the button on a phone. stop: puts the arrow back. */
  function drawing(dt, stop) {
    const { pos } = player, held = input.mouse || input.using, stage = STAGES.findLastIndex(s => pulled >= s.from);
    if (stop || !held && input.broken || !input.active || out || chat.open || !items.holds('bow') || !hasArrow()) { slack(); return; }
    if (!held) { slack(); shoot(STAGES[stage]); return; }
    pulled += dt; const look = camera.getWorldDirection(camera.position.clone()); player.tension = 0.12 + 0.88 * Math.min(1, pulled / STAGES.at(-1).from); player.lift = Math.asin(look.y) + (settings.firstPerson ? 0 : 0.1); if (!settings.firstPerson) turnTo({ x: pos.x + look.x, z: pos.z + look.z });
    items.mark(null); $('aim').classList.remove('on'); $('aim').dataset.pull = stage + 1; tell('<b>Let go</b> Shoot <b>Right click</b> Put the arrow back', 'Shoot', 'Stop');
  }
  /** Shoots at what the crosshair is on. Horses are never hit. */
  function shoot(stage) {
    const { pos } = player, eye = camera.position, look = camera.getWorldDirection(eye.clone()), first = settings.firstPerson, to = target(); turnTo(to);
    const flat = Math.hypot(to.x - pos.x, to.z - pos.z) || 1, fx = (to.x - pos.x) / flat, fz = (to.z - pos.z) / flat, from = first ? eye.clone().addScaledVector(look, 0.35).setY(eye.y + look.y * 0.35 - 0.08) : eye.clone().set(pos.x + fx * 0.35, pos.y + 1.35, pos.z + fz * 0.35);
    if (items.lent) bag.shed(); else items.use(isArrow); player.shoot(); arrows.shoot(from, to, stage); heldFor = 0; wear('bow');
  }
  // ---------- the pistol and the rifle ----------
  const guns = new Guns(scene);
  /** The hand with the gun that a click uses: a loaded one first, then one that can be loaded. */
  const armed = () => { const all = ['R', 'L'].filter(h => isGun(items.held[h])); return all.find(h => items.wear[h] > 0) ?? all.find(h => magFor(h)) ?? all[0] ?? null; };
  /** Whether its magazine is in the other hand. */
  const magFor = h => { const { mag } = gunOf(items.held[h]); return items.has(k => baseOf(k) === mag); };
  /** What E does with something that lies there: a magazine goes into the gun or fills the one that is held. */
  const lifting = kind => { const h = items.needs(kind); return h ? isGun(items.held[h]) ? `Load the ${nameOf(items.held[h])} with` : 'Fill yours from' : 'Pick up'; };
  /** While the button is held the rifle goes on shooting. Gives whether it does. */
  let bursting = false;
  function burst() {
    const hand = armed(); if (!(input.mouse || input.using) || !input.active || out || chat.open || !hand || !isBoth(items.held[hand]) || !(items.wear[hand] > 0)) return bursting = false;
    items.mark(null); $('aim').classList.remove('on'); trigger(); tell('<b>Hold click</b> Shoot', 'Shoot'); return true;
  }
  /** One click: a shot, or a magazine goes in when it is empty. */
  function trigger() {
    if (!guns.ready) return; const hand = armed(), kind = items.held[hand], { mag, far, power } = gunOf(kind), { pos } = player;
    if (!(items.wear[hand] > 0)) {
      if (!magFor(hand)) return say(bag.spares(mag) ? `The ${nameOf(kind)} is empty. ${coarse ? 'Tap Reload' : 'Press R to reload'}` : isBoth(kind) ? `The ${nameOf(kind)} is empty. Look at a ${nameOf(mag)} and press ${coarse ? 'Load' : 'E'}` : `The ${nameOf(kind)} is empty. Take a ${nameOf(mag)} in your other hand`);
      items.wear[hand] = magOf(items.use(k => baseOf(k) === mag)).n; player.hold(items.inHands); guns.load(); player.land = 0.4; heldFor = 0; return;
    }
    items.wear[hand]--; heldFor = 0; bursting = isBoth(kind); const eye = camera.position, look = camera.getWorldDirection(eye.clone()), aim = arrows.ray(eye, look, settings.firstPerson ? 0.6 : Math.max(0.6, Math.hypot(pos.x - eye.x, pos.z - eye.z) + 0.3), far + 5).p; turnTo(aim);
    // From the chest to that point there may still be something in between.
    const chest = eye.clone().set(pos.x, pos.y + 1.35, pos.z), way = aim.clone().sub(chest), long = way.length(), hit = settings.firstPerson ? arrows.ray(eye, look, 0.4, far) : arrows.ray(chest, way.normalize(), 0.4, Math.min(far, long + 0.4));
    player.fire(Math.asin(Math.max(-1, Math.min(1, settings.firstPerson ? look.y : way.y)))); player.animate(0); player.object.updateMatrixWorld(true); const muzzle = player.hands[hand].mesh.localToWorld(eye.clone().set(0, kind === 'rifle' ? 0.69 : 0.22, -0.05));
    guns.shoot(muzzle, hit.p, kind);
    owls.startle(pos.x, pos.z); deer.startle(pos.x, pos.z); foxes.startle(pos.x, pos.z); wolves.shot(pos); if (hit.beast && [sheep, chickens, pigs, owls, deer, foxes, bears, wolves].some(k => k.list.includes(hit.beast.s))) hurt(hit.beast.s, power, 'gun'); else if (hit.met && !hit.beast) trees.spray({ x: hit.p.x, y: Math.max(0.05, hit.p.y), z: hit.p.z }, pos, grit);
  }
  /** 1 and 2: the tools on the sides of the backpack on the back. */
  function sideTool(p) { stopPlacing(); bursting = false; const no = bag.swap(p); if (no) return say(no); stabAt = tillAt = chopAt = wreckAt = digAt = mineAt = null; chopping = false; wrecking = digging = mining = null; player.hold(items.inHands); player.land = 0.5; heldFor = noteFor = 0; tell(null); }
  /** The gun that R fills: one that isn't full, or any. */
  const thirstyGun = () => { const all = ['R', 'L'].filter(h => isGun(items.held[h])); return all.find(h => items.wear[h] < gunOf(items.held[h]).holds) ?? all[0] ?? null; };
  /** R: a magazine from the other hand or the backpack goes into the gun. Bullets that are left over stay in it. Gives whether a gun is held. */
  function reloadGun() {
    const h = thirstyGun(); if (!h) return false; stopPlacing(); const kind = items.held[h], { mag, holds } = gunOf(kind); if (items.wear[h] >= holds) { say(`The ${nameOf(kind)} is full`); return true; }
    let any = false; if (magFor(h)) { const left = items.drain(items.use(k => baseOf(k) === mag)); any = true; if (left) items.give(left); }
    if (bag.on && items.wear[h] < holds && bag.load(mag)) any = true; if (!any) { say(bag.on ? `No ${nameOf(mag)} in the backpack` : `You need a ${nameOf(mag)}`); return true; }
    player.hold(items.inHands); guns.load(); player.land = 0.4; heldFor = noteFor = 0; tell(null); return true;
  }
  /** The keys for the backpack on the back, at the right. On a phone they are buttons. */
  let beltShown = '';
  function showBelt() {
    const rows = []; if (input.active && !out && !truck?.driver && !carts.pulled && !horses.ridden && !desk && !lap.open && !cell.open && !builder.mode) {
      if (bag.on) for (const p of [0, 1]) { const hand = bag.outOf(p), s = bag.packs[bag.id]?.find(s => s.p === p); if (s) rows.push([p + 1, nameOf(s.kind), '']); else if (hand) rows.push([p + 1, nameOf(items.held[hand]), 'on']); }
      const h = thirstyGun(); if (h && items.wear[h] < gunOf(items.held[h]).holds) { const { mag } = gunOf(items.held[h]), n = bag.spares(mag) + (magFor(h) ? 1 : 0); if (n) rows.push(['R', `Reload (${n})`, '']); }
    }
    const text = rows.join('|'); if (text === beltShown) return; beltShown = text; $('belt').hidden = !rows.length;
    $('belt').replaceChildren(...rows.map(([key, name, on]) => { const b = document.createElement('button'), k = document.createElement('b'); b.type = 'button'; b.tabIndex = -1; b.dataset.key = key; b.className = on; k.textContent = key; b.append(k, capital(name)); return b; }));
  }
  let tillAt = null;      // where the hoe lands. On a field every click or press works one square, holding it does no more
  let chopAt = null, chopping = false, digAt = null, digging = null, mineAt = null, mining = null;      // digAt: where the shovel lands. digging: what is dug further while the button is held. mineAt and mining: the same for the pickaxe and a mine
  // ---------- taking finished things apart with the hammer ----------
  const BLOWS = 3, cracks = new WeakMap(); let wreckAt = null, wrecking = null;      // cracks: how many blows a thing has had. wreckAt: what the swing is for. wrecking: what is hit again while the button is held
  /** Why a foundation has to stay, or null: a machine stands on it. */
  const propped = p => { if (desks.on(p)) return 'The office desk stands on it'; if (diners.on(p)) return 'Something of the restaurant stands on it'; const h = p.type === 'base' && halls.over(p), f = p.type === 'base' && furnaces.list.some(f => Math.abs(f.x - p.x) < 1 && Math.abs(f.z - p.z) < 1); return h ? `The ${h.plan.machines[0].name} stands on it` : f ? 'The furnace stands on it' : p.type === 'base' && markets.on(p) ? 'The market stands on it' : p.type === 'base' && silos.on(p) ? 'The silo stands on it' : p.type === 'base' && power.on(p) ? `The ${power.nameOf(power.on(p))} stands on it` : p.type === 'base' && belts.on(p) ? 'The conveyor belt stands on it' : null; };
  /** Why a finished thing can't be taken apart now, or null. withRacks: tool racks on it are no problem. */
  function holding({ kit, it }, withRacks) {
    if (it.riders?.length) return `Drive the ${it.riders[0].model.name} off it first`; if (it.onto && !withRacks) return `Take it off the ${it.onto.model.name} first`;
    if (it.trailer || kit === trailers && it.front) { const t = kit === trailers && it.front ? it : it.trailer; return t.model.fixed ? `Take the ${t.model.name} off the tractor first` : `Unhitch the ${t.model.name} first`; }
    if (!withRacks && (wheeled(kit) || kit === houses) && racks.on(it)) return `Take the ${racks.nameOf(racks.on(it))} off first`;
    if (kit === houses) return propped(it) ?? houses.stuck(it, items.near);
    if (kit === mines && belts.from(it)) return 'Take the conveyor away first';
    if (it.tool) return `Take the ${wornName(it.tool)} off first`; if (it.bears) return `Take the ${HEADERS[it.bears.kind].name} off the ${it.model.fork ? 'fork' : 'trailer'} first`; if (it.stack?.some(Boolean)) return 'Take the headers off the rack first, with a forklift'; if (it.grain?.n || it.grist?.n) return `Empty the ${it.model.name} first`; if (kit === silos && it.n) return 'Empty the silo first'; if (it.liquid?.n) return `Empty the ${it.model.name} first, with a hose`;
    if (it.seeds?.n) return `Take the ${many(it.seeds.kind)} out of the seeder first`;
    if (kit === belts && it.one && !it.from) return 'This conveyor belongs to the silo. Take the silo apart instead';
    if (kit === bunkers && it.n) return `Empty the ${it.pile ? 'heap' : 'bunker'} first`;
    if (kit === racks && isRear(it)) return 'This rack belongs to the trailer home. Take the trailer home apart instead'; if (racksOn(it).some(r => isRear(r) && r.load.length)) return 'Take the tools off the rack first';
    if (it.canned) return 'Take the canister off the fuel tank first';
    if (it.berth?.hired) return `${it.berth.hired.name} lives in the ${it.model.name}. Send them away first`;
    if (kit === beds && it.hired) return `This is the bed of ${it.hired.name}. Send them away first`;
    if (it.job) return 'Saw the log that is on it first';
    if (it.jobs?.length) return 'Wait until the parts are ready';
    if (kit === halls && halls.busy(it) && !halls.dark(it)) return 'Wait until the parts are ready';
    if (kit === halls && halls.loaded(it)) return it.plan.unit ? `Take everything off the ground beside the ${it.plan.machines[0].name} first` : 'Take everything out of the factory first';
    return it.load?.length ? kit === racks ? `Take the ${it.spare ? 'parts' : it.fuel ? 'canisters' : it.hose ? 'hoses' : 'tools'} off the rack first` : `Take everything off the ${wheeled(kit) ? kit.nameOf(it) : kit === markets ? 'tables' : kit === factories ? 'workbench' : kit === furnaces ? 'furnace' : 'table'} first` : null;
  }
  const unmark = () => { for (const kit of [carts, trucks, trailers, tables, furnaces, markets, factories, racks]) kit.mark(null); };
  /** The point of a thing that the crosshair is closest to. */
  function pointOn({ kit, it }) {
    const all = kit.points(it, player.pos); let best = all[0], least = Infinity;
    for (const p of all) { const m = miss([p], 0); if (m < least) { least = m; best = p; } } return best;
  }
  /** A blow of the hammer lands. After the last one everything the thing was made of lies on the ground. */
  function wreck(goal) {
    const { kit, it } = goal; if (!kit.list.includes(it)) return;
    const no = holding(goal); if (no) { wrecking = null; return say(no); }
    trees.spray(pointOn(goal), player.pos); const n = (cracks.get(it) ?? 0) + items.power('hammer'); cracks.set(it, n); if (n < BLOWS) return;
    const { pos } = player, at = kit === houses || kit === racks || kit === halls ? { ...pos } : it; wrecking = null; unmark();
    items.scatter(at.x, at.z, kit.remove(it), Math.max(0, pos.y));
  }
  /** Every blow that lands wears the tool. */
  function wear(kind) {
    const name = nameOf(items.toolFor(kind) ?? kind), left = items.blow(kind); if (left === 0) { say(`The ${name} broke`); chopping = false; wrecking = digging = mining = null; } else if (left === 10) say(`The ${name} ${name === 'shears' ? 'are' : 'is'} almost worn out`);
    player.hold(items.inHands);
  }
  /** Shows how much is left of the tools in the hands. */
  let toolsShown = '';
  function showTools() {
    const list = !input.active || out || carts.pulled || truck?.driver || horses.ridden || desk || coarse && builder.mode ? [] : ['L', 'R'].filter(h => isTool(items.held[h]) || ITEMS[items.held[h]]?.water && !(isTank(items.held[h]) && !items.wear[h]) || isArrow(items.held[h])).map(h => isTank(items.held[h]) ? { kind: items.held[h], text: `${capital(nameOf(items.held[h]))}, ${items.wear[h]} L`, left: Math.min(100, items.wear[h] / ITEMS[items.held[h]].water * 100) } : isGun(items.held[h]) ? { kind: items.held[h], text: `${nameOf(items.held[h])}, ${rounds(items.held[h], items.wear[h])}`, left: Math.round(leftOf(items.held[h], items.wear[h]) * 100) } : isArrow(items.held[h]) ? { kind: 'arrow', n: items.wear[h] + 1, left: Math.round((items.wear[h] + 1) / BUNDLE * 100) } : ({ kind: items.held[h], left: Math.max(ITEMS[items.held[h]].water ? 0 : 1, Math.round(leftOf(items.held[h], items.wear[h]) * 100)) })); if (list.length && items.lent) list.push({ kind: 'arrow', n: bag.sheaf.n, left: Math.round(bag.sheaf.n / PACK.sheaf * 100) });      // the ones in the backpack
    const text = list.map(t => t.kind + t.left).join();
    if (text === toolsShown) return; toolsShown = text; $('tools').hidden = !list.length;
    $('tools').replaceChildren(...list.map(t => {
      const row = document.createElement('div'), bar = document.createElement('i'); row.className = t.left <= 15 && !t.n ? 'need low' : 'need'; row.setAttribute('role', 'meter'); row.setAttribute('aria-label', `${nameOf(t.kind)}, how much is left`); row.setAttribute('aria-valuemin', 0); row.setAttribute('aria-valuemax', 100); row.setAttribute('aria-valuenow', t.left);
      bar.style.setProperty('--v', t.left / 100); row.append(t.text ? capital(t.text) : t.n ? capital(some(t.n, t.kind)) : nameOf(t.kind).replace(/^./, c => c.toUpperCase()), bar); return row;
    }));
  }
  /** When an empty mine can be used again. */
  const restText = m => `It is full again at ${timeText(mines.next(m))}${mines.tomorrow(m) ? ' tomorrow' : ''}`;
  /** A blow of the pickaxe lands on the rock of a mine, or the shovel goes into the heap of a sand pit. */
  function mine(m) {
    const { pos } = player, at = mines.rockAt(m), a = Math.atan2(pos.x - at.x, pos.z - at.z); if (!mines.list.includes(m) || !mines.nearRock(m, pos)) return;
    trees.spray({ x: at.x + Math.sin(a) * 0.45, y: 0.5, z: at.z + Math.cos(a) * 0.45 }, pos, m.kind === 'sand' ? grit : stone);
    if (m.belt && belts.full(m.belt)) { mining = null; return; }
    const got = mines.strike(m, items.power(mineTool(m.kind))); if (got && m.belt) { belts.drop(m.belt); if (!m.stock) mining = null; } else if (got) { items.toss({ kind: got, ...mines.landing(m, items.loose) }, { x: at.x, y: 0.7, z: at.z }); if (!m.stock) mining = null; }
    wear(mineTool(m.kind));
  }
  /** Pieces that ended up inside a mine, in older games, come out to its way in. */
  function unbury() {
    let n = 0; for (const it of items.loose) if (it.y < 0.6 && Object.values(MINES).some(k => k.gives === it.kind)) { const m = mines.hides(it); if (m) { Object.assign(it, mines.landing(m, items.loose)); it.y = Math.max(0, groundAt(it.x, it.z)); n++; } }
    if (n) { items.settle(); items.stale = true; } return n;
  }
  /** Whether the crate that is held can be filled from a heap or a bunker. */
  const boxes = b => !!b.n && !!items.next && !!packed(items.next, b.kind);
  /** What Q does with a trailer. The seeder hangs on the tractor, so that is no hitching. */
  const hitchWord = (t, off = false) => t.model.fixed ? off ? 'Take off' : 'Put on' : off ? 'Unhitch' : 'Hitch';
  /** What is in the box of a seeder. */
  const sprayText = t => t.liquid.n ? `Sprayer: ${t.liquidText}` : 'The sprayer is empty. Fill it with a hose: water from a well, or bitumen';
  const seedText = t => t.seeds.n ? `Seeder: ${t.seeds.n} of ${DRILL.most} ${many(t.seeds.kind)}` : 'The seeder is empty. It takes seeds, carrots and potatoes';
  /** Puts what is held into it: one seed, or as many as go in from a crate. */
  function stock(t) {
    const kind = items.has(isSeed), no = seeders.refusal(t, kind, many); turnTo(t); if (no) return say(no);
    do { items.use(k => k === kind); seeders.add(t, kind); } while (items.box?.n && items.box.kind === kind && !seeders.refusal(t, kind, many)); player.hold(items.inHands); player.land = 0.5; heldFor = 0;
  }
  /** Whether what is in it can come out into the hands, or into the crate that is held. */
  const unstocks = t => t.seeds.n > 0 && (items.next && packed(items.next, t.seeds.kind) ? 'crate' : items.room(t.seeds.kind) ? 'hand' : null);
  function unstock(t) {
    const into = unstocks(t); turnTo(t); if (!into) return say('Your hands are full');
    if (into === 'hand') items.give(seeders.take(t)); else while (t.seeds.n && packed(items.next, t.seeds.kind)) items.refill(packed(items.next, seeders.take(t))); player.hold(items.inHands); player.land = 0.5; heldFor = 0;
  }
  /** The hoe lands: that square is a field now, or can be sown again. */
  function till(at) {
    const f = fieldAt(at); if (!f || f.problem) return;
    fields.till(f.x, f.z); trees.spray({ x: f.x, y: 0.1, z: f.z }, player.pos, loose); player.land = 0.3; wear('hoe');
  }
  const FROM_CRATE = 'Put the crate down and take one out to plant it';
  const isSeed = kind => !!cropOf(kind), inHand = suits => ['R', 'L'].map(h => items.held[h]).find(k => k && suits(k)) ?? null, CAN = ITEMS.can.water, drops = new THREE.MeshLambertMaterial({ color: '#6fb7d6', flatShading: true });
  /** Waters a square of wheat or a sapling. */
  function water(at, kit) { kit.pour(at); items.water--; player.pour(); turnTo(at); heldFor = 0; trees.spray({ x: at.x, y: 0.35, z: at.z }, player.pos, drops); }
  /** With the hoe in the hand: the field that the player looks at. */
  const underHoe = () => { if (!items.holds('hoe')) return null; const { x, z } = lookSpot(camera, player.pos, view.yaw, settings.firstPerson ? 0 : view.side, 0.95, 2.4); return fields.at(x, z); };
  /** The field that a click works. With the hoe in the hand the square right under the crosshair comes before the ripe wheat beside it. */
  const fieldFor = near => { const f = underHoe(); return f?.spent ? null : f && fields.ready(f) && inHand(isSeed) ? f : near ?? (inHand(isSeed) || items.holds('can') ? f : null); };
  /** Sows or cuts one square of a field. What was cut and a new seed fall on the ground. */
  function farm(f) {
    turnTo(f); player.land = 0.5; heldFor = 0;
    if (!fields.ripe(f)) { const seed = inHand(isSeed); fields.sow(f, cropOf(seed)); items.use(k => k === seed); player.hold(items.inHands); return; }
    reapField(f);
  }
  /** Cuts a ripe square. What was on it falls on the ground, and a seed too unless it is a root. */
  function reapField(f) {
    const { crop } = f; items.tumble(crop, fields.cut(f), [{ x: f.x - 0.12, z: f.z + 0.08, turn: 0 }], 0.5); if (!isRoot(crop)) items.tumble(CROPS[crop].seed, 1, [{ x: f.x + 0.24, z: f.z - 0.26, turn: 0 }], 0.5);
  }
  /** A dig with the shovel lands. */
  function dig(at) {
    if (at.field) { digging = null; if (fields.at(at.x, at.z) !== at.field) return; fields.remove(at.field); trees.spray({ x: at.x, y: 0.1, z: at.z }, player.pos, dirt); player.land = 0.35; return wear('shovel'); }
    const fresh = !planting.list.includes(at); if (fresh && holeAt(at).problem) return;
    const got = planting.dig(at, items.power('shovel')); if (got === null) return;
    trees.spray({ x: at.x, y: 0.1, z: at.z }, player.pos, dirt); player.land = 0.35;
    digging = got < DEPTH ? fresh ? planting.list.at(-1) : at : null;
    if (got in SEEDS) items.put({ kind: got, x: at.x + (player.pos.x - at.x) * 0.45, z: at.z + (player.pos.z - at.z) * 0.45, turn: 1 });
    wear('shovel');
  }
  /** Takes the berries off a bush. They fall on the ground on the side of whoever picks them. */
  function pickBerries(b, from = player.pos) {
    const dx = from.x - b.x, dz = from.z - b.z, l = Math.hypot(dx, dz), a = l > 0.1 ? Math.atan2(dx, dz) : view.yaw; bushes.pick(b, minutes); if (from === player.pos) bears.guard(b.x, b.z);
    items.tumble('berries', BERRIES, [0, 0.6, -0.6, 1.2, -1.2, 0].map(d => ({ x: b.x + Math.sin(a + d) * 0.85, z: b.z + Math.cos(a + d) * 0.85, turn: a + d })), 0.45);
  }
  /** Takes the mushrooms off a trunk. They fall beside it, on the side of whoever picks them. */
  function pickShrooms(p, from = player.pos) {
    const a = Math.atan2(from.x - p.x, from.z - p.z); mushrooms.pick(p, minutes);
    items.tumble('mushroom', SHROOMS, [0, 0.5, -0.5, 1, -1, 0].map(d => ({ x: p.x + Math.sin(a + d) * 0.75, z: p.z + Math.cos(a + d) * 0.75, turn: a + d })), 0.45);
  }
  /** A blow of the axe on a berry bush, or on one that is still growing. */
  const leaf = new THREE.MeshLambertMaterial({ color: '#4a7a42', flatShading: true });
  function chopBush(at) {
    const power = items.power('axe'); trees.spray(at, player.pos, leaf); wear('axe'); if (at.bush) bears.guard(at.x, at.z);
    if (at.plot) { if (planting.list.includes(at.plot)) planting.clear(at.plot); } else if (bushes.chop(at.bush, power)) { chopping = false; const a = at.bush.turn; items.put(...[0, 1].map(k => ({ kind: 'stick', x: at.bush.x + Math.sin(a + k * 3) * 0.25, z: at.bush.z + Math.cos(a + k * 3) * 0.25, turn: a + k * 1.3 }))); }
  }
  let heldFor = 9, note = '', noteFor = 0;
  const say = text => { note = text; noteFor = 2.5; };
  // ---------- placing by hand: a ghost shows where the thing will lie while the button is held, letting go puts it there ----------
  let ghost = null, spot = null, twist = 0, pressed = false;      // pressed: whether the touch button is what shows the ghost
  const cells = gridLines();      // shown while a pallet or a crate goes on the ground
  function stopPlacing() { scene.remove(cells.mesh); if (ghost) scene.remove(ghost.object); ghost = spot = null; }
  /** The floor or ground in the middle of the view, { x, y, z }, or null when there is none within sight. Floors that are too high up to reach, which are above the player's head, don't count. */
  function floorSeen() {
    camera.getWorldDirection(sight); const { x, y, z } = camera.position, feet = Math.max(0, player.pos.y); if (sight.y > -0.02) return null; let was = y;
    for (let d = 0.04; d < 16; d += 0.04) {
      const h = y + sight.y * d, px = x + sight.x * d, pz = z + sight.z * d, floor = groundAt(px, pz, was - 0.44); if (h <= floor && was >= floor - 0.05 && floor < feet + 1.75 && (px - player.pos.x) * sight.x + (pz - player.pos.z) * sight.z > 0) { const t = (floor - y) / sight.y; return { x: x + sight.x * t, y: floor, z: z + sight.z * t }; } was = h;
    }
    return null;
  }
  function placing(cancel, held) {
    if (cancel || held === null || !items.next) { stopPlacing(); return tell(null); }
    const kind = items.next;
    if (ghost?.kind !== kind) { stopPlacing(); ghost = ghostItem(kind); scene.add(ghost.object); }
    const spotAt = from => lookSpot(camera, from, view.yaw, settings.firstPerson ? 0 : view.side, isBoth(kind) ? 1 : 0.6, 2.8), feet = Math.max(0, player.pos.y), raised = spotAt({ x: player.pos.x, y: feet + BASE, z: player.pos.z });
    // What is looked at can be on another floor than the player's, higher or lower: then the thing goes there. foot: how high that floor is.
    const seen = floorSeen(), level = p => Math.abs(groundAt(p.x, p.z, seen.y) - seen.y) < 0.08, other = seen && Math.abs(seen.y - feet) > 0.08, close = other ? spotAt({ x: player.pos.x, y: seen.y, z: player.pos.z }) : null, off = other ? Math.hypot(seen.x - player.pos.x, seen.z - player.pos.z) : 0, there = !other ? null : level(close) ? close : off < 2.9 ? seen : null, foot = there ? seen.y : feet;
    const at = there ?? (Math.abs(groundAt(raised.x, raised.z, feet + BASE) - feet - BASE) < 0.08 ? raised : spotAt(player.pos));      // from the grass, what is looked at on foundations is closer than the ground behind them
    around = null; const turn = (isLong(kind) ? -Math.PI / 2 - view.yaw : view.yaw) + twist, place = planting.spot(kind, at) ?? racks.spot(kind, camera, player.pos, r => !hidden(racks.points(r))) ?? carts.spot(kind, camera, player.pos, turn) ?? trucks.spot(kind, camera, player.pos, turn) ?? trailers.spot(kind, camera, player.pos, turn) ?? bunkers.spot(kind, camera, player.pos, turn) ?? halls.spot(kind, at, many, camera, player.pos, p => !hidden(p)) ?? factories.spot(kind, camera, player.pos, turn) ?? furnaces.spot(kind, camera, player.pos, turn) ?? tables.spot(kind, camera, player.pos, turn) ?? sawmills.spot(kind, camera, player.pos, turn) ?? markets.spot(kind, camera, player.pos, turn), top = place && houses.parted({ x: player.pos.x, y: player.pos.y + 1.5, z: player.pos.z }, { x: place.at.x, y: place.at.y ?? 0, z: place.at.z }) ? null : place;      // on a handcart, a table, a sawmill or a counter, or else on the ground. Not through a floor
    spot = top ? { it: top.at, problem: top.problem, top } : isSnap(kind) ? items.snap(at.x, at.z, view.yaw + twist, foot, camera, player.pos) : kind === 'beam' ? (({ x, z, turn: way }) => items.spot(x, z, way, foot))(beamCell(at.x, at.z, turn)) : items.spot(at.x, at.z, turn + (isPart(kind) && footOf(kind)[1] > 0.6 ? Math.PI / 2 : 0), foot); if (!top && isRowed(kind)) spot = items.load(camera, player.pos) ?? spot; if (!top && spot.problem && carts.list.some(c => Math.hypot(c.x - at.x, c.z - at.z) < (c.big ? 1.9 : 1.3) && carts.done(c))) spot.problem = 'Come closer to the cart'; if (!top && !spot.problem) spot.problem = isSnap(kind) ? halls.aside([{ ...spot.it, kind }], baseOf(kind) === 'crate' ? kind : null, true).problem : halls.meets({ ...spot.it, kind }) ? 'Something is in the way there' : null; ghost.show(spot.it, spot.problem ? BLOCKED : GHOST); if (spot.cell) { scene.add(cells.mesh); cells.show(spot.cell, spot.problem, Math.max(0, groundAt(spot.cell.x, spot.cell.z, foot))); } else scene.remove(cells.mesh); items.mark(null);
    if (held && settings.firstPerson && isBoth(kind)) player.hold({ R: null, L: null });      // a log in the arms would hide the ghost
    if (held) return tell((spot.problem ? `<span>${spot.problem}</span> ` : `<b>Let go</b> ${top?.on === planting ? 'Plant' : 'Place'} the ${nameOf(kind)} `) + '<b>Wheel</b> Turn <b>Click</b> Cancel', 'Cancel', 'Place', spot.problem ?? (top?.on === planting ? 'Let go to plant it' : 'Let go to place it'));
    if (spot.problem) say(spot.problem); else { turnTo(spot.it); if (spot.top) spot.top.on.put(spot.top.holder, items.pass(spot.top.it)); else { if (isSnap(kind)) { const { box } = halls.aside([{ ...spot.it, kind }], baseOf(kind) === 'crate' ? kind : null); if (box && box !== kind) items.refill(box); } items.letGo(spot.it, 0.12); } player.land = 0.5; heldFor = 0; player.hold(items.inHands); }
    stopPlacing();
  }
  /** The arrow to the closest handcart the player has built, once it is some way off. While they pull one it points to the closest market. */
  let wayShown = '';
  /** The map stops the game while it is open, like the pause menu, but M gets the player straight back. */
  const map = new GameMap({ small: $('mini'), big: $('map'), onClose: () => closeMap(), builds: mapPlans, coarse, why: (cells, plan) => (plan.floor ? null : builder.uneven(cells, { y: 0 })) ?? mines.keep(cells) ?? builder.keep(cells),
    lists: { warehouses, garages, barns, wolves, tower, power, silos, bunkers, belts, markets, halls, factories, houses, mines, furnaces, sawmills, wells, troughs, fires, shelters, tables, trucks, trailers, carts, horses, foals, sheep, chickens, pigs, fields, mineNames: MINES },
    me: () => { const own = truck?.driver ? truck : null, p = own?.pos ?? player.pos; return { x: p.x, z: p.z, facing: own ? own.heading : horses.ridden ? horses.ridden.turn : player.facing, yaw: view.yaw, riding: !!(own || horses.ridden), own: own ? trucks.nearest(p, true)?.cart : horses.ridden }; } });
  function openMap() {
    if (!input.active || paused || out || map.open) return;
    closePhone(); closeLap(); standUp(); if (builder.mode) builder.close(); if (coarse) input.release(); else input.cursor(true); map.show();
  }
  // ---------- the laptop ----------
  const lap = new Laptop({ onClose: () => closeLap(), onBack: () => { if (crewMap.open) { endCrew(); lapWorkers(1); } else if (skiesOpen) endSkies(); else if (builder.mode === 'menu') builder.back(); }, programs: [
    { name: 'Workers', icon: 'M8 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM1 21v-3a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v3zM16.500 5a3.200 3.200 0 1 0 0 6.400a3.200 3.200 0 1 0 0-6.400zM17 21v-3a7 7 0 0 0-1.500-4.400H18a5 5 0 0 1 5 5V21z', go: () => lapWorkers(), about: () => { const n = workers.list.length, due = workers.list.reduce((sum, w) => sum + (w.coming ? 0 : workers.due(w)), 0); return !n ? 'No workers yet' : due ? `You owe ${euro(due)}` : `${n} worker${n > 1 ? 's' : ''}`; } },
    { name: 'Build monument', icon: 'M12 1l4 6h-1v3h1v9h3v3H5v-3h3v-9h1V7H8zM11 12v4h2v-4z', go: () => lapTower(), about: () => { const t = tower.last; return !t ? 'Not started yet' : t.stage > 2 ? tower.list.length > 1 ? `${tower.list.length} finished` : 'Finished' : `Stage ${t.stage + 1} of 3, ${Math.floor(tower.part(t) * 100)}%`; } },
    { name: 'Bank', icon: 'M12 2l10 5v2H2V7zM4 10h3v8H4zM10.500 10h3v8h-3zM17 10h3v8h-3zM2 19h20v3H2z', go: () => lapBank(), about: () => loans.loan ? loans.loan.late ? `${euro(loans.loan.late)} late` : `You owe ${euro(loans.loan.left)}` : 'No loan' },
    { name: 'Weather', icon: 'M7 18a5 5 0 0 1-.4-10A6.500 6.500 0 0 1 19 8.500 4.800 4.800 0 0 1 18.500 18zM7 20h2v3H7zM11.500 20h2v3h-2zM16 20h2v3h-2z', go: () => lapSkies(), about: () => capital(forecast().now) }
  ] });
  // ---------- the weather on the laptop ----------
  let skiesOpen = false, skiesText = '';
  function lapSkies() { if (desk || !lap.open || crewMap.open || skiesOpen) return; skiesOpen = true; skiesText = ''; drawSkies(); lap.run($('skies')); }
  function endSkies() { if (!skiesOpen) return; skiesOpen = false; lap.run(null); }
  function drawSkies() {
    const { now, days } = forecast(), all = [['Now', capital(now), skyNow()], ...days.map(([day, text], i) => [day, text, weather.first(Math.floor(minutes / 1440) + i)])], key = JSON.stringify(all); if (key === skiesText) return; skiesText = key;
    $('skies').replaceChildren(...all.map(([day, text, kind]) => { const card = document.createElement('div'), head = document.createElement('h3'), about = document.createElement('p'); head.textContent = day; about.textContent = text; card.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SKIES[kind][1]}</svg>`; card.append(head, about); return card; }));
  }
  // ---------- where the workers are ----------
  const doingNow = w => capital(w.coming ? 'on the way' : workers.doing(w, minutes, many).replace(`${w.name} is `, '').replace(`${w.name} `, ''));
  const crewMap = new CrewMap(map, () => workers.sorted.filter(w => w.phone).map(w => ({ w, name: w.name, does: doingNow(w), x: w.body.pos.x, z: w.body.pos.z })));
  function lapCrew() {
    if (desk || !lap.open || crewMap.open) return; if (!workers.list.some(w => w.phone)) return lap.say('Only workers with a phone are on this map. Hand one of them a phone first');
    lap.run(crewMap.box); crewMap.show();
  }
  const lapEmpty = () => { endCrew(); lap.say('Nobody with a phone is left'); };
  function endCrew() { if (!crewMap.open) return; crewMap.hide(); lap.run(null); }
  // ---------- the monument ----------
  const WAYS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], wayTo = (from, p) => WAYS[(Math.round(Math.atan2(p.x - from.x, from.z - p.z) / Math.PI * 4) + 8) % 8], km = d => d < 995 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`;
  /** Where the monument would stand: 1 km past the furthest place the player reached, and a little further when something was built there. */
  function siteOfTower() {
    const built = [houses, markets, mines, silos, bunkers, halls, factories, power, furnaces, sawmills, wells, troughs, trucks, trailers, carts, tower].flatMap(kit => kit.list), even = v => Math.round(v / 2) * 2;
    for (let more = 1000; ; more += 40) { const p = utmost.beyond(more, AHEAD), x = even(p.x), z = even(p.z); if (more > 3000 || !built.some(o => Math.hypot(o.x - x, o.z - z) < 40)) return { x, z, turn: Math.round(Math.atan2(born.x - x, born.z - z) / Math.PI * 2) * Math.PI / 2 }; }
  }
  /** Chooses its place for good. The forest there makes room. */
  function raiseTower({ x, z, turn } = siteOfTower()) {
    const t = tower.lay(x, z, turn), y = tower.at(t, 0, 5); trees.clear(y.x, y.z, 21); for (const b of bushes.at(y.x, y.z)) if (Math.hypot(b.x - y.x, b.z - y.z) < 21) { if (bushes.planted.includes(b)) bushes.planted.splice(bushes.planted.indexOf(b), 1); else bushes.gone.add(b.id); bushes.stale = true; } return t;
  }
  /** The window of the laptop for it: first a question, and once it has a place what the stage still needs. */
  function lapTower() {
    if (desk || !lap.open) return; desk = { lap: true, tower: true, w: null, at: 0, shown: '' }; noteFor = 0; $('plans').classList.add('beside', 'inside'); lap.run($('plans')); listTower();
  }
  function listTower() {
    const t = tower.last, here = player.pos, again = desk.again && t && tower.done(t); builder.seated = back => { if (back && desk.again) { desk.again = false; noteFor = 0; listTower(); } else if (back) standUp(); else listTower(); };
    if (!t || again) {
      const p = siteOfTower(), rows = [{ name: 'Yes, build it there', needs: `${km(Math.hypot(p.x - born.x, p.z - born.z))} ${wayTo(born, p)}`, stay: true, go: () => { desk.again = false; raiseTower(p); save(true); say(`The place of the monument is on the map, ${km(Math.hypot(p.x - here.x, p.z - here.z))} ${wayTo(here, p)} of you`); noteFor = 12; listTower(); } }, { name: 'Not yet', needs: '', stay: true, go: () => builder.seated(true) }];
      builder.list(again ? 'Build another monument?' : 'Build the monument?', rows, i => { heldFor = 0; rows[i].go(); }); say('It is a tower in 3 stages, 1 km past the furthest place you have been. It can’t be moved later'); noteFor = 1e6; return;
    }
    const at = builder.mode === 'menu' && desk.shown ? builder.chosen : 0, goods = tower.rows(t), onMap = (o, name) => ({ name, needs: `${km(Math.hypot(o.x - here.x, o.z - here.z))} ${wayTo(here, o)}`, stay: true, go: () => { closeLap(); openMap(); if (map.open) { map.x = o.x; map.z = o.z; map.changed = true; } } });
    const rows = [...(tower.done(t) ? [{ name: 'Build another one', needs: '', stay: true, go: () => { desk.again = true; desk.shown = ''; listTower(); } }, ...tower.list.slice(-9).reverse().map((o, i) => onMap(o, tower.list.length > 1 ? `Monument ${tower.list.length - i} on the map` : 'Show it on the map'))] : [onMap(t, 'Show it on the map')]), ...goods.map(([name, needs, full]) => ({ name: capital(name), needs: full ? `${needs} ✓` : needs, stay: true, go: () => {} }))];
    desk.shown = goods.join('|') + t.stage; builder.list(t.stage > 2 ? tower.list.length > 1 ? `Monuments: ${tower.list.length} finished` : `Monument: finished on day ${t.built}` : `Monument${tower.list.length > 1 ? ` ${tower.list.length}` : ''}, stage ${t.stage + 1} of 3: ${TIERS[t.stage].name}`, rows, i => { heldFor = 0; rows[i].go(); }); builder.mark(Math.min(at, rows.length - 1));
  }
  /** The window of the laptop for the bank: take a loan, or see it and pay it back. */
  function lapBank() {
    if (desk || !lap.open) return; desk = { lap: true, bank: true, w: null, at: 0, shown: '' }; noteFor = 0; $('plans').classList.add('beside', 'inside'); lap.run($('plans')); listBank();
  }
  const bankKey = () => JSON.stringify([loans.save(), desk?.size, loans.loan && money < loans.price]);
  function listBank() {
    const { loan } = loans, { size } = desk, show = n => { desk.size = n; noteFor = 0; listBank(); }, plain = (name, needs) => ({ name, needs, stay: true, go: () => {} }); builder.seated = back => { if (!back) listBank(); else if (desk.size) show(null); else standUp(); };
    const rows = loan ? [{ name: 'Pay it all back now', needs: euro(loans.price), off: money < loans.price, stay: true, go: () => payBank() }, ...(loan.late ? [{ name: 'Pay what is late', needs: euro(loan.late), off: money < loan.late, stay: true, go: () => payBank(true) }] : []), plain('Every morning at 8:00', euro(rate(loan.size))), plain('Mornings left', `${loans.mornings}`)]
      : size ? [{ name: `Yes, borrow ${euro(size)}`, needs: `pay back ${euro(total(size))}`, stay: true, go: () => { const got = loans.borrow(size, minutes); desk.size = null; if (got) { money += got; shine(); save(true); say(`You got ${euro(got)}. The bank takes the first ${euro(rate(size))} tomorrow at 8:00`); noteFor = 8; } } }, { name: 'Not yet', needs: '', stay: true, go: () => show(null) }]
      : SIZES.map((n, i) => ({ name: `Borrow ${euro(n)}`, needs: i < loans.open ? `pay back ${euro(total(n))}` : `after the ${euro(SIZES[i - 1])} loan`, off: i >= loans.open, stay: true, go: () => { if (i >= loans.open) return say(`Pay back a loan of ${euro(SIZES[i - 1])} first`); show(n); } }));
    desk.shown = bankKey(); builder.list(loan ? `Bank: you owe ${euro(loan.left)}` : size ? `Borrow ${euro(size)}?` : 'Bank', rows, i => { heldFor = 0; rows[i].go(); if (desk?.bank && desk.shown !== bankKey()) listBank(); });
    if (size) { say(`The bank takes ${euro(rate(size))} every morning at 8:00, for ${DAYS} days. Paying it all back early costs less`); noteFor = 1e6; }
  }
  /** What the bank app of the phone shows. */
  function bankPage() {
    const { loan } = loans; if (!loan) return { about: 'no loan', lines: ['You have no loan.', `The Bank program on the laptop lends you up to ${euro(SIZES[loans.open - 1])}.`], pays: [] };
    return { about: loan.late ? `${euro(loan.late)} late` : `owe ${euro(loan.left)}`, late: loan.late > 0, lines: [`You owe ${euro(loan.left)} for your ${euro(loan.size)} loan.`, `The bank takes ${euro(rate(loan.size))} every morning at 8:00. ${loans.mornings === 1 ? '1 morning is' : `${loans.mornings} mornings are`} left.`, ...(loan.late ? [`You are ${euro(loan.late)} late. Until you have caught up, the bank takes half of everything you sell.`] : [])],
      pays: [...(loan.late ? [{ name: `Pay what is late: ${euro(loan.late)}`, off: money < loan.late, go: () => payBank(true) }] : []), { name: `Pay it all back: ${euro(loans.price)}`, off: money < loans.price, go: () => payBank() }], small: `You have ${euro(money)}.${loans.price < loan.left ? ` Paying it all back now saves you ${euro(loan.left - loans.price)}.` : ''}` };
  }
  /** The Workers program of the laptop: the same contracts as at an office desk, the map with everyone who has a phone, and who has a seat in a restaurant. at: the row that is marked. */
  function lapWorkers(at = 0) {
    if (desk || !lap.open) return; if (!workers.list.length) return lap.say(NOBODY);
    desk = { lap: true, crew: true, w: null, at: 0 }; noteFor = 0; $('plans').classList.add('beside', 'inside'); lap.run($('plans')); listCrew(at);
  }
  const crewKey = () => workers.list.map(w => [w.phone ? 1 : 0, w.seat ? 1 : 0, workers.due(w)].join()).join('|') + diners.kitchens.filter(r => r.open).length;
  function listCrew(at = 0) {
    desk.first = crewKey(); const all = workers.list, n = all.length, due = all.reduce((sum, w) => sum + (w.coming ? 0 : workers.due(w)), 0), phones = all.filter(w => w.phone).length, seated = all.filter(w => w.seat).length; if (!n) { standUp(); return lap.say(NOBODY); } desk.shown = ''; desk.seats = false; desk.w = null; builder.seated = back => { if (back) standUp(); else listCrew(at); };
    const rows = [{ name: 'Contracts', needs: `${n}${due ? `, you owe ${euro(due)}` : ''}`, stay: true, go: () => { desk.first = null; desk.at = 0; noteFor = 0; builder.seated = back => { if (back && !desk.w) listCrew(0); else openDesk(); }; openDesk(); } },
      { name: 'Map', needs: phones ? `${phones} with a phone` : 'nobody has a phone', off: !phones, stay: true, go: () => { if (!phones) return say('Only workers with a phone are on this map. Hand one of them a phone first'); standUp(); lapCrew(); } },
      { name: 'Restaurant', needs: diners.kitchens.some(r => r.open) ? `${seated} of ${n} have a seat` : 'none yet', stay: true, go: () => { desk.first = null; desk.page = 0; noteFor = 0; listSeats(); } }];
    builder.list('Workers', rows, i => { heldFor = 0; rows[i].go(); }); builder.mark(at);
  }
  const seatOf = w => w.coming ? 'on the way here' : w.seat ? 'has a seat' : w.far > 0 ? `too far, ${km(w.far)}` : w.far ? 'no free seat' : 'eats at home', seatsKey = () => JSON.stringify([desk?.page, workers.sorted.map(w => [w.name, seatOf(w)]), diners.kitchens.map(r => [r.open, diners.seats(r), r.open && diners.meals(r)])]);
  /** Who can eat in a restaurant. */
  function listSeats() {
    builder.seated = back => { if (back) listCrew(2); else listSeats(); }; const at = builder.mode === 'menu' && desk.shown ? builder.chosen : 0, open = diners.kitchens.filter(r => r.open), all = workers.sorted, plain = (name, needs) => ({ name, needs, stay: true, go: () => {} });
    const lines = [...open.map((r, i) => { const { n, raw } = diners.meals(r); return plain(open.length > 1 ? `Restaurant ${i + 1}` : 'Restaurant', `${all.filter(w => w.seat?.r === r).length} of ${diners.seats(r)} seats, ${n} meals${raw ? `, ${raw} to cook` : ''}`); }), ...all.map(w => plain(w.name, open.length > 1 && w.seat ? `restaurant ${open.indexOf(w.seat.r) + 1}` : seatOf(w)))];
    const paged = lines.length > 10, pages = paged ? Math.ceil(lines.length / 9) : 1, page = desk.page = Math.min(desk.page ?? 0, pages - 1), rows = paged ? lines.slice(page * 9, page * 9 + 9) : lines; if (paged) rows.push({ name: 'Next page', needs: `${page + 1} of ${pages}`, stay: true, go: () => { desk.page = (page + 1) % pages; desk.shown = ''; listSeats(); } });
    desk.shown = seatsKey(); desk.seats = true; builder.list(open.length ? 'Who eats in a restaurant' : 'No restaurant yet', rows, i => { heldFor = 0; rows[i].go(); }); builder.mark(Math.min(at, rows.length - 1)); if (open.length) { say(`A home may be up to ${WALKS} m away, and everyone needs a seat. A table has 4`); noteFor = 1e6; } else { say('It is on the build menu of the map, under Homes and restaurant'); noteFor = 1e6; }
  }
  /** Opens the one in the hand. That takes both hands. */
  function openLap() {
    if (items.held.R && items.held.L) return say('Empty your other hand to open the laptop');
    stopPlacing(); if (coarse) input.release(); else input.cursor(true); player.vel.set(0, 0, 0); player.useLaptop(true); lap.show();
  }
  function closeLap() {
    if (!lap.open) return; if (desk) standUp(); endCrew(); endSkies(); lap.hide(); player.useLaptop(false); heldFor = 0;
    for (const k of ['jump', 'use', 'hitch', 'tow', 'pick', 'view', 'build', 'remove']) input[k] = false; input.click = input.digit = input.zoom = 0;
    if (!coarse && input.active) input.cursor(false); canvas.focus({ preventScroll: true });
  }
  // ---------- the player's own phone ----------
  // A phone from the machine is a 'smartphone'. T makes it the player's: a 'myphone', of which one is in the pocket, ownPhone, and the others wherever they were put. Workers who got one are the contacts, `phone` in workers.js.
  const PHONES = 5; let ownPhone = !!saved.phone?.pocket, phoneFrom = null, phoneSeat = false;      // phoneFrom: where the open one was, 'pocket' or 'hand'. phoneSeat: whether it was opened in or on something
  /** How many phones are the player's, wherever they are: all that is saved is looked through. */
  const phonesOwned = () => JSON.stringify(state()).split('"myphone"').length - 1 + (ownPhone ? 1 : 0);
  // The flashlight: on as long as the phone stays in the hand. Then it can't go into the pocket, and T changes between the screen and looking around.
  let torchOn = false; const beamAt = new THREE.Vector3(), gleam = new THREE.Sprite(haze()); gleam.scale.setScalar(0.5); gleam.visible = false; scene.add(gleam);
  // What workers write: `mail` of each, { key, text, at: when it came, or null while it isn't sure to last, seen, told }. It is gone once it is solved. One worker is looked at at a time.
  const LASTS = 30, GONE = 60; let mailAt = 0, mailWait = 0;
  const carries = () => ownPhone || items.holds('myphone'), letters = () => workers.list.flatMap(w => w.phone ? w.mail.filter(m => m.text && m.at !== null).map(m => ({ w, m })) : []).sort((a, b) => b.m.at - a.m.at);
  workers.carries = carries;
  function mailStep(dt) {
    if ((mailWait -= dt) <= 0) {
      const { list } = workers; mailWait = 0.4; const w = list[mailAt++ % Math.max(1, list.length)];
      if (w?.phone) {
        const now = critical(workers, w, minutes, timeText), on = workers.shift(minutes, w);
        for (const [key, text] of now) { let m = w.mail.find(m => m.key === key); if (!m) w.mail.push(m = { key, at: null, from: minutes, seen: false, told: false }); m.text = text; m.gone = null; if (m.at === null && (key !== 'work' || minutes - m.from >= LASTS)) m.at = minutes; }
        w.mail = w.mail.filter(m => { if (now.some(([key]) => key === m.key)) return true; if (m.key !== 'work') return false; if (!on) { m.text ??= null; return m.at !== null; } if (m.at === null) return false; m.gone ??= minutes; return minutes - m.gone < GONE; });
      }
    }
    if (out || cell.open || lap.open || desk || map.open || builder.mode || !carries()) return;
    const fresh = letters().filter(({ m }) => !m.told); if (!fresh.length || fresh.every(({ m }) => minutes >= m.at && minutes - m.at < 1.5)) return; for (const { m } of fresh) m.told = true;
    chat.add(fresh.length > 1 ? `You got ${fresh.length} new messages` : 'You got a new message', 'game');      // what it says is only on the phone
  }
  const cell = new Phone({ weather: () => forecast(), bank: () => bankPage(), light: () => torchOn, flash: () => { torchOn = !torchOn && !phoneSeat; }, mail: () => letters().map(({ w, m }) => ({ name: w.name, text: m.text, time: `${Math.floor(m.at / 1440) === Math.floor(minutes / 1440) ? '' : `Day ${Math.floor(m.at / 1440) + 1}, `}${timeText(m.at)}`, fresh: !m.seen })), read: () => { for (const { m } of letters()) m.seen = m.told = true; }, most: PHONES, count: phonesOwned, seated: () => phoneSeat, logOff: () => logOff(), away: to => closePhone(to), contacts: () => workers.sorted.filter(w => w.phone).map(w => ({ name: w.name, does: doingNow(w), due: w.coming ? 0 : workers.due(w), able: money >= (w.owed ? PAY : EXTRA), pay: () => payWorker(w) })), unlisted: () => workers.list.reduce((sum, w) => sum + (w.phone || w.coming ? 0 : workers.due(w)), 0), payAll: () => { for (const w of workers.sorted) if (w.phone && !w.coming && workers.due(w)) payWorker(w); }, euro });
  const mounted = () => !!(truck?.driver || carts.pulled?.big || horses.ridden);
  /** T: a new phone in the hand becomes the player's, their own goes into the pocket, and with none in the hand the one from the pocket comes out. */
  function phoneKey() {
    if (carts.pulled && !carts.pulled.big) return say('Let go of the cart first');
    const seat = mounted(), kind = seat ? null : ['myphone', 'smartphone'].find(k => items.holds(k));
    if (!kind) return ownPhone ? openPhone('pocket') : seat && items.holds('myphone') ? openPhone('hand') : say('You have no phone in your pocket');
    if (torchOn && kind === 'myphone') return openPhone('hand');
    if (ownPhone) return say('You already have a phone in your pocket');
    if (kind === 'smartphone' && phonesOwned() >= PHONES) return say(`${PHONES} phones are yours already. Log off on one of them first`);
    items.use(k => k === kind); ownPhone = true; player.hold(items.inHands); player.land = 0.3; heldFor = 0; say(kind === 'myphone' ? 'Your phone is in your pocket' : `This is your phone now. ${coarse ? 'The phone button' : 'T'} takes it out of your pocket`); save(true);
  }
  function openPhone(from) {
    const seat = mounted(); if (!seat && from === 'pocket') { if (!items.room('myphone')) return say('Empty a hand to take out your phone'); items.give('myphone'); ownPhone = false; player.hold(items.inHands); }
    phoneFrom = from; phoneSeat = seat; stopPlacing(); if (coarse) input.release(); else input.cursor(true); if (!seat) player.vel.set(0, 0, 0); cell.show();
  }
  /** to: 'back' where it was before, 'pocket', or 'hand'. quiet: the game stops anyway, so the mouse isn't taken. */
  function closePhone(to = 'back', quiet = false) {
    if (!cell.open) return; if (to === 'back') to = phoneFrom; if (torchOn) to = 'hand';
    if (!phoneSeat && to === 'pocket') { if (ownPhone) { if (phoneFrom !== 'pocket') say('You already have a phone in your pocket'); } else if (items.use(k => k === 'myphone')) { ownPhone = true; player.hold(items.inHands); } }
    cell.hide(); heldFor = 0; if (quiet) return;
    for (const k of ['jump', 'use', 'hitch', 'tow', 'pick', 'view', 'build', 'remove', 'phone']) input[k] = false; input.click = input.digit = input.zoom = 0;
    if (!coarse && input.active) input.cursor(false); canvas.focus({ preventScroll: true });
  }
  /** The open phone is like a new one again, in the player's hand. */
  function logOff() {
    if (phoneSeat) return; const hand = ['R', 'L'].find(h => items.held[h] === 'myphone'); if (!hand) return;
    torchOn = false; items.held[hand] = 'smartphone'; player.hold(items.inHands); closePhone('hand'); say('You logged off. This phone can go to a worker now'); save(true);
  }
  /** Once a frame. */
  function phoneStep(dt) {
    const pressed = input.takePhone(); mailStep(dt);
    if (torchOn && (out || mounted() || !items.holds('myphone'))) torchOn = false; const { lamps } = power, first = settings.firstPerson; gleam.visible = torchOn && !first;
    if (torchOn) {
      if (!first && !cell.open && player.speed < 0.2 && !player.swinging && !cranking && pulled === null) turnTo({ x: player.pos.x - Math.sin(view.yaw), z: player.pos.z - Math.cos(view.yaw) });
      const f = player.facing, side = items.held.L === 'myphone' && items.held.R !== 'myphone' ? 1 : -1; beamAt.set(player.pos.x + Math.sin(f) * 0.5 + Math.cos(f) * 0.24 * side, player.pos.y + 1.12, player.pos.z + Math.cos(f) * 0.5 - Math.sin(f) * 0.24 * side); gleam.position.copy(beamAt); lamps.beam = { at: first ? null : beamAt };
    } else lamps.beam = null;
    if (cell.open) {
      const { click, digit } = input.takeChoice();
      if (!input.active || out || phoneSeat !== mounted()) closePhone(); else if (pressed) closePhone('pocket'); else if (click) closePhone(input.beside === 2 ? 'hand' : 'back'); else { if (digit) cell.press(digit); cell.update(); }
    } else if (pressed && input.active && !out && !chat.open && !lap.open && !desk && !builder.mode && !player.swinging && !cranking && pulled === null) phoneKey();
    $('call').classList.toggle('new', coarse && carries() && letters().some(({ m }) => !m.seen)); $('call').hidden = !coarse || cell.open || !input.active || !!out || lap.open || !!desk || !!builder.mode || !(ownPhone || !mounted() && (items.holds('myphone') || items.holds('smartphone')));
  }
  /** A new phone goes to a worker for good. */
  function givePhone(w) {
    if (!items.holds('smartphone')) return say('Log off in the settings of your phone first');
    if (w.phone) return say(`${w.name} already has a phone`);
    items.use(k => k === 'smartphone'); w.phone = true; player.hold(items.inHands); player.land = 0.4; heldFor = 0; turnTo(w.body.pos); say(`${w.name} has a phone now and is in your contacts`); save(true);
  }
  function closeMap() {
    if (!map.open) return; map.hide();
    for (const k of ['jump', 'use', 'hitch', 'tow', 'pick', 'view', 'build', 'remove']) input[k] = false; input.click = input.digit = input.zoom = 0;
    if (!coarse) input.cursor(false); canvas.focus({ preventScroll: true });
  }
  $('mini').addEventListener('click', openMap);
  // ---------- the chat ----------
  /** Sets the clock to a time of day, in minutes. It only goes forward, so an earlier time is that of the next day. */
  function setTime(at) {
    const today = Math.floor(minutes / 1440) * 1440 + at, then = today >= Math.floor(minutes) ? today : today + 1440; if (then <= minutes) return;
    fires.update(then - minutes, 0, time, player.pos); minutes = then;
  }
  /** Sets food or water to a percentage that was typed, and gives the answer, or null when it isn't one. */
  function setNeed(need, text) {
    const [, n] = text.trim().match(/^(\d{1,3})\s*%?$/) ?? []; if (!n) return null; const to = Math.min(100, +n);
    needs[need] = to / 10; save(true); return `${capital(need)} is at ${to}%`;
  }
  /** The same for the fuel of the vehicle that is being driven. */
  function setFuel(text) {
    const [, n] = text.trim().match(/^(\d{1,3})\s*%?$/) ?? []; if (!n) return null; if (!truck?.driver) return horses.ridden || carts.pulled ? 'This one needs no fuel' : 'Get into a vehicle first, then use /fuel';
    const to = Math.min(100, +n); truck.fuel = truck.roomy * to / 100; save(true); return `The ${truck.model.name} has ${to}% fuel, ${Math.round(truck.fuel)} of ${truck.roomy} L`;
  }
  /** Every vehicle the build menu has, and a horse, by the name that is typed: small letters only. */
  const spawns = () => { const all = p => p.plans ? p.plans.flatMap(all) : [p]; return [...all(builder.plans.find(p => p.name === 'Vehicles')), { name: 'Horse', size: [2, 3], check: (x, z, turn) => carts.check(x, z, turn, lying()), place: (x, z, turn) => horses.buy(x, z, turn) }]; };
  const ALSO = { home: 'trailerhome', caravan: 'trailerhome', hometrailer: 'trailerhome', smalltrailer: 'trailer', smalllog: 'smalllogtrailer', smalltip: 'smalltippertrailer', smalltipper: 'smalltippertrailer', smalltrailertipper: 'smalltippertrailer', smalltank: 'smalltankertrailer', smalltanker: 'smalltankertrailer', loader: 'frontloader', claw: 'logclaw', combine: 'harvester', combineharvester: 'harvester', wheathead: 'wheatheader', cornhead: 'cornheader', roothead: 'rootheader', potatoheader: 'rootheader', carrotheader: 'rootheader', sower: 'seeder', spray: 'sprayer', watersprayer: 'sprayer', cropsprayer: 'sprayer', plow: 'cultivator', plough: 'cultivator', seeddrill: 'seeder', drill: 'seeder', logtrailer: 'logsemitrailer', logsemi: 'logsemitrailer', shortlog: 'shortlogsemitrailer', shortlogsemi: 'shortlogsemitrailer', shortlogtrailer: 'shortlogsemitrailer', cart: 'handcart', wagon: 'horsecart', pickuptruck: 'pickup', semi: 'semitruck', tippertruck: 'tipper', tanker: 'tankertruck', tankersemitrailer: 'tankertrailer', shorttanker: 'shorttankertrailer', shorttankersemitrailer: 'shorttankertrailer', tippersemitrailer: 'tippertrailer', tippertrailers: 'tippertrailer', shortsemi: 'shortsemitrailer', shorttipper: 'shorttippertrailer', shorttrailer: 'shortsemitrailer', ramp: 'rampsemitrailer', rampsemi: 'rampsemitrailer', ramptrailer: 'rampsemitrailer', shortramp: 'shortrampsemitrailer', shortramptrailer: 'shortrampsemitrailer' };
  /** Puts down a vehicle with everything on it and a full tank. */
  function complete(plan, x, z, turn) {
    const kits = [carts, trucks, trailers], had = kits.map(kit => kit.list.length); plan.place(x, z, turn);
    kits.forEach((kit, i) => { if (kit.list.length > had[i]) { const c = kit.list.at(-1); for (let i = 0; i < 2; i++) for (const k of Object.keys(c.model?.parts ?? { log: 1, plank: 1, stick: 1 })) while (kit.takes(c, k)) kit.add(c, k); if (kit === trucks) c.fuel = c.roomy; } });      // twice: the engine and the tanks only go in when the rest is there
  }
  /** Puts a finished vehicle in front of the player, at the closest place with room for it, and gives the answer. */
  function spawn(text) {
    const all = spawns(), plain = t => t.toLowerCase().replace(/[^a-z]/g, ''), typed = plain(text), plan = all.find(p => plain(p.name) === (Object.hasOwn(ALSO, typed) ? ALSO[typed] : typed)); if (!plan) return `You can spawn: ${all.map(p => p.name.toLowerCase()).join(', ')}`;
    const from = truck ?? player.pos, ahead = view.yaw + Math.PI, first = plan.size[1] / 2 + (truck ? 5 : 1.5), name = plan.name.toLowerCase();
    for (const turn of [ahead, ahead + Math.PI / 2]) for (let far = first; far < 40; far++) for (const aside of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75]) {
      const x = from.x + Math.sin(ahead + aside) * far, z = from.z + Math.cos(ahead + aside) * far; if (plan.check(x, z, turn)) continue;
      complete(plan, x, z, turn);
      save(true); return `A ${name} is ${Math.round(far)} m in front of you`;
    }
    return `There is no room for a ${name} in front of you. Look at a more open place`;
  }
  /** Gives a gun, loaded and in the hands, or a crate of magazines for each gun on the ground. */
  const GIFTS = ['rifle', 'pistol', 'magazine'];
  function gift(text) {
    const kind = text.trim().toLowerCase().replace(/s$/, ''); if (!kind) return `You can type: ${GIFTS.map(k => `/give ${k}`).join(', ')}`; if (!GIFTS.includes(kind)) return null;
    if (truck?.driver || carts.pulled || horses.ridden || desk) return `Get ${carts.pulled && !carts.pulled.big ? 'your hands free' : 'off or out'} first`;
    const { x, y, z } = player.pos, open = [], ahead = view.yaw + Math.PI;
    const tries = []; for (let far = 1.5; far < 9; far += 0.5) for (const aside of [0, 0.25, -0.25, 0.5, -0.5, 1.2, -1.2, 2, -2, 3]) tries.push([far + Math.abs(aside) * 4, far, aside]);      // what is in sight comes first
    for (const [, far, aside] of tries.sort((a, b) => a[0] - b[0])) {
      const at = { x: Math.round((x + Math.sin(ahead + aside) * far) * 2) / 2, z: Math.round((z + Math.cos(ahead + aside) * far) * 2) / 2 }; at.y = Math.max(0, groundAt(at.x, at.z, y));
      if (open.length < 2 && Math.abs(at.y - y) < 0.6 && !houses.crosses({ x, y, z }, at) && !obstaclesNear(at.x, at.z).some(o => Math.hypot(o.x - at.x, o.z - at.z) < o.r + 0.45) && !items.loose.some(o => Math.hypot(o.x - at.x, o.z - at.z) < 0.9) && !open.some(o => Math.hypot(o.x - at.x, o.z - at.z) < 0.9)) open.push(at);
    }
    if (kind === 'magazine') {
      if (open.length < 2) return 'There is no room for 2 crates here. Go to a more open place'; const mags = ['pistol', 'rifle'].map(k => gunOf(k).mag);
      items.put(...mags.map((mag, i) => ({ kind: crateOf(mag, crateRoom(mag)), ...open[i], turn: 0 }))); save(true); return `2 crates are in front of you: ${crateRoom(mags[0])} pistol magazines and ${crateRoom(mags[1])} rifle magazines`;
    }
    const { holds } = gunOf(kind); if (items.room(kind)) { items.give(kind, x, z, holds); player.hold(items.inHands); save(true); return `You have a loaded ${kind}`; }
    if (!open.length) return 'Empty your hands first'; items.put({ kind, ...open[0], turn: ahead, wear: holds }); save(true); return `Your hands are full. A loaded ${kind} lies in front of you`;
  }
  /** Finishes everything that is still a blueprint, without using anything up, or the monument. Engines, fuel tanks and hitches aren't part of a blueprint. */
  function buildAll(text) {
    const what = text.trim().toLowerCase(); if (what === 'monument') return buildTower(); if (what) return null;
    const kits = workers.jobs.sites.filter(kit => kit !== tower), done = [], full = fires.list.filter(f => !fires.laid(f)); for (const kit of kits) kit.settle = () => {};      // one by one they would all be worked out anew each time
    try {
      for (let more = true; more;) { more = false; for (const kit of kits) for (const it of kit.list) { if (kit.done(it)) continue; let any = false; for (const kind of GOODS) for (let n = 0; n < 500 && !kit.done(it) && kit.takes(it, kind); n++) { kit.add(it, kind); any = true; } if (any) more = true; if (any && kit.done(it)) done.push([kit, it]); } }
    } finally { for (const kit of kits) delete kit.settle; for (const kit of kits) kit.settle(); }
    for (const f of full) { while (fires.takes(f, 'stone')) fires.add(f, 'stone'); while (!f.lit && !fires.ready(f)) fires.add(f, 'stick'); }
    const n = done.length + full.length; if (!n) return tower.list.some(t => !tower.done(t)) ? 'Only the monument is still a blueprint. /build monument finishes it' : 'There are no blueprints'; seat(); for (const [kit, it] of done) if (kit === houses) newHome(it); save(true);
    const left = kits.reduce((n, kit) => n + kit.list.filter(it => !kit.done(it)).length, 0); return `${n === 1 ? '1 blueprint is' : `${n} blueprints are`} finished${left ? `. ${left} can't be finished yet` : ''}`;
  }
  function buildTower() {
    const t = tower.last; if (!t) return 'There is no monument yet. Choose its place with Build monument on a laptop'; if (tower.done(t)) return 'The monument is finished already';
    tower.finish(t); const p = tower.own(t, player.pos), away = Math.round(Math.hypot(t.x - player.pos.x, t.z - player.pos.z)), dark = tower.dark(t); if (!truck && Math.max(Math.abs(p.x), Math.abs(p.z)) < 6.4) { const out = tower.at(t, 0, 8); player.stand(out.x, out.z, t.turn + Math.PI); } save(true);
    return `The monument is finished, ${away} m from you. Fireworks start at 21:00${dark ? '. Its clock and light need a cable from a generator' : ''}`;
  }
  const chat = new Chat($('chat'), {
    commands: {
      cash: { use: '/cash 500', run: rest => {
        const text = rest.replace(/[€,\s]/g, ''); if (!/^[+-]?\d{1,9}$/.test(text)) return null; const before = money; money = Math.min(999999999, Math.max(0, money + +text)); shine(); save(true);
        return `${money < before ? 'Took away' : 'Added'} ${euro(Math.abs(money - before))}. You have ${euro(money)}`; } },
      time: { use: '/time 14.30', run: rest => {
        const [all, h, m = 0] = rest.trim().match(/^(\d{1,2})(?:[.:](\d{2}))?$/) ?? []; if (!all || h > 23 || m > 59) return null; setTime(h * 60 + +m); save(true); return `It is ${timeText(minutes)} on day ${Math.floor(minutes / 1440) + 1}`; } },
      food: { use: '/food 80%', run: rest => setNeed('food', rest) },
      water: { use: '/water 80%', run: rest => setNeed('water', rest) },
      health: { use: '/health 80%', run: rest => setNeed('health', rest) },
      fuel: { use: '/fuel 80%', run: setFuel },
      spawn: { use: '/spawn truck', run: spawn },
      show: { use: '/show', run: show },
      weather: { use: '/weather rain', run: callWeather },
      give: { use: '/give rifle', run: gift },
      build: { use: '/build or /build monument', run: buildAll },
    },
    onOpen: open => { if (coarse) { if (open) input.release(); } else input.cursor(open); if (!open) canvas.focus({ preventScroll: true }); },
  });
  chat.above([$('tools'), $('row')]);
  const openChat = () => { if (input.active && !paused && !out && !map.open && !lap.open && !cell.open && builder.mode !== 'menu') chat.show(); };
  addEventListener('keydown', e => { if (e.key !== 'Enter' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !input.active || map.open || lap.open || cell.open || builder.mode === 'menu') return; e.preventDefault(); openChat(); });
  $('talk').addEventListener('click', openChat);
  addEventListener('keydown', e => { if (map.open && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) map.key(e.code); });
  function showWay() {
    const goal = !input.active || out ? null : carts.pulled || truck?.driver ? markets.nearest(player.pos) : horses.ridden && horses.goal(horses.ridden) || [carts.nearest(player.pos), trucks.nearest(player.pos), trailers.nearest(player.pos)].filter(g => g).sort((a, b) => a.far - b.far)[0], at = goal?.yard ?? goal?.cart, on = goal?.far > 15, text = on ? `${goal.market ? 'Market' : kitOf(goal.cart).nameOf(goal.cart).replace(/^./, c => c.toUpperCase())} ${Math.round(goal.far)} m` : '';
    if (text !== wayShown) { wayShown = text; $('way').hidden = !on; $('way').lastElementChild.textContent = text; }
    if (on) { const dx = at.x - player.pos.x, dz = at.z - player.pos.z, s = Math.sin(view.yaw), c = Math.cos(view.yaw); $('way').firstElementChild.style.transform = `rotate(${Math.atan2(dx * c - dz * s, -dx * s - dz * c)}rad)`; }
  }
  function gather(dt, wantsUse) {
    let tapped = input.takeHitch(); const wantsBuild = input.takeBuild(), chosenNow = input.takeChoice(), choice = chat.open ? { click: 0, digit: 0, remove: false } : chosenNow;     // tapped: F, or the second button on a phone
    heldFor += dt; noteFor -= dt;
    const { pos } = player, on = player.grounded;
    const start = $('build'); start.hidden = !coarse || !input.active || !!builder.mode;
    if (cell.open) { start.hidden = true; return tell(null); }
    if (lap.open && desk?.bank && desk.shown !== bankKey()) listBank();
    if (lap.open && desk?.crew && desk.first != null && desk.first !== crewKey()) listCrew(builder.chosen);
    if (lap.open && desk?.crew && desk.seats && desk.shown && desk.shown !== seatsKey()) listSeats();
    if (lap.open && desk?.tower && tower.last && desk.shown && desk.shown !== tower.rows(tower.last).join('|') + tower.last.stage) listTower();
    if (lap.open && desk) { lap.update(); if (!input.active || out || !items.holds('laptop')) { closeLap(); return tell(null); } start.hidden = true; }
    else if (lap.open) { if (choice.digit && !crewMap.open && !skiesOpen && lap.programs[choice.digit - 1]) { lap.programs[choice.digit - 1].go(); return tell(null); } if (wantsUse || !input.active || out || !items.holds('laptop')) closeLap(); else { lap.update(); if (skiesOpen) drawSkies(); start.hidden = true; if (crewMap.open && !crewMap.update(dt, input.move())) lapEmpty(); } return tell(null); }      // E closes it too
    if (desk && (builder.mode !== 'menu' || !input.active || out)) { const { it } = desk; standUp(); if (!it) start.hidden = true; return tell(null); }
    if (builder.mode) { if (input.active && !out) return building(wantsUse, coarse && tapped, wantsBuild, choice); builder.close(); }
    if (tapped && !coarse && !bag.on && items.holds('backpack') && input.active && !out && !chat.open) { tapped = false; stopPlacing(); wearPack(); return tell(null); }      // F puts it on first, wherever the player stands. The next F gets into the vehicle
    { const lies = packAt; packAt = null; if (input.takePack() && input.active && !out && !chat.open) { stopPlacing(); if (bag.on) unwearPack(); else if (items.holds('backpack')) wearPack(); else if (lies && packThere(lies)) shoulderPack(lies); return tell(null); } }
    { const again = input.takeReload(), key = choice.digit; if (input.active && !out && !chat.open && pulled === null && !player.swinging) { if (key && key <= 2 && bag.on) { choice.digit = 0; return sideTool(key - 1); } if (again && reloadGun()) return; } }
    if (power.from && (choice.click === 2 || coarse && tapped)) { power.from = null; choice.click = 0; tapped = false; say('You let go of it'); }
    if (hoses.from && (choice.click === 2 || coarse && tapped)) { hoses.from = null; hoses.show(null); choice.click = 0; tapped = false; say('You let go of the hose'); }
    if (bursting && burst()) return;
    if (pulled !== null) return drawing(dt, choice.click === 2 || coarse && tapped);
    // A right click on something unfinished on the ground, or on a furnace, adds what is held to it, as E does.
    if (choice.click === 2 && !ghost && on && input.active && !out && items.next) {
      const at = aimed(), raw = at.rack ?? at.site ?? at.table ?? at.stall ?? at.shop ?? at.mine ?? at.furnace ?? at.power ?? at.works ?? at.well ?? at.trough ?? at.silo ?? at.bunker ?? at.belt ?? at.bed ?? at.desk ?? at.diner ?? at.hall ?? at.mill, its = at.diner ? diners : at.power ? power : at.silo ? silos : at.bunker ? bunkers : at.belt ? belts : at.bed ? beds : at.desk ? desks : at.hall ? halls : at.well ? wells : at.trough ? troughs : at.furnace ? furnaces : at.works ? factories : at.rack ? racks : at.site ? kitOf(at.site) : at.table ? tables : at.stall || at.shop ? markets : at.mine ? mines : sawmills;
      if (raw && (!its.done(raw) || at.furnace || at.power || raw === at.site) && items.has(k => its.takes(raw, k))) { wantsUse = true; choice.click = 0; }
    }
    planting.show(null);
    if (!input.active || out) { stopPlacing(); pressed = false; }
    else if (ghost || ((choice.click === 2 || coarse && tapped) && items.next && !player.swinging)) {
      if (!ghost) { twist = 0; pressed = coarse && tapped; }
      const touch = pressed, held = touch ? input.hook : input.right; if (touch && !held) pressed = false;
      const cancel = !!ghost && (choice.click === 1 || wantsUse || wantsBuild); if (cancel) pressed = false; placing(cancel, held); if (ghost || cancel) return; if (coarse) tapped = false;      // a very quick tap has placed it already, it must not get into the vehicle too
    }
    if (player.takeHit()) {
      if (chopAt?.bush || chopAt?.plot) chopBush(chopAt); else if (chopAt) { const grows = chopAt.old && mushrooms.on(chopAt.old.id); items.put(...trees.strike(chopAt, pos, items.power('axe'))); wear('axe'); if (grows && trees.cut.has(grows.id)) pickShrooms(grows); } else if (wreckAt && items.holds('hammer')) { wreck(wreckAt); wear('hammer'); } else if (digAt && items.holds('shovel')) dig(digAt); else if (mineAt && items.holds(mineTool(mineAt.kind))) mine(mineAt); else if (tillAt && items.holds('hoe')) till(tillAt);
      if (stabAt && items.holds('sword') && (sheep.list.includes(stabAt) || chickens.list.includes(stabAt) || pigs.list.includes(stabAt) || deer.list.includes(stabAt) || foxes.list.includes(stabAt) || bears.list.includes(stabAt) || wolves.list.includes(stabAt))) stab(stabAt);
      stabAt = tillAt = chopAt = wreckAt = digAt = mineAt = null;
    }
    if (cranking?.mill.job) return atCrank();
    const seen = on && input.active && !out ? aimed() : {}; slotAt = seen.slot ?? null; bareAt = seen.bare ?? null; socketAt = seen.socket ?? null;
    halls.mark(seen.bay && seen.bay.store !== null && !items.heavy ? seen.bay : null);
    if (seen.towing && kitOf(seen.towing.it) === trailers && (wantsTow || coarse && wantsUse && !tapped)) seen.cart = seen.towing.it; else if (seen.towing) return atHitch(seen.towing, wantsUse, tapped, wantsBuild);      // Q hitches a dolly also when its own hitch is what the player looks at
    if (seen.site && (seen.site.motorless || seen.site.tanksOff?.length || items.next === 'turbo') && choice.click === 1) wantsUse = true;      // the engine and the tank go in with a click too
    if (hoses.from?.type === 'nozzle' && hosing(seen, on, coarse ? wantsUse : choice.click === 1, tapped || wantsBuild, wantsUse)) return;
    if (seen.nozzle) return atCan(seen.nozzle, wantsUse, tapped, wantsBuild, !coarse && choice.click === 1);
    if (seen.fueltank) return atTank(seen.fueltank, wantsUse, tapped, wantsBuild);
    if (seen.motor) return atMotor(seen.motor, wantsUse, tapped, wantsBuild);
    if ((seen.gauge || seen.bare) && !coarse && (wantsTow || tapped)) { seen.cart = seen.gauge ?? seen.bare; seen.gauge = seen.bare = null; }      // Q and F work on the tanker itself
    const { fire = null, bush = null, shroom = null, cart = null, shafts = null, cargo = null, item: target = null } = seen;
    if (wiring(seen, on, coarse ? wantsUse : choice.click === 1, !coarse && wantsUse || tapped)) return;
    if (!(!hoses.from && ((seen.rack ?? seen.tool?.rack)?.hose && racks.done(seen.rack ?? seen.tool.rack)) && items.next === 'hose' || !hoses.from && seen.power && items.next === 'hose' && power.takes(seen.power, 'hose')) && hosing(seen, on, coarse ? wantsUse : choice.click === 1, !coarse && wantsUse && items.has(k => k === 'hose') || tapped || wantsBuild, wantsUse)) return;
    if (seen.power?.plan.serves && power.done(seen.power) && !tapped && !wantsBuild && atStation(seen.power, coarse ? wantsUse : choice.click === 1, wantsUse)) return;
    if (snipping(seen, on, coarse ? wantsUse : choice.click === 1, !coarse && wantsUse || tapped || wantsBuild)) return;
    if (seen.lever) return atLever(seen.lever, wantsBuild);
    if (seen.worker && (choice.click === 1 || coarse && wantsUse) && inHand(k => k.endsWith('phone'))) { givePhone(seen.worker); if (coarse) return atWorker(seen.worker, false, false); }
    if (seen.worker) return atWorker(seen.worker, wantsUse, wantsBuild);
    if (seen.contract) return atWorker(seen.contract.w, wantsUse, wantsBuild, seen.contract);
    if (seen.bay) return atHall(seen.bay, wantsUse, tapped, wantsBuild, choice.click === 1);
    const hall = seen.hall ?? null, pit = seen.mine ?? seen.ore ?? null, pick = !!seen.ore && items.holds(mineTool(seen.ore.kind));      // pit: a stone mine. pick: the crosshair is on its rock, with the pickaxe in hand
    const bed = seen.bed ?? null, well = seen.well ?? null, trough = seen.trough ?? null, top = seen.top ?? null, tool = seen.tool ?? null, rack = seen.rack ?? tool?.rack ?? null, works = seen.works ?? (top?.works ? top.table : null), stall = seen.stall ?? seen.shop ?? (top?.stall ? top.table : null), buys = !!seen.shop || !!top?.stall && markets.bought(top.it), table = rack ?? seen.table ?? stall ?? top?.table ?? seen.part ?? seen.mill ?? seen.shelter ?? seen.site ?? seen.mine ?? seen.ore ?? seen.furnace ?? seen.power ?? works ?? well ?? trough ?? seen.tower ?? seen.silo ?? seen.bunker ?? seen.belt ?? bed ?? seen.desk ?? seen.diner ?? hall, oven = seen.furnace ?? (top?.oven ? top.table : null), silo = seen.silo ?? null, bunker = seen.bunker ?? null, kit = seen.diner && table === seen.diner ? diners : seen.power ? power : silo ? silos : bunker ? bunkers : seen.belt ? belts : bed ? beds : seen.desk ? desks : hall ? halls : oven ? furnaces : works ? factories : rack ? racks : stall ? markets : well ? wells : trough ? troughs : seen.tower ? tower : seen.part ? houses : seen.mill ? sawmills : seen.shelter ? shelters : seen.site ? kitOf(seen.site) : pit ? mines : tables, ready = table && kit.done(table);      // table: a crafting table, a sawmill, a shelter, a well, or an unfinished cart
    const plot = seen.plot ?? null, gate = seen.gate ?? null, hatch = seen.hatch ?? null, door = seen.door ?? gate ?? hatch ?? (ready && ['leaf', 'swing', 'wicket'].includes(seen.part?.type) ? seen.part : null);
    const suits = kind => fire ? fires.takes(fire, kind) : !!table && kit.takes(table, kind);
    const here = cart ?? shafts ?? cargo?.cart ?? null; const hk = here && kitOf(here); carts.mark(cargo?.it ?? null); trucks.mark(cargo?.it ?? null); trailers.mark(cargo?.it ?? null); tables.mark(top?.it ?? null); furnaces.mark(top?.it ?? null); markets.mark(top?.it ?? null); factories.mark(top?.it ?? null); racks.mark(rack, tool?.it);      // here: the finished cart the crosshair is on
    const pulls = hk === trailers && !here.front ? trailers.before(here) : null, tows = hk === trailers && (here.front || pulls) ? hitchWord(here, !!here.front) : null;      // pulls: the truck or trailer that a loose one can be hitched to
    const wood = fire || table || here || door || plot ? null : seen.wood ?? null; items.mark(target); $('aim').classList.toggle('on', !!(fire || table || door || bush || shroom || here || target || wood || plot || seen.field)); if (!input.pressing()) { chopping = false; digging = mining = null; }
    const hangs = !!rack && ready && racks.suits(rack, items.next) && racks.free(rack).length > 0;      // whether the held tool can go on the rack
    const feeds = !!seen.mill && ready && !table.load.length && items.next === 'log', lays = !!works && ready && !top && RAW.includes(items.next) && factories.fits(works, items.next);      // whether E puts the held log on the sawmill, or what is held on the workbench
    // A crate that is looked at or carried, see packing. load: where the thing lies when it isn't on the ground.
    const onField = () => { const s = lookSpot(camera, pos, view.yaw, settings.firstPerson ? 0 : view.side, 0.95, 2.4); return !!fields.at(s.x, s.z); };      // there a click that misses the right square must not eat the carrot that should be planted, and neither one on an animal
    const dons = items.next === 'backpack';
    const meal = inHand(k => k in MEALS && !((k === 'carrot' || k === 'berries') && (seen.sheep || seen.horse || k === 'carrot' && onField()))) ?? inHand(k => k === 'meat' || k === 'egg' || k === 'potato' && !onField());
    const thing = cargo?.it ?? top?.it ?? target, load = cargo ? [hk, cargo.cart] : top ? [stall ? markets : works ? factories : oven ? furnaces : tables, top.table] : null, crated = thing ? packing(thing.kind) : {};
    const sack = packAt = thing?.kind === 'backpack' && !top && (cargo || items.loose.includes(thing)) ? [thing, ...(load ?? [])] : null, sacked = sack && !player.swinging ? packWork(sack) : null; if (sacked) packMark = { it: thing, p: sacked.at, gap: !sacked.s && sacked.puts };
    const become = kind => { if (load) load[0].turnInto(load[1], thing, kind); else { thing.kind = kind; items.stale = true; } };
    const barrel = inHand(k => inBarrel(k)?.kind === 'fuel'), motor = !here && ready && seen.power?.plan.liquid ? seen.power : null, sink = motor ? power : null, tanked = motor ?? here, fills = !!barrel && !!sink, taps = !!thing && draws(thing.kind), jug = taps || !sink ? null : items.jug(n => n > 0);      // motor: the generator that is looked at, if it runs on fuel. fills: a click empties the held barrel into its tank. Vehicles are only filled by a canister on their fuel tank or a hose. taps: it fills the canister from the barrel that is looked at. jug: the hand with the canister that it empties into the tank
    const tanker = here?.model?.vessel && !shafts ? here : null, held = tanker && inHand(inBarrel), full = held && inBarrel(held), wet = tanker?.liquid, taken = !tanker ? null : wet.kind === 'fuel' && items.jug(() => true) ? 'Fill the canister' : full?.n && (!wet.n || wet.kind === full.kind) && (tanker.model.vessel.takes?.includes(full.kind) ?? true) ? 'Pour it in' : full && !full.n && wet.n ? 'Fill the barrel' : null;      // taken: what a click does at the long tank of a tanker, with a canister or a barrel in the hands
    const drill = here?.kind === 'seeder' && hk === trailers && !cargo ? here : null;      // drill: the seeder that is looked at
    const seat = [rack?.cart, gate, hatch?.owner, here].find(v => v && kitOf(v) !== trailers) ?? null;      // seat: the vehicle that F gets into, or the handcart that it takes, also when the crosshair is on a rack or the tailgate of it
    const undo = fire ? !fire.lit : !!table && !ready && !seen.tower;
    const built = here ? { kit: hk, it: here } : ready ? { kit, it: table } : null, goal = items.holds('hammer') && !pick && !sack ? built : null, hits = goal ? cracks.get(goal.it) ?? 0 : 0;      // goal: the finished thing that the hammer would hit
    if (wrecking && (wrecking !== goal?.it || !coarse && !input.pressing())) wrecking = null;
    // With a shovel in the hands: what a click does to the hole or sapling that is looked at, or where a new hole would be.
    const shrub = !items.holds('axe') || wood ? null : bush ? { bush, x: bush.x, y: 0.5, z: bush.z } : plot?.berry ? { plot, x: plot.x, y: 0.3, z: plot.z } : null, ripe = !!bush && bushes.ripe(bush);      // shrub: the bush that the axe would hit
    const spade = items.holds('shovel') && on && !fire && !table && !door && !bush && !here && !wood && !goal && !seen.ore && !mining, deeper = !!plot && !planting.isYoung(plot) && plot.deep < DEPTH;
    const field = !fire && !table && !door && !bush && !here && !wood && !plot && !thing ? fieldFor(seen.field) : null, sows = !!field && fields.ready(field) && !!inHand(isSeed), boxed = !!field && fields.ready(field) && !sows && items.box?.n > 0 && isSeed(items.box.kind), reaps = !!field && fields.ripe(field);
    const thirsty = items.water === null ? null : field ? fields.dry(field) ? [field, fields] : null : plot && planting.dry(plot) ? [plot, planting] : null, pours = !!thirsty && items.water > 0, dips = !!well && ready && !goal && items.water !== null && items.water < CAN, scoops = !!well && ready && !goal && !dips && !!inHand(k => k === 'bucket'), corks = !!well && ready && !goal && !dips && !scoops && (!!inHand(k => k === 'bottle') || bag.on && !!bag.packs[bag.id]?.some(s => s.kind === 'bottle')), gulp = !!inHand(k => k === 'waterbottle'), cures = !!inHand(k => k === 'medicine');      // scoops: a click fills the bucket at the well. thirsty: what the watering can would water, and the list it is in. dips: a click fills the can at the well
    const troughed = !!trough && ready && !goal, fodder = troughed && trough.kind === 'food' ? items.has(k => troughs.fits(trough, k)) : null, pails = troughed && trough.kind === 'water' && trough.water < LITRES_IN && !!inHand(k => k === 'waterbucket'), empties = troughed && trough.kind === 'food' && troughs.count(trough) > 0 && !items.next && items.room('potato'), allots = troughed && trough.kind === 'food';      // allots: a click chooses whether workers may fill it, on a phone the second button.
      // fodder: what E puts in the trough, out of a crate too. pails: a click pours the bucket in. empties: E with empty hands takes one piece out
    const hen = !!seen.sheep && chickens.list.includes(seen.sheep), pig = !!seen.sheep && pigs.list.includes(seen.sheep), foal = !!seen.sheep && foals.list.includes(seen.sheep), sly = !!seen.sheep && foxes.list.includes(seen.sheep), grim = !!seen.sheep && bears.list.includes(seen.sheep), gray = !!seen.sheep && wolves.list.includes(seen.sheep), wild = sly || grim || gray || !!seen.sheep && deer.list.includes(seen.sheep), kin = !seen.sheep ? null : sly ? foxes : grim ? bears : gray ? wolves : wild ? deer : hen ? chickens : pig ? pigs : foal ? foals : sheep, baby = !!kin?.young(seen.sheep), woolly = !hen && !pig && !baby && !wild, feed = wild ? () => false : hen ? kernels : pig ? swill : foal ? carrots : grain;      // hen, pig, woolly: which animal is looked at. feed: what it eats. baby: one that grows by itself
    const treated = !!kin && !wild && !baby && !hen && items.has(treat) && !(seen.sheep.hungry && items.has(feed)) && !(woolly && items.holds('shears') && sheep.ready(seen.sheep)), again = treated && breeds(kin, seen.sheep);      // treated: whether a click offers it berries. again: whether it takes them, for a baby
    const stabs = !!seen.sheep && !foal && !table && !thing && items.holds('sword') && (!woolly || !items.holds('shears')) && !items.has(feed) && (hen || wild || !items.has(treat));      // whether a click hits the animal. Shears and wheat come first, so that nobody does it by mistake
    const gun = armed(), loads = gun && !(items.wear[gun] > 0), aims = on && (items.holds('bow') || !!gun), hunts = aims && !!seen.sheep && !foal && !table && !thing && (gun ? !loads || magFor(gun) : hasArrow());      // aims: a click shoots. hunts: so does the button on a phone, although there is an animal it could call
    let hoes = !field && items.holds('hoe') && on && !fire && !table && !door && !bush && !here && !wood && !goal && !plot && !seen.sheep ? fieldAt(lookSpot(camera, pos, view.yaw, settings.firstPerson ? 0 : view.side, 0.95, 2.4)) : null; if (target && !(hoes?.again && (!coarse || !items.room(target.kind)))) hoes = null;      // what was harvested may still lie on a square that is loosened again
    fields.show(player.swinging ? null : hoes);
    // With a barrel of bitumen in the hands: the stone foundation that a click covers with asphalt.
    const pitch = !!inHand(k => inBarrel(k)?.kind === 'bitumen') && on && !fire && !table && !door && !bush && !here && !wood && !thing && !seen.sheep ? slabAt(lookSpot(camera, pos, view.yaw, settings.firstPerson ? 0 : view.side, 0.4, 2.8)) : null; houses.mark(pitch?.mat ? pitch : null);
    const soil = !spade ? null : field ? { x: field.x, z: field.z, field } : plot ? deeper || planting.isReady(plot) || planting.canLift(plot) ? plot : null : holeAt(lookSpot(camera, pos, view.yaw, settings.firstPerson ? 0 : view.side, 0.95, 2.2)), digs = !!soil && !soil.problem, empty = !!thirsty && !pours && !soil;
    planting.show(soil && !plot && !field && !player.swinging ? soil : null);
    const seed = plot && planting.isReady(plot) ? inHand(k => k in SEEDS) : null;
    if (wantsUse && plot) turnTo(plot);
    if (wantsUse && (fire ?? table ?? target ?? bush ?? shroom)) turnTo(fire ?? (rack ? racks.frame(rack) : hall ? pointOn({ kit: halls, it: hall }) : table) ?? target ?? bush ?? shroom);
    const home = (seen.part || seen.bed || rack?.set || hall?.set || (silo ?? stall ?? oven ?? seen.belt ?? seen.power)?.set) && !ready && (choice.remove || coarse && wantsBuild) ? untouched(table) : null;
    if (home) { houses.removeAll(barns.leave(garages.leave(home.all, table.set), table.set)); for (const b of home.own) beds.remove(b); for (const r of home.hung) racks.remove(r); for (const h of home.machines) halls.remove(h); for (const [k, s] of home.works) if (k.list.includes(s)) k.remove(s); player.land = 0.7; say('You took the blueprint away'); return tell(null); }
    else if (seen.part && !ready && (choice.remove || coarse && wantsBuild) && (propped(table) ?? houses.stuck(table, items.near))) { say(propped(table) ?? houses.stuck(table, items.near)); }
    else if (undo && seen.belt && table.one && !table.from && (choice.remove || (coarse && wantsBuild))) say('This conveyor belongs to the silo. Take the silo away instead');
    else if (undo && (choice.remove || (coarse && wantsBuild))) { const it = fire ?? table, at = seen.part || rack || hall ? pos : it; items.scatter(at.x, at.z, fire ? fires.remove(fire) : kit.remove(table), Math.max(0, pos.y)); player.land = 0.7; player.hold(items.inHands); return tell(null); }
    else if (sacked && (wantsUse || !coarse && (tapped || choice.click === 1 && sacked.click))) {
      const { at, no, takes, puts, lifts } = sacked; turnTo(cargo ? sack[1].packFrame(cargo.cart, thing) : thing);
      if (!coarse && tapped) shoulderPack(sack); else if (wantsUse && takes) { bag.take(at); player.land = 0.5; heldFor = 0; } else if (puts) { bag.put(at); player.land = 0.5; heldFor = 0; } else if (lifts) liftPack(sack); else say(no);
    }
    else if (built && choice.remove) say(goal ? 'Click to take it apart with the hammer' : 'You need a hammer to take this apart');
    else if (goal && !player.swinging && (choice.click === 1 || coarse && wantsBuild || wrecking)) {
      const no = holding(goal); if (no) { say(no); wrecking = null; } else { wreckAt = goal; chopAt = digAt = mineAt = null; wrecking = goal.it; player.swing(items.toolFor('hammer')); turnTo(pointOn(goal)); }
    }
    else if ((pick || mining && mines.nearRock(mining, pos)) && !player.swinging && (choice.click === 1 || coarse && wantsUse || mining)) {
      const m = pick ? pit : mining; if (!m.stock) { mining = null; say(`No ${MINES[m.kind].what.toLowerCase()} left. ${restText(m)}`); } else if (m.belt && belts.full(m.belt)) { mining = null; say('The conveyor belt is full. Empty the silo first'); } else { mining = mineAt = m; chopAt = wreckAt = digAt = null; player.swing(items.toolFor(mineTool(m.kind))); turnTo(mines.rockAt(m)); }
    }
    else if (wantsUse && thing && items.needs(thing.kind)) { const left = items.drain(thing.kind); turnTo(cargo ? cargo.cart : top ? top.table : thing); if (left) become(left); else if (load) load[0].off(load[1], thing); else items.forget(thing); guns.load(); player.land = 0.4; heldFor = 0; }
    else if (taps && (coarse ? wantsUse : choice.click === 1 || wantsUse && !!cargo)) { if (!coarse && wantsUse) say('A barrel takes both hands'); else { const now = draw(thing.kind); turnTo(cargo ? cargo.cart : thing); if (now) become(now); } }
    else if (drill && items.has(isSeed) && (coarse ? wantsUse : choice.click === 1)) stock(drill);
    else if (drill?.seeds.n && wantsUse) unstock(drill);
    else if (taken && (coarse ? wantsUse : choice.click === 1)) {
      turnTo(tanker); if (!full) { const left = draw(null, wet.n); if (left !== null) hoses.fill(tanker, 'fuel', left); }
      else { const n = full.n ? Math.min(full.n, tanker.model.vessel.most - wet.n) : -Math.min(BARREL, wet.n), kind = full.n ? full.kind : wet.kind; if (!n) say(`The ${hk.nameOf(tanker)} is full`); else { hoses.fill(tanker, kind, wet.n + n); items.refill(barrelOf(kind, full.n - n)); player.land = 0.5; heldFor = 0; say(`${capital(hk.nameOf(tanker))}: ${tanker.liquidText}`); } }
    }
    else if (jug && (coarse ? wantsUse : choice.click === 1)) { const n = sink.pourIn(tanked, items.wear[jug]); turnTo(tanked); if (!n) say(`The tank of the ${sink.nameOf(tanked)} is full`); else { items.wear[jug] -= n; player.pour(); heldFor = 0; say(`${n} L filled in. ${sink.tankText(tanked)}`); } }
    else if (fills && (coarse ? wantsUse : choice.click === 1)) { const now = sink.refuel(tanked, barrel); turnTo(tanked); if (!now) say(`The tank of the ${sink.nameOf(tanked)} is full`); else { items.refill(now); player.land = 0.5; heldFor = 0; say(`Filled up. ${sink.tankText(tanked)}`); } }
    else if (hk === trucks && !taken && !taps && !table && (barrel || items.jug(() => true)) && !coarse && choice.click === 1) say(barrel ? 'Put the barrel down and connect it to the fuel tank with a hose' : 'Look at the fuel tank to put the canister on it');
    else if (seen.socket && wantsUse) { items.use(k => k === 'iron'); const own = seen.socket.kit ?? wells; own.mount(seen.socket); turnTo(own.tapPoints(seen.socket)[0]); socketAt = null; player.land = 0.5; heldFor = 0; say(`The tap is on the ${own === wells ? 'well' : 'trough'}. Click it with a hose in your hand${own === wells ? '' : ', and then the tap of a well'}`); }
    else if (seen.spout && wantsUse) { if (!items.room('iron')) say('Your hands are full'); else { (seen.spout.kit ?? wells).unmount(seen.spout); items.give('iron'); player.land = 0.5; heldFor = 0; say('You took the tap off and got the iron bar back'); } }
    else if (seen.bare && (wantsUse || !coarse && choice.click === 1)) { items.use(k => k === 'screen'); seen.bare.setGauge(true); turnTo(seen.bare.gaugePoints()[4]); bareAt = null; player.land = 0.5; heldFor = 0; }
    else if (seen.gauge && wantsUse) { if (!items.room('screen')) say('Your hands are full'); else { seen.gauge.setGauge(false); items.give('screen'); player.land = 0.5; heldFor = 0; } }
    else if (seen.grate && (wantsUse || !coarse && choice.click === 1)) { const { s } = seen.grate, kind = items.has(isBulk); if (!silos.fits(s, kind)) say(silos.refusal(s)); else { let n = 0; do { items.use(k => k === kind); silos.put(s, kind); n++; } while (items.box?.n && items.box.kind === kind && silos.fits(s, kind)); player.hold(items.inHands); turnTo(seen.grate); player.land = 0.5; heldFor = 0; say(`${capital(some(n, kind))} went into the silo`); } }
    else if (seen.slot && (wantsUse || !coarse && choice.click === 1)) { items.use(k => k === 'screen'); silos.mount(seen.slot); turnTo(silos.slotPoints(seen.slot)[1]); slotAt = null; player.land = 0.5; heldFor = 0; }
    else if (seen.display && wantsUse) { if (!items.room('screen')) say('Your hands are full'); else { silos.unmount(seen.display); items.give('screen'); player.land = 0.5; heldFor = 0; } }
    else if (seen.pane && (coarse ? wantsUse : choice.click === 1)) { items.use(k => k === 'glass'); houses.glaze(seen.pane); turnTo(seen.pane); player.land = 0.5; heldFor = 0; say('The window has glass now'); }
    else if (pitch && (coarse ? wantsUse : choice.click === 1)) { if (!pitch.mat) say('Asphalt goes on stone foundations and stone floors'); else { const { n } = inBarrel(items.next); houses.tar(pitch); items.refill(barrelOf('bitumen', n - 1)); turnTo(pitch); player.land = 0.5; heldFor = 0; if (n === 1) say('The barrel is empty now'); } }
    else if (tapped && !coarse && seat && !crated.out) { if (climbIn(seat)) return tell(null); }
    else if (wantsUse && ready && pit) { if (!pick) say(pit.kind === 'sand' ? 'You need a shovel to dig the sand' : 'You need a pickaxe to break pieces off the rock'); }
    else if (wantsUse && crated.into) { items.release(); become(crated.into); player.land = 0.5; heldFor = 0; }
    else if (wantsUse && crated.scoop) { items.refill(crated.scoop); if (load) load[0].off(load[1], thing); else items.forget(thing); if (oven) for (let it; (it = oven.load.find(o => o.kind === thing.kind)) && packed(items.next, it.kind);) { items.refill(packed(items.next, it.kind)); furnaces.off(oven, it); } player.land = 0.6; heldFor = 0; }
    else if ((tapped || wantsUse && items.needs(crated.out)) && crated.out) { become(unpacked(thing.kind)); items.give(crated.out); player.land = 0.5; heldFor = 0; }
    else if (wantsUse && thing && inCrate(thing.kind) && items.next && !items.room(thing.kind)) say(unfit(thing.kind));
    else if (wantsUse && tool) { items.give(racks.off(rack, tool.it), pos.x, pos.z, tool.it.wear); player.land = 0.5; heldFor = 0; }
    else if (wantsUse && rack && ready) { if (hangs) { const at = rack.spare ? racks.spot(items.next, camera, pos) : null; racks.hang(rack, items.pass(), at?.holder === rack && !at.problem ? at.it.slot : undefined); player.land = 0.5; heldFor = 0; } }
    else if (wantsUse && top) { items.give((stall ? markets : works ? factories : oven ? furnaces : tables).off(top.table, top.it), pos.x, pos.z, top.it.wear); player.land = 0.6; heldFor = 0; }
    else if (ready && stall && (tapped || wantsUse && !top)) { if (buys) shop(stall); else trade(stall); return tell(null, null, 'Cancel'); }
    else if (ready && works && (tapped || wantsUse && !lays)) { assemble(works); return tell(null, null, 'Cancel'); }
    else if (wantsUse && lays) { const { kind, wear } = items.pass(); factories.put(works, { ...factories.stow(works, kind), ...(wear && { wear }) }); player.land = 0.5; heldFor = 0; }
    else if (tapped && ready && kit === tables) { craft(table); return tell(null, null, 'Cancel'); }
    else if (ready && seen.mill && wantsUse && table.job) takeCrank(table);
    else if (ready && seen.mill && (tapped || wantsUse && !feeds)) { setMill(table); return tell(null, null, 'Cancel'); }
    else if (here?.berth && lets(here) && wantsUse && !cargo) giveBed(here.berth);
    else if (here?.big && here.horse && (coarse ? tapped : wantsUse) && !cargo) { if (items.next && !coarse) say('Empty your hands to take the horse off'); else { horses.unhitch(here); say('You took the horse off the cart'); } }
    else if (seen.horse && !table && !seen.horse.to && items.has(carrots) && (coarse ? wantsUse && seen.horse.hungry : choice.click === 1)) { const h = seen.horse; turnTo(h); player.land = 0.5; heldFor = 0; if (h.hungry) { items.use(carrots); horses.feed(h); say('It eats the carrot. It needs one every day'); } else say(LATER_FOOD); }
    else if (seen.horse && !table && !seen.horse.to && items.has(treat) && (coarse ? wantsUse && breeds(horses, seen.horse) : choice.click === 1)) { const h = seen.horse; turnTo(h); player.land = 0.5; heldFor = 0; if (breeds(horses, h)) { items.use(treat); say(court(horses, h)); } else say(h.hungry ? 'It is hungry. Give it a carrot first, then berries' : news(horses, h, minutes)); }
    else if ((wantsUse || tapped && !coarse) && seen.horse && !table) { if (seen.horse.to) say('The horse is on its way to the cart'); else if (!tapped && !coarse) say('Press F to ride the horse'); else if (isBoth(items.next)) say(`Put the ${nameOf(items.next)} down to ride the horse`); else { getOn(seen.horse); return tell(null); } }
    else if (dips && (choice.click === 1 || coarse && wantsUse)) { items.water = CAN; player.land = 1; heldFor = 0; trees.spray({ x: well.x, y: 1, z: well.z }, pos, drops); say(`The watering can is full: ${CAN * DRINK} L, enough for ${CAN} plots`); }
    else if (scoops && (choice.click === 1 || coarse && wantsUse)) { const hand = ['R', 'L'].find(h => items.held[h] === 'bucket'); items.held[hand] = 'waterbucket'; items.wear[hand] = 0; player.hold(items.inHands); player.land = 1; heldFor = 0; trees.spray({ x: well.x, y: 1, z: well.z }, pos, drops); say('The bucket is full of water'); }
    else if (corks && (choice.click === 1 || coarse && wantsUse)) { const n = fillFlasks(); player.land = 1; heldFor = 0; trees.spray({ x: well.x, y: 1, z: well.z }, pos, drops); say(n === 1 ? 'The bottle is full of water' : `${n} bottles are full of water`); }
    else if (fodder && wantsUse) { const fits = k => troughs.fits(trough, k); troughs.put(trough, items.use(fits)); while (items.box?.n && fits(items.box.kind)) troughs.put(trough, items.use(fits)); player.hold(items.inHands); player.land = 0.5; heldFor = 0; }
    else if (pails && (choice.click === 1 || coarse && wantsUse)) { const hand = ['R', 'L'].find(h => items.held[h] === 'waterbucket'); items.held[hand] = 'bucket'; items.wear[hand] = 0; player.hold(items.inHands); troughs.pour(trough, PAIL); player.land = 0.8; heldFor = 0; turnTo(trough); trees.spray({ x: trough.x, y: trough.group.position.y + 0.5, z: trough.z }, pos, drops); }
    else if (allots && (coarse ? tapped : choice.click === 1)) { trough.mine = !trough.mine; say(trough.mine ? 'Workers leave this trough alone now' : 'Workers may fill this trough now'); }
    else if (allots && wantsUse) { if (items.next) say(troughs.count(trough) >= 30 ? 'The trough is full' : 'That does not go in a feeding trough'); else if (empties) { const kind = troughs.take(trough); items.give(kind); player.hold(items.inHands); player.land = 0.5; heldFor = 0; } }
    else if (empty && (choice.click === 1 || coarse && wantsUse)) say('The watering can is empty. Fill it at a well');
    else if (pours && (choice.click === 1 || coarse && wantsUse)) water(...thirsty);
    else if ((sows || reaps) && (choice.click === 1 || coarse && wantsUse)) farm(field);
    else if (boxed && (choice.click === 1 || coarse && wantsUse)) say(FROM_CRATE);
    else if (aims && (coarse ? hunts && wantsUse : choice.click === 1)) nockArrow();
    else if (stabs && (coarse ? wantsUse : choice.click === 1)) { if (!player.swinging) { tillAt = chopAt = wreckAt = digAt = mineAt = null; stabAt = seen.sheep; player.swing(items.toolFor('sword')); turnTo(stabAt); } }
    else if (seen.wolf && !table && !thing && !seen.wolf.tame && (coarse ? wantsUse : choice.click === 1)) { const s = seen.wolf; turnTo(s); player.land = 0.5; heldFor = 0; items.use(isBone); player.hold(items.inHands); const n = wolves.feed(s); say(n ? `The wolf takes the bone. It wants ${n} more` : 'The wolf is yours now and comes with you. Leave it with your animals to guard them'); }
    else if (seen.wolf?.tame && !table && !thing && (wantsUse || tapped)) { turnTo(seen.wolf); say(wolves.bid(seen.wolf) ? 'Your wolf comes with you' : 'Your wolf stays here and keeps foxes and wolves away'); }
    else if (seen.sheep && !wild && !table && !thing && (wantsUse || tapped || choice.click === 1 && (items.holds('shears') && woolly || items.has(feed) || treated))) {
      const s = seen.sheep, does = coarse ? wantsUse : choice.click === 1, cuts = woolly && items.holds('shears') && does, gives = does && items.has(feed); turnTo(s);      // a click cuts and feeds, on a phone the button does
      player.land = 0.5; heldFor = 0;
      if (baby && gives && s.hungry) { items.use(feed); kin.feed(s); say(`It eats. It is grown up in ${kin.growsIn(s)} h`); }
      else if (baby && gives && !wantsUse && !tapped) say(LATER_FOOD);
      else if (baby) say(kin.call(s) ? `The ${kin.cub} comes with you` : `The ${kin.cub} stays here`);
      else if (again && does) { items.use(treat); say(court(kin, s)); }
      else if (treated && does && !coarse) say(s.hungry ? `It is hungry. Give it ${pig ? 'a potato' : 'wheat'} first, then berries` : kin.grownUp?.(s) === false ? 'It has to grow up first' : news(kin, s, minutes));
      else if (pig) {
        if (gives && s.hungry) { const kind = inHand(swill) ?? items.box?.kind; items.use(swill); pigs.feed(s); say(`It eats the ${nameOf(kind)}. ${pigs.story(s)}`); }
        else if (gives && !wantsUse && !tapped) say(news(pigs, s, minutes) || LATER_FOOD);
        else say(pigs.call(s) ? 'The pig comes with you' : 'The pig stays here');
      }
      else if (hen) {
        if (gives && s.hungry) { items.use(kernels); chickens.feed(s); say(`It eats the corn. It lays an egg in ${LAYS / 60} hours`); }
        else if (gives && !wantsUse && !tapped) say(`It isn't hungry. ${chickens.story(s)}`);
        else say(chickens.call(s) ? 'The chicken comes with you' : 'The chicken stays here');
      }
      else if (gives && s.hungry) { items.use(grain); sheep.feed(s); say('It eats the wheat. Its wool grows back in a day'); }
      else if (cuts && sheep.ready(s)) { clip(s, pos); say('Now it is hungry. Give it wheat and the wool grows back'); wear('shears'); }
      else if (cuts && !wantsUse && !tapped) say(s.hungry ? 'It is hungry. With wheat its wool grows back' : `Wool again in ${sheep.hours(s)} h`);
      else if (gives && !wantsUse && !tapped) say(news(sheep, s, minutes) ? `It isn't hungry. ${news(sheep, s, minutes)}` : `It isn't hungry. Its wool ${sheep.ready(s) ? 'can be cut with shears' : `is back in ${sheep.hours(s)} h`}`);
      else say(sheep.call(s) ? 'The sheep comes with you' : 'The sheep stays here');
    }
    else if (hk === trailers && (wantsTow || coarse && (tapped || wantsUse && !cargo && !items.next))) {
      if (here.front) { const { front } = here; trailers.unhitch(here); say(here.model.fixed ? `The ${hk.nameOf(here)} is off the ${front.model.name}` : `The ${hk.nameOf(here)} is loose`); } else if (pulls) { trailers.hitch(here, pulls); say(`The ${hk.nameOf(here)} is ${here.model.fixed ? 'on' : 'hitched to'} the ${pulls.model.name}`); } else { const bare = trailers.before(here, true); say(bare ? `The ${bare.model.name} needs ${bare.has.hitch ? 'a second' : 'a'} hitch to pull it` : here.model.from); }
      player.land = 0.5; heldFor = 0;
    }
    else if (here && hk !== trailers && (tapped || wantsUse && !cargo)) { if ((hk === trucks || !here.big) && !tapped && !coarse) say(`${items.next ? 'Empty your hands and press' : 'Press'} F to ${hk === trucks ? 'drive' : 'pull'} the ${hk.nameOf(here)}`); else if (climbIn(here)) return tell(null); }
    else if (wantsUse && seen.loaded && items.room('pallet')) say(LOADED);
    else if (wantsUse && cargo) { items.give(hk.off(cargo.cart, cargo.it), pos.x, pos.z, cargo.it.wear); turnTo(cargo.cart); player.land = 0.6; heldFor = 0; }
    else if (wantsUse && fire && fires.ready(fire)) { fires.light(fire); player.land = 0.7; }
    else if (wantsUse && (fire || table) && items.has(suits)) { const isFitted = items.has(suits), fuelIn = isTank(isFitted) ? items.wear[['R', 'L'].find(h => items.held[h] === isFitted)] || 0 : 0, isMotor = kit === trucks && !!table?.done; if (fire) fires.add(fire, items.use(suits)); else kit.add(table, items.use(suits), isMotor && isTank(isFitted) ? table.tanksOff.reduce((a, b) => passes(table.fuelPoints(b)) < passes(table.fuelPoints(a)) ? b : a) : ready && seen.site ? table.seats.filter(i => !table.mounts(i)).sort((a, b) => passes(table.seatPoints(a)) - passes(table.seatPoints(b)))[0] : undefined, fuelIn); if (seen.tower) while (items.box?.n && kit.takes(table, items.box.kind)) kit.add(table, items.use(k => kit.takes(table, k))); if (fuelIn && kit === power && table.plan.liquid) { table.fuel = Math.min(table.plan.most, table.fuel + fuelIn); power.fill(table); } if (oven && ready) while (items.box?.n && kit.takes(table, items.box.kind)) kit.add(table, items.use(k => kit.takes(table, k))); if (seen.power) { while (items.box?.n && kit.takes(table, items.box.kind)) kit.add(table, items.use(k => kit.takes(table, k))); if (!ready && kit.done(table)) say(table.plan.burns ? `The generator is finished. ${table.plan.liquid ? 'Fill it with fuel' : 'Put coal in it'}, and connect it with wire` : `The ${table.plan.light ? 'light pole' : 'pole'} is finished. Click it with a cable in your hand`); } if (ready && seen.site) say(isTank(isFitted) ? `The ${nameOf(isFitted)} is on the ${kit.nameOf(table)}. ${trucks.tankText(table)}${table.motorless ? `. ${toAdd(table)}` : table.fuel ? '' : '. Fill it with a canister or a hose'}` : isEngine(isFitted) ? `The ${nameOf(isFitted)} is in the ${kit.nameOf(table)}${table.misses ? '. Now attach a fuel tank' : ''}` : isFitted === 'turbo' ? `The turbo is on the engine of the ${kit.nameOf(table)}` : `The hitch is on the ${kit.nameOf(table)}`); if (bed && beds.done(bed)) say('The bed is finished'); if (seen.diner && diners.done(table)) say(table.kind === 'table' ? 'The table is finished. It has seats for 4 workers' : 'The kitchen is finished. Put food on the marked place by the back door'); if (seen.desk && desks.done(table)) say('The desk is finished. Sit down to go through the contracts of your workers'); if (well && wells.done(well)) say('The well is finished. You can drink here'); if (trough && troughs.done(trough)) say(trough.kind === 'food' ? 'The feeding trough is finished. Put wheat, corn, potatoes or carrots in it' : 'The water trough is finished. Pour in a bucket of water, or put a tap on it with an iron bar'); if (bunker && bunkers.done(bunker)) say('The bunker is finished. Back a tipper up to its open side'); if (silo && silos.done(silo)) say(silo.long ? 'The silo is finished. Tip loads onto its grate, or lay conveyors to its belt' : 'The silo is finished. Lay conveyors from a mine to it'); if (seen.belt && belts.done(table)) { if (belts.kinds(table).length && belts.runs(table)) say('The conveyor runs to the silo now'); else if (table.up) say('This conveyor is finished. Lay others from a mine to its foot'); } if (bed && beds.done(bed) && !bed.wool) say(bed.set && !bed.kept && !workers.homeOf(bed).problem ? 'The bed is finished. A worker can move in' : 'The bed is finished. You can sleep in it'); if (seen.part && houses.done(table)) { if (table.type === 'door' && !houses.has('door', table.x, table.z, table.level)) say('The door wall is finished. The door is a part of its own'); newHome(table); } if (hall && halls.done(hall)) say(`The ${hall.plan.name.toLowerCase()} is finished. ${hall.plan.unit ? `Put ${rawOf(hall.plan.machines[0])} on its input${hall.plan.machines[0].recipes[0].sip ? ` and ${hall.plan.machines[0].vat} in its tank` : ""}` : `Bring ${hall.plan.bring} to its bays`}`); if (!ready && (kit === trucks || kit === trailers) && table.done) say(`The ${kit.nameOf(table)} is finished${kit === trailers ? '. ' + table.model.from : table.misses ? '. ' + toAdd(table) : table.lacks ? '. To pull something it needs a hitch' : ''}`); player.land = 0.7; heldFor = 0; }
    else if (wantsUse && ready && seen.site) { if (items.next === 'turbo') say('A turbo goes on an engine. Put one in first'); }
    else if (wantsUse && ready && bunker) { if (!bunker.n) say('The bunker is empty'); else if (boxes(bunker)) { const { kind } = bunker; while (bunker.n && packed(items.next, kind)) { items.refill(packed(items.next, kind)); bunkers.take(bunker); } player.hold(items.inHands); player.land = 0.5; heldFor = 0; } else if (!items.room(bunker.kind)) say('Your hands are full'); else { items.give(bunkers.take(bunker)); player.land = 0.5; heldFor = 0; } }
    else if (wantsUse && ready && silo) { if (!silo.n) say('The silo is empty'); else if (!items.room(silo.kind)) say('Your hands are full'); else { items.give(silos.take(silo)); player.land = 0.5; heldFor = 0; } }
    else if (wantsUse && ready && seen.belt) { /* it runs by itself */ }
    else if (wantsUse && ready && seen.power?.plan.light && (seen.power.plan.post || power.ends(seen.power).length)) { power.lamps.flip(table); player.land = 0.5; }
    else if (wantsUse && ready && seen.power) say(power.left(table));
    else if (wantsUse && ready && oven) say(furnaces.left(oven));
    else if (wantsUse && ready && seen.shelter) { if (canSleep()) { sleep(table); return tell(null); } say(LATER); }
    else if (wantsUse && ready && bed) { useBed(bed); return tell(null, null, builder.mode === 'menu' ? 'Cancel' : null); }
    else if (wantsUse && ready && seen.diner) {
      if (seen.diner.kind === 'kitchen' && seen.diner.plates) { if (needs.food > 9.5) say('You are not hungry'); else { seen.diner.plates--; diners.serve(seen.diner); needs.eat(MEALS.cooked); player.land = 0.5; heldFor = 0; say('You ate a plate of food'); } } else say(dinerText(seen.diner));
    }
    else if (wantsUse && ready && seen.desk) { sitDown(table); return tell(null, null, desk ? 'Get up' : null); }
    else if (tapped && ready && bed && free(bed)) giveBed(bed);
    else if (wantsUse && door) { const no = gate ? gate.turnGate(pos) : hatch ? hatch.owner.turnHood() : houses.turnDoor(door, pos, [...items.near, ...sheep.list, ...chickens.list, ...pigs.list, ...foals.list, ...horses.list.filter(h => !h.cart)]); if (gate) kitOf(gate).settle(); if (no) say(no); else if (door.open && !gate && !hatch) turnTo(door); heldFor = 0; }
    else if (wantsUse && ready && hall && goal && halls.isOld(hall)) {
      const no = halls.rebuild(hall, [...planting.list, ...bushes.near], notForHall); if (no) say(`${no}. Red shows where the new factory would stand`); else { const to = halls.free(halls.list.reduce((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) < Math.hypot(b.x - pos.x, b.z - pos.z) ? a : b), pos); if (to) player.stand(to.x, to.z, player.heading ?? 0); say('The factory is rebuilt, with everything that was in it'); }
      return tell(null);
    }
    else if (wantsUse && ready && (seen.part || hall)) { /* nothing to do with it */ }
    else if (wantsUse && feeds) { items.release(); sawmills.put(table, sawmills.settleAt('log')); player.land = 0.5; heldFor = 0; if (sawmills.sideAt(table, pos)) takeCrank(table); }
    else if (wantsUse && ready && !well) { craft(table); return tell(null, null, 'Cancel'); }
    else if (wantsUse && target && items.room(target.kind)) { items.take(); player.land = 0.7; heldFor = 0; }
    else if (shrub && !player.swinging && (choice.click === 1 || chopping || coarse && wantsUse && !ripe)) { chopAt = shrub; wreckAt = digAt = mineAt = null; chopping = true; player.swing(items.toolFor('axe')); turnTo(shrub); }
    else if (wantsUse && shroom) { pickShrooms(shroom); player.land = 0.7; heldFor = 0; }
    else if (wantsUse && ripe) { pickBerries(bush); player.land = 0.7; heldFor = 0; }
    else if (wantsUse && seed) { items.use(k => k === seed); planting.plant(plot, seed); say(`The sapling grows into a ${seed === 'berry' ? 'berry bush' : 'tree'} in about a day`); player.land = 0.8; heldFor = 0; }
    else if (wantsUse && ready && well) { if (needs.water > 9.5) say('You are not thirsty'); else { needs.drink(); player.land = 1; } }
    else if (wantsBuild && input.active && !(coarse && goal)) { builder.open(); player.hold(items.inHands); return tell(null, null, 'Cancel'); }
    else if (wood && !player.swinging && (choice.click === 1 || wantsUse && (coarse || !target) || chopping)) {
      chopAt = wood; wreckAt = digAt = mineAt = null; chopping = true; player.swing(items.toolFor('axe')); turnTo(wood);
    }
    else if (hoes && !player.swinging && (choice.click === 1 || coarse && wantsUse)) {
      if (hoes.problem) say(hoes.problem); else { tillAt = hoes; chopAt = wreckAt = digAt = mineAt = null; player.swing(items.toolFor('hoe')); turnTo(hoes); }
    }
    else if (soil && !player.swinging && (choice.click === 1 || coarse && wantsUse && !target || digging && digging === plot)) {
      if (soil.problem) say(soil.problem); else { digAt = soil; chopAt = wreckAt = mineAt = null; digging = plot ?? soil; player.swing(items.toolFor('shovel')); turnTo(soil); }
    }
    else if (dons && (choice.click === 1 || coarse && wantsUse && !target)) { wearPack(); }
    else if (tapped && !coarse && bag.on && !here && !table && !fire && !seen.sheep) unwearPack();
    else if (meal && on && !player.swinging && (choice.click === 1 || coarse && wantsUse && !target)) { if (!(meal in MEALS)) say('Cook it in a furnace first'); else if (needs.food > 9.5) say('You are not hungry'); else { items.use(k => k === meal); needs.eat(MEALS[meal], meal === 'berries' ? 0.2 : 0); player.land = 0.5; heldFor = 0; say(`You ate the ${DISH[meal]}`); } }
    else if (gulp && on && !player.swinging && (choice.click === 1 || coarse && wantsUse && !target)) emptyFlask();
    else if (cures && on && !player.swinging && (choice.click === 1 || coarse && wantsUse && !target)) { if (needs.health > 9.5) say('You are healthy'); else { items.use(k => k === 'medicine'); needs.heal(); player.land = 0.5; heldFor = 0; say('You took the medicine'); } }
    else if (items.holds('laptop') && on && !player.swinging && !aims && (choice.click === 1 || coarse && wantsUse && !target)) openLap();
    else if (items.holds('myphone') && on && !player.swinging && !aims && (choice.click === 1 || coarse && wantsUse && !target)) openPhone('hand');
    else if (aims && coarse && wantsUse && !target) nockArrow();
    else if (items.holds('sword') && on && !player.swinging && (choice.click === 1 || coarse && wantsUse && !target)) { tillAt = chopAt = wreckAt = digAt = mineAt = null; player.swing(items.toolFor('sword')); }      // the air wears nothing off
    player.hold(items.inHands);
    start.textContent = undo ? 'Remove' : goal ? 'Demolish' + (hits ? ` ${hits}/${BLOWS}` : '') : 'Build';
    if (!input.active || out) return tell(null);

    const next = items.target && the(items.target), room = items.target && items.room(items.target.kind), last = items.next && nameOf(items.next), give = items.has(suits), both = next && `${a(items.target.kind).replace(/^./, c => c.toUpperCase())} takes both hands`;
    const drop = last ? (!coarse && !bag.on && items.holds('backpack') ? '<b>F</b> Put the backpack on ' : '') + `<b>Right click</b> Place ${items.more ? `a plank, you hold ${items.more + 1}` : `the ${last}`}` : '', build = ' <b>B</b> Build';
    const raze = goal ? ` <b>Click</b> Demolish${hits ? ` (${hits} of ${BLOWS})` : ''}` : '';
    const hook = last ? 'Place' : here ? hk === trailers ? tows : hk === trucks ? 'Drive' : here.big ? here.horse ? 'Drive' : null : 'Pull' : (top || lays) && !oven ? stall ? buys ? 'Buy' : 'Sell' : works ? 'Parts' : 'Craft' : ready && seen.mill && table.job ? 'Choose' : null;
    const what = load => [...new Set(load.map(it => it.kind))].map(k => some(load.filter(it => it.kind === k).length, k)).join(', ');
    const digWord = !plot || deeper ? 'Dig' : planting.isYoung(plot) ? 'Dig up' : 'Fill in';
    const work = taken ? taken.replace('Fill the ', 'Fill ') : fills || jug ? 'Fill up' : top || tool ? 'Pick up' : rack && ready ? hangs ? rack.fuel || rack.spare ? 'Put on' : 'Hang up' : null : (oven || seen.power) && ready ? items.has(suits) ? give in MELTS ? 'Put on' : 'Put in' : null : door ? door.open ? 'Close' : 'Open' : seen.part || ready && seen.belt ? null : ready && bunker && boxes(bunker) ? 'Fill' : ready && (silo ?? bunker) ? (silo ?? bunker).n && items.room((silo ?? bunker).kind) ? 'Take out' : null : ready && pit ? pick && pit.stock ? 'Mine' : null : ready && well ? dips || scoops || corks ? 'Fill' : 'Drink' : ready && bed ? give ? 'Add' : !workers.of(bed) && canSleep() ? 'Sleep' : null : ready && seen.diner ? seen.diner.kind === 'kitchen' && seen.diner.plates ? 'Eat' : null : ready && seen.desk ? 'Sit down' : ready && !seen.shelter ? seen.mill ? feeds ? 'Put on' : table.job ? 'Turn' : 'Choose' : works ? lays ? 'Put on' : 'Parts' : stall ? buys ? 'Buy' : 'Sell' : 'Craft' : !table && wood || shrub && !ripe ? 'Chop' : seed ? 'Plant' : (pours || empty) && plot ? 'Water' : digs && !target ? digWord : null;
    // Said with what is true after the step above: the thing may be gone, or the hands full by now.
    const still = thing && (cargo ? cargo.cart.load.includes(thing) : top ? top.table.load.includes(thing) : items.target === thing) ? packing(thing.kind) : {};
    if (noteFor > 0) tell(note, work, hook, note);
    else if (sack && !player.swinging && packThere(sack)) {
      const { s, takes, puts, click, lifts, no } = packWork(sack), held = items.next && nameOf(items.next), gets = takes && (takes.n > 1 ? takes.kind === 'arrow' ? some(takes.n, 'arrow') : `one of ${some(takes.n, takes.kind)}` : `the ${nameOf(takes.kind)}`), life = s && ITEMS[s.kind].life, left = !takes && held && no ? no : !s ? bag.slots.length ? '' : 'The backpack is empty' : (coarse ? capital(s.n > 1 ? some(s.n, s.kind) : nameOf(s.kind)) + ' ' : '') + (s.kind === 'canister' ? `${s.wear ?? 0} L` : life && s.wear ? `${Math.round((1 - s.wear / life) * 100)}%` : '');
      tell((takes ? `<b>E</b> Take ${gets} ` : puts ? `<b>E</b> Put the ${held} in ` : lifts ? '<b>E</b> Pick the backpack up ' : '') + (takes && click ? `<b>Click</b> Put the ${held} in ` : '') + (coarse || bag.on ? '' : '<b>F</b> Put it on ') + (left && `<span class="info">${left}</span>`), takes ? 'Take' : puts ? 'Put in' : lifts ? 'Pick up' : null, hook, left);
    }
    else if (still.into || still.scoop || still.out) {
      const lifts = items.room(thing.kind), info = crateText(still.scoop ? items.next : thing.kind);
      tell((still.scoop || still.into ? `<b>E</b> Put the ${nameOf(still.scoop ? thing.kind : items.next)} in the crate ` : items.needs(still.out) ? `<b>E</b> ${lifting(still.out)} ${a(still.out)} ` : lifts ? '<b>E</b> Pick up the crate ' : '') + (still.out && !items.needs(still.out) ? `<b>F</b> Take ${a(still.out)} out ` : '') + (last ? drop + ' ' : '') + `<span class="info">${info}</span>`, still.scoop || still.into ? 'Put in' : items.needs(still.out) ? isGun(items.held[items.needs(still.out)]) ? 'Load' : 'Fill' : lifts ? 'Pick up' : null, last ? 'Place' : 'Take out', info);
    }
    else if (seen.socket) { const info = 'A tap for hoses, made from the iron bar'; tell(`<b>E</b> Put a tap on the ${seen.socket.kit ? 'trough' : 'well'} ${drop} <span class="info">${info}</span>`, 'Put on', hook, info); }
    else if (seen.spout) { const info = seen.spout.kit ? 'The tap of the trough: a hose from a well goes on it' : 'The tap of the well: a hose goes on it'; tell((items.room('iron') ? '<b>E</b> Take the tap off ' : '') + (last ? drop + ' ' : '') + `<span class="info">${info}</span>`, items.room('iron') ? 'Take off' : null, hook, info); }
    else if (seen.bare) { const info = 'Shows what is in the tank'; tell(`<b>E</b> Put the screen on the ${seen.bare.model.name} ${drop} <span class="info">${info}</span>`, 'Put on', hook, info); }
    else if (seen.gauge) { const info = `${capital(seen.gauge.model.name)}: ${seen.gauge.liquidText}`; tell((items.room('screen') ? '<b>E</b> Take the screen off ' : '') + (last ? drop + ' ' : '') + `<span class="info">${info}</span>`, items.room('screen') ? 'Take off' : null, hook, info); }
    else if (seen.grate) { const { s } = seen.grate, kind = items.has(isBulk), can = silos.fits(s, kind), info = `${can ? '' : silos.refusal(s) + '. '}Silo: ${s.n ? some(s.n, s.kind) : 'empty'}`; tell(`${can ? `<b>E</b> Put the ${many(kind)} into the silo ` : ''}${drop} <span class="info">${info}</span>`, can ? 'Put in' : null, hook, info); }
    else if (seen.slot) { const info = 'Shows what is in the silo'; tell(`<b>E</b> Put the screen on the silo ${drop} <span class="info">${info}</span>`, 'Put on', hook, info); }
    else if (seen.display) { const { n, kind } = seen.display.s, info = n ? `Silo: ${some(n, kind)}, room for ${FULL}` : 'The silo is empty'; tell((items.room('screen') ? '<b>E</b> Take the screen off ' : '') + (last ? drop + ' ' : '') + `<span class="info">${info}</span>`, items.room('screen') ? 'Take off' : null, hook, info); }
    else if (seen.pane) { const info = `${nameOfPart(seen.pane)} without glass`; tell(`<b>Click</b> Put the glass in the window ${drop} <span class="info">${info}</span>`, 'Put in', hook, info); }
    else if (pitch) { const info = pitch.mat ? capital(nameOf(items.next)) : 'Asphalt goes on stone foundations and stone floors'; tell(`${pitch.mat ? '<b>Click</b> Lay asphalt ' : ''}${drop} <span class="info">${info}</span>`, pitch.mat ? 'Lay asphalt' : null, hook, info); }
    else if (thing && items.needs(thing.kind) && (cargo ? cargo.cart.load.includes(thing) : top ? top.table.load.includes(thing) : items.target === thing)) tell(`<b>E</b> ${lifting(thing.kind)} the ${nameOf(thing.kind)} ` + (last ? drop : ''), isGun(items.held[items.needs(thing.kind)]) ? 'Load' : 'Fill', hook);
    else if (taps) { const info = capital(nameOf(thing.kind)); tell(`<b>Click</b> Fill the canister ${last ? drop + ' ' : ''}<span class="info">${info}</span>`, 'Fill', hook, info); }
    else if (here) {
      const verb = hk === trailers ? tows : hk === trucks ? here.misses ? null : 'Drive' : here.big ? here.horse ? 'Drive' : null : 'Pull', name = hk.nameOf(here), wait = here.big && !here.horse ? horses.list.some(h => h.to === here) ? '. The horse is on its way' : horses.list.some(h => !h.cart) ? '. It needs a horse, ride one up to it' : '. It needs a horse from the market' : '', loose = here.big && here.horse && !cargo && !last;
      const left = (here.misses ? `The ${name} has no ${here.without}` : last && shafts && verb && !dons ? `Empty your hands to ${verb.toLowerCase()} the ${name}` : here.riders?.length ? `${capital(name)}: ${here.riders.map(v => v.model.name).join(', ')}` : here.model?.vessel ? `${capital(name)}: ${here.liquidText}${here.kind === 'sprayer' && !here.liquid.n ? `. It takes ${here.model.vessel.takes.join(' or ')}, through a hose or from a barrel` : ''}` : here.load.length ? name[0].toUpperCase() + name.slice(1) + ': ' + what(here.load) : (here.kind === 'loader' || here.kind === 'claw' || here.kind === 'cultivator' && !tows || here.kind in HEADERS) && hk === trailers ? `${capital(name)}. ${here.model.from}` : drill ? seedText(here) + (tows || here.seeds.n ? '' : `. ${here.model.from}`) : here.berth ? `Trailer home. ${here.berth.hired ? `${here.berth.hired.name} lives here` : 'Nobody lives here'}` : here.model?.cradle ? here.bears ? `Header trailer: ${HEADERS[here.bears.kind].name}` : 'The header trailer is empty' : here.model?.shelves ? `Header rack: ${here.stack.filter(Boolean).map(s => HEADERS[s.kind].name).join(', ') || 'empty. A forklift puts headers on it'}` : here.bears ? `Forklift with a ${HEADERS[here.bears.kind].name}` : here.model?.reaps ? `Harvester. ${harvesters.text(here)}` : wheeled(hk) && here.model && !here.bed ? here.model.name.replace(/^./, l => l.toUpperCase()) : `The ${name} is empty`) + (hk === trucks ? `. ${trucks.tankText(here)}` : '') + wait, off = cargo && !seen.loaded && the(cargo.it), fed = drill && items.has(isSeed), unfed = fed && seeders.refusal(drill, fed, many), note = seen.loaded ? LOADED : unfed || left, feeds = fed && !unfed, outs = drill && unstocks(drill);
      tell((off ? `<b>E</b> Pick up the ${off} ` : '') + (feeds ? `<b>Click</b> Put the ${items.box ? many(fed) : nameOf(fed)} in ` : '') + (outs ? `<b>E</b> Take ${outs === 'crate' ? 'the' : 'one of the'} ${many(drill.seeds.kind)} out ` : '') + (taken ? `<b>Click</b> ${taken} ` : fills || jug ? '<b>Click</b> Fill it up ' : '') + (!verb || last && hk !== trailers ? '' : `<b>${hk === trailers ? 'Q' : cargo || seat ? 'F' : 'E'}</b> ${verb} `) + (loose ? '<b>E</b> Take the horse off ' : here.berth && lets(here) ? '<b>E</b> Offer it to a worker ' : '') + (last ? drop + ' ' : '') + `<span class="info">${note}</span>` + raze, feeds ? 'Put in' : outs ? 'Take out' : taken ? taken.replace('Fill the ', 'Fill ') : fills || jug ? 'Fill up' : off ? 'Pick up' : here.berth && lets(here) ? 'Offer it' : last || cargo ? null : verb, loose ? 'Take off' : cargo || last ? hook : null, note);
    }
    else if (seen.horse && !table) { const { to } = seen.horse; const h = seen.horse, eats = !to && h.hungry && items.has(carrots), treats = !to && items.has(treat) && breeds(horses, h), info = to ? 'The horse is on its way to the cart' : lacks(horses, h) || news(horses, h, minutes) || (treats || !breeds(horses, h) ? '' : LIKES); tell((eats ? '<b>Click</b> Feed it a carrot ' : treats ? '<b>Click</b> Feed it berries, for a foal ' : '') + (to ? '' : '<b>F</b> Ride the horse ') + (last ? drop + ' ' : '') + (info && `<span class="info">${info}</span>`), to ? null : eats || treats ? 'Feed' : 'Ride', hook, info || undefined); }
    else if (seen.wolf && !table && !thing) { const s = seen.wolf, left = WOLF.tame - (wolves.trust.get(s.herd.key) ?? 0), info = s.tame ? s.comes ? 'Your wolf' : 'Your wolf, on guard' : `It wants ${left} bone${left > 1 ? 's' : ''}`; tell((s.tame ? `<b>E</b> ${s.comes ? 'Stay here' : 'Come along'} ` : '<b>Click</b> Give it a bone ') + (last ? drop + ' ' : '') + `<span class="info">${info}</span>`, s.tame ? s.comes ? 'Stay' : 'Come' : 'Give', hook, info); }
    else if (wild && !table && !thing) tell(`<b>Click</b> ${sly ? 'Hit the fox' : grim ? 'Hit the bear' : gray ? 'Hit the wolf' : 'Hit it for meat'} ` + (last ? drop : ''), 'Hit', hook);
    else if (seen.sheep && !table && !thing) {
      const s = seen.sheep, cut = woolly && items.holds('shears') && sheep.ready(s), does = s.comes ? 'Stay here' : 'Come along', feeds = s.hungry && items.has(feed) || again, about = baby ? `${capital(kin.cub)}, grown up in ${kin.growsIn(s)} h${s.hungry ? `. Sooner with ${hen ? 'corn' : pig ? 'a potato' : foal ? 'a carrot' : 'wheat'}` : ''}` : pig ? (s.hungry && !feeds ? 'It is hungry. It eats a potato a day. ' : '') + pigs.story(s) : hen ? s.hungry ? feeds ? '' : 'It is hungry. With corn it lays an egg' : chickens.story(s) : s.hungry ? feeds ? '' : 'It is hungry. With wheat its wool grows back' : sheep.ready(s) ? cut ? '' : 'Its wool can be cut with shears' : `Wool again in ${sheep.hours(s)} h`, info = isThirsty(kin, s) ? lacks(kin, s) : [s.keen ? '' : about, foal ? '' : news(kin, s, minutes) || (again || !breeds(kin, s) ? '' : LIKES)].filter(Boolean).join('. ');
      tell((hunts ? gun && loads ? `<b>Click</b> Put the magazine in <b>E</b> ${does} ` : `<b>${gun && !isBoth(items.held[gun]) ? 'Click' : 'Hold click'}</b> Shoot it${baby ? '' : ' for meat'} <b>E</b> ${does} ` : stabs ? `<b>Click</b> Hit it${baby ? '' : ' for meat'} <b>E</b> ${does} ` : feeds ? `<b>Click</b> Feed it ${again ? 'berries' : hen ? 'corn' : pig ? (k => isMass(k) ? nameOf(k) : a(k))(inHand(swill) ?? items.box?.kind ?? 'potato') : foal ? 'a carrot' : 'wheat'}${again ? `, for a ${kin.cub}` : ''} <b>E</b> ${does} ` : cut ? `<b>Click</b> Cut the wool <b>E</b> ${does} ` : `<b>E</b> ${does} `) + (last ? drop + ' ' : '') + (info && `<span class="info">${info}</span>`), hunts ? gun && loads && magFor(gun) ? 'Load' : 'Shoot' : stabs ? 'Hit' : feeds ? 'Feed' : cut ? 'Cut wool' : s.comes ? 'Stay' : 'Come', hook, info || undefined);
    }
    else if (fire && fires.ready(fire)) tell('<b>E</b> Light the fire <b>X</b> Remove', 'Light', hook);
    else if (fire) {
      const left = fire.lit ? 'Burns until ' + timeText(minutes + fire.fuel) : `Campfire: ${fire.stones} of ${NEEDS.stone} stones, ${Math.min(NEEDS.stick, fires.sticks(fire))} of ${NEEDS.stick} sticks`;
      tell((give ? `<b>E</b> Add the ${nameOf(give)} ` : room ? `<b>E</b> Pick up the ${next} ` : '') + `<span class="info">${left}</span>` + (fire.lit ? '' : ' <b>X</b> Remove'), give ? 'Add' : room ? 'Pick up' : null, hook, left);
    } else if (ready && rack) {
      const left = `${capital(racks.nameOf(rack))}: ` + (rack.load.length ? racks.tools(rack) : 'empty');
      tell((tool ? `<b>E</b> Take the ${the(tool.it)} ` : hangs ? `<b>E</b> ${rack.fuel || rack.spare ? 'Put the' : 'Hang up the'} ${last} ${rack.fuel || rack.spare ? 'on the rack ' : ''}` : '') + (seat && !last ? `<b>F</b> ${kitOf(seat) === carts && !seat.big ? 'Pull' : 'Drive'} ` : '') + `<span class="info">${left}</span>` + raze, work, hook, left);
    } else if (door) tell(`<b>E</b> ${gate?.model.gate.ramp ? door.open ? 'Raise' : 'Lower' : door.open ? 'Close' : 'Open'} the ${gate ? gate.model.gate.ramp ? 'ramp' : 'tailgate' : hatch ? HOODS[hatch.owner.kind].name : door.type !== 'leaf' ? 'gate' : 'door'} ` + (last ? drop : seat?.misses ? `<span class="info">The ${seat.model.name} has no ${seat.without}</span>` : seat ? '<b>F</b> Drive ' : '') + raze, gate?.model.gate.ramp ? door.open ? 'Raise' : 'Lower' : door.open ? 'Close' : 'Open', hook);
    else if (ready && hall) { const old = !!goal && halls.isOld(hall); tell((old ? '<b>E</b> Rebuild with open sides ' : `<span class="info">${hall.plan.name}</span>`) + raze, old ? 'Rebuild' : null, hook, old ? 'Rebuild with open sides' : hall.plan.name); }
    else if (ready && seen.part) tell(`<span class="info">${nameOfPart(table)}</span>${raze}`, null, hook, nameOfPart(table));
    else if (ready && seen.shelter) tell((canSleep() ? '<b>E</b> Sleep until morning' : `<span class="info">${LATER}</span>`) + raze, canSleep() ? 'Sleep' : null, hook, canSleep() ? undefined : LATER);
    else if (ready && seen.power) { const left = power.left(table), pours = motor && (fills || jug), turn = table.plan.light && !give && (table.plan.post || power.ends(table).length) ? table.off ? 'Turn on' : 'Turn off' : null; tell((turn ? `<b>E</b> ${turn} ` : '') + (pours ? '<b>Click</b> Fill it up ' : '') + (give ? `<b>E</b> Put the ${nameOf(give)} in ` : last ? drop + ' ' : '') + `<span class="info">${left}</span>` + raze, pours ? 'Fill up' : turn ?? work, hook, left); }
    else if (ready && oven) { const left = furnaces.left(oven); tell((top ? `<b>E</b> Pick up the ${the(top.it)} ` : give ? `<b>E</b> Put the ${nameOf(give)} ${give in MELTS ? 'on top' : 'in the fire'} ` : '') + (last && (top || !give) ? drop + ' ' : '') + `<span class="info">${left}</span>` + raze, work, hook, left); }
    else if (ready && pit) {
      const left = pit.stock ? `${MINES[pit.kind].what} in the ${rockOf(pit.kind)}: ${pit.stock} of ${mines.most(pit)}${pit.belt ? belts.full(pit.belt) ? '. The conveyor belt is full' : '. It goes onto the conveyor belt' : ''}` : `No ${MINES[pit.kind].what.toLowerCase()} left. ${restText(pit)}`, need = seen.ore && !pick ? `. You need a ${mineTool(pit.kind)}` : '';
      tell((pick && pit.stock ? `<b>Click</b> ${pit.kind === 'sand' ? 'Dig' : 'Mine'}${pit.blows ? ` (${pit.blows} of ${DIGS})` : ''} ` : '') + (last && !isTool(items.next) ? drop + ' ' : '') + `<span class="info">${left}${need}</span>` + raze, work, hook, left + need);
    }
    else if (ready && stall) {
      const list = goods(stall), all = worth(list), word = buys ? 'Buy' : 'Sell', left = buys ? 'The table for buying: seeds, animals and vehicles' : all ? `${list.filter(([, n]) => n).map(([kind, n]) => some(n, kind)).join(', ')} for ${euro(all)}` : 'The table for selling: put goods on it or on the parking area';
      tell((top ? `<b>E</b> Pick up the ${the(top.it)} <b>F</b> ${word} ` : `<b>E</b> ${word} `) + (last ? drop + ' ' : '') + `<span class="info">${left}</span>` + raze, work, hook, left);
    }
    else if (ready && works) {
      const { jobs } = works, left = jobs.length ? `Making ${a(jobs[0])}: ${factories.wait(works)} s${jobs.length > 1 ? `, ${jobs.length - 1} more after it` : ''}` : works.load.length ? 'On the workbench: ' + what(works.load) : 'Put iron bars, steel bars and planks on the workbench';
      tell((top ? `<b>E</b> Pick up the ${the(top.it)} <b>F</b> Make parts ` : lays ? `<b>E</b> Put the ${last} on it <b>F</b> Make parts ` : '<b>E</b> Make parts ') + `<span class="info">${left}</span>` + raze, work, hook, left);
    }
    else if (ready && kit === tables) {
      const all = tables.materials(table), left = all.length ? 'Materials: ' + all.slice(0, 5).map(([k, n]) => some(n, k)).join(', ') + (all.length > 5 ? ' and more' : '') : 'Put materials or two crates on the darker parts';
      tell((top ? `<b>E</b> Pick up the ${the(top.it)} <b>F</b> Craft ` : '<b>E</b> Craft ') + (last ? drop + ' ' : '') + `<span class="info">${left}</span>` + raze, work, hook, left);
    }
    else if (ready && bed) { let left = aboutBed(bed); const his = workers.of(bed), menu = his && !signed(his), sleeps = !his && canSleep(), gives = free(bed); if (!his && !sleeps) left += '. ' + LATER; tell((give ? `<b>E</b> Add the ${nameOf(give)} ` : menu ? '<b>E</b> Use the bed ' : sleeps ? '<b>E</b> Sleep until morning ' : '') + (gives ? '<b>F</b> Offer it to a worker ' : '') + (last ? drop + ' ' : '') + `<span class="info">${left}</span>` + raze, give ? 'Add' : menu ? 'Bed' : sleeps ? 'Sleep' : null, hook ?? (gives ? 'Offer' : null), left); }
    else if (ready && seen.diner) { const left = dinerText(seen.diner); tell((seen.diner.kind === 'kitchen' && seen.diner.plates ? '<b>E</b> Eat a plate ' : '') + (last ? drop + ' ' : '') + `<span class="info">${left}</span>` + raze, work, hook, left); }
    else if (ready && seen.desk) { const n = workers.list.length, due = workers.list.reduce((sum, w) => sum + (w.coming ? 0 : workers.due(w)), 0), left = (n ? `${n} ${n === 1 ? 'contract' : 'contracts'}` : 'No contracts yet') + (due ? `. You owe ${euro(due)}` : ''); tell('<b>E</b> Sit down ' + (last ? drop + ' ' : '') + `<span class="info">${left}</span>` + raze, work, hook, left); }
    else if (ready && silo) { const holds = belts.kindOf(silo), left = silo.n ? `Silo: ${some(silo.n, silo.kind)}, room for ${FULL}` : holds ? `The silo is empty. It is for ${many(holds)}` : silo.long ? 'The silo is empty. Tip a load onto its grate, or lay conveyors to its belt' : 'The silo is empty. Lay conveyors from a mine to it', at = silo.n && below(silo), about = left + (at ? '. Its red lever opens it' : ''); tell((silo.n && items.room(silo.kind) ? `<b>E</b> Take ${a1(silo.kind)} out ` : '') + (last ? drop + ' ' : '') + `<span class="info">${about}</span>` + raze, work, hook, about); }
    else if (ready && bunker) { const left = bunker.n ? `${bunker.pile ? 'Heap' : 'Bunker'}: ${some(bunker.n, bunker.kind)}${bunker.pile ? '' : `, room for ${HOLDS}`}` : 'The bunker is empty. Back a tipper up to its open side'; tell((boxes(bunker) ? `<b>E</b> Fill the crate with ${many(bunker.kind)} ` : bunker.n && items.room(bunker.kind) ? `<b>E</b> Take ${a1(bunker.kind)} out ` : '') + (last ? drop + ' ' : '') + `<span class="info">${left}</span>` + raze, work, hook, left); }
    else if (ready && seen.belt) { const left = belts.about(table, some); tell((last ? drop + ' ' : '') + `<span class="info">${left}</span>` + raze, null, hook, left); }
    else if (troughed || ready && trough) {
      const info = troughs.text(trough) + (trough.kind === 'water' && !trough.taps.length && items.has(k => k === 'hose') ? '. A hose needs a tap here. Bring an iron bar' : '');
      tell((fodder ? `<b>E</b> Put the ${items.box ? many(fodder) : nameOf(fodder)} in ` : pails ? '<b>Click</b> Pour the water in ' : '') + (empties ? '<b>E</b> Take a piece out ' : '') + (allots ? `<b>Click</b> ${trough.mine ? 'Let workers fill it' : 'Keep workers out'} ` : '') + (last ? drop + ' ' : '') + `<span class="info">${info}</span>` + raze, fodder ? 'Put in' : pails ? 'Pour in' : empties ? 'Take out' : null, allots && !last ? trough.mine ? 'Workers may fill' : 'Keep workers out' : hook, info);
    }
    else if (ready && well) tell((dips ? '<b>Click</b> Fill the watering can ' : scoops ? '<b>Click</b> Fill the bucket ' : corks ? `<b>Click</b> Fill the bottle${['R', 'L'].filter(h => items.held[h] === 'bottle').length + (bag.on ? (bag.packs[bag.id] ?? []).filter(s => s.kind === 'bottle').length : 0) > 1 ? 's' : ''} ` : '') + '<b>E</b> Drink the water ' + (last ? drop : '') + raze + (items.has(k => k === 'hose') && !well.taps.length ? ' <span class="info">A hose needs a tap here. Bring an iron bar</span>' : ''), dips || scoops || corks ? 'Fill' : 'Drink', hook, items.has(k => k === 'hose') && !well.taps.length ? 'A hose needs a tap here. Bring an iron bar' : undefined);
    else if (ready && !seen.site) {
      const { job } = table, { name } = sawmills.chosen(table), left = (job ? `${SAWN.find(r => r.makes === job.makes).name.replace(/^./, l => l.toUpperCase())}: ${sawmills.left(table)} s to go` : `Place a log to make ${name}`) + (job && job.makes !== table.makes ? `, then ${name}` : '');
      tell((feeds ? `<b>E</b> Put the log on, hold to saw it into ${name} <b>F</b> Planks or sticks` : job ? `<b>Hold E</b> Turn the crank <b>F</b> Planks or sticks <span class="info">${left}</span>` : `<b>E</b> Planks or sticks <span class="info">${left}</span>`) + raze, work, hook, feeds ? undefined : left);
    }
    else if (table) {
      const left = seen.power ? power.left(table) : hall ? halls.left(hall) : oven ? furnaces.left(oven) : works ? factories.left(works) : rack ? racks.left(rack) : stall ? markets.left(stall) : pit ? mines.left(pit) : seen.part ? houses.left(table) : well ? wells.left(well) : trough ? troughs.left(trough) : seen.tower ? tower.left(table) : silo ? silos.left(silo) : bunker ? bunkers.left(bunker) : seen.belt ? belts.left(table) : bed ? beds.left(bed) : seen.diner ? diners.left(table) : seen.desk ? desks.left(table) : seen.site ? items.next === 'turbo' && kit === trucks && table.done ? table.motorless ? 'A turbo goes on an engine. Put one in first' : 'The turbo makes the engine stronger' : kit.left(table) : seen.mill ? `Sawmill: ${table.log} of ${SAWMILL.log} logs, ${table.stick} of ${SAWMILL.stick} sticks, ${table.stone} of ${SAWMILL.stone} stones` : seen.shelter ? `Shelter: ${table.log} of ${SHELTER.log} logs, ${table.stick} of ${SHELTER.stick} sticks` : `Crafting table: ${table.stick} of ${TABLE.stick} sticks, ${table.stone} of ${TABLE.stone} stones`;
      tell((give ? `<b>E</b> Add the ${nameOf(give)} ` : room ? `<b>E</b> Pick up the ${next} ` : '') + `<span class="info">${left}</span>` + (ready || seen.tower ? '' : ' <b>X</b> Remove'), give ? 'Add' : room ? 'Pick up' : null, hook, left);
    } else if (plot) {
      const left = planting.isYoung(plot) ? `${SEEDS[planting.kindOf(plot)]}: ${Math.floor(planting.growth(plot) * 100)}% grown${plot.wet === undefined ? '' : ', watered'}` : deeper ? `Hole: ${plot.deep} of ${DEPTH} digs` : seed ? 'The hole is ready' : 'The hole is ready for a sapling from the market';
      tell((seed ? '<b>E</b> Plant the sapling ' : pours ? '<b>Click</b> Water it ' : empty ? 'The watering can is empty ' : '') + (pours ? '' : digs ? `<b>Click</b> ${deeper ? 'Dig deeper' : planting.isYoung(plot) ? 'Dig up the sapling' : 'Fill the hole'} ` : shrub ? '<b>Click</b> Chop it away ' : '') + `<span class="info">${left}</span>`, work, hook, left);
    } else if (field) {
      const root = isRoot(field.crop), next = cropOf(inHand(isSeed)) ?? field.crop, left = reaps ? `The ${many(field.crop)} ${root ? 'are' : 'is'} ripe` : fields.sown(field) ? `${capital(many(field.crop))}${field.wet === null ? '' : ', watered'}: ripe in ${fields.hours(field)} h` : sows ? '' : boxed ? FROM_CRATE : field.spent ? 'Loosen it with a hoe before you sow again' : 'Field: ready for seeds, a carrot or a potato';
      tell((reaps ? `<b>Click</b> ${root ? 'Dig up' : 'Cut'} the ${many(field.crop)} ` : sows ? `<b>Click</b> ${isRoot(next) ? 'Plant the' : 'Sow'} ${next} ` : pours ? '<b>Click</b> Water it ' : empty ? 'The watering can is empty ' : '') + (soil && !sows && !pours && !reaps ? '<b>Click</b> Dig the field away ' : '') + (last && !soil ? drop + ' ' : '') + (left && `<span class="info">${left}</span>`), reaps ? root ? 'Dig up' : 'Cut' : sows ? isRoot(next) ? 'Plant' : 'Sow' : pours || empty ? 'Water' : soil ? 'Dig' : null, hook, left || undefined);
    } else if (hoes && !(target && room)) tell((hoes.problem ? `<span class="info">${hoes.problem}</span>` : hoes.again ? '<b>Click</b> Loosen the field again' : '<b>Click</b> Make a field') + (heldFor < 6 ? ' ' + drop : ''), hoes.problem ? null : 'Hoe', hook, hoes.problem ?? undefined);
    else if (room && seen.loaded) tell(`<span class="info">${LOADED}</span>`, null, hook, LOADED);
    else if (room && items.target.laid !== undefined) { const left = `It hatches in ${stretch(items.target.laid + HATCHES - minutes)} if nobody picks it up`; tell(`<b>E</b> Pick up the egg <span class="info">${left}</span>`, 'Pick up', hook, left); }
    else if (room) tell(`<b>E</b> Pick up the ${next}` + (wood ? ' <b>Click</b> Chop' : hoes ? ' <b>Click</b> Loosen the field again' : digs ? ' <b>Click</b> Dig a hole' : ''), 'Pick up', hook);
    else if (shroom) tell('<b>E</b> Pick the mushrooms ' + (wood ? '<b>Click</b> Cut a log ' : '') + (last ? drop : ''), 'Pick', hook);
    else if (wood && isBoth(items.target?.kind)) tell(`<b>Click</b> Chop <span class="info">${both}</span>`, 'Chop', hook, both);
    else if (wood) tell(`<b>Click</b> ${wood.tree ? 'Chop down the tree' : wood.stump ? 'Chop away the stump' : wood.d?.branches ? 'Cut off the branches' : 'Cut a log'}`, 'Chop', hook);
    else if (bush) tell((ripe ? '<b>E</b> Pick the berries ' : '') + (shrub ? '<b>Click</b> Chop away the bush' : ''), ripe ? 'Pick' : 'Chop', hook);
    else if (soil && !target) tell((soil.problem ? `<span class="info">${soil.problem}</span>` : '<b>Click</b> Dig a hole') + (heldFor < 6 ? ' ' + drop + build : ''), digs ? 'Dig' : null, hook, soil.problem ?? undefined);
    else if (isBoth(items.target?.kind) && !items.heavy) tell(`<span>${both}</span> ${drop}`, null, hook, both);
    else if (dons && !bag.on) tell(drop, target ? null : 'Put on', hook);
    else if (meal in MEALS) tell(`<b>Click</b> Eat the ${DISH[meal]} ` + drop, target ? null : 'Eat', hook);
    else if (gulp) tell('<b>Click</b> Drink the bottle ' + drop, target ? null : 'Drink', hook);
    else if (cures) tell('<b>Click</b> Take the medicine ' + drop, target ? null : 'Take', hook);
    else if (inHand(k => k === 'mushroom')) tell(drop + ` <span class="info">${RECIPES.find(r => r.makes === 'medicine').from.mushroom} mushrooms make a medicine at the crafting table</span>`, null, hook);
    else if (items.holds('laptop') && !aims) tell('<b>Click</b> Open the laptop ' + drop, target ? null : 'Open', hook);
    else if (items.holds('myphone') && !aims) tell(torchOn ? '<b>T</b> Phone screen, to turn the light off ' : `<b>Click</b> Use your phone ${ownPhone ? '' : '<b>T</b> Put it in your pocket '}` + drop, target ? null : 'Open', hook);
    else if (items.holds('smartphone') && !aims && (!ownPhone || heldFor < 6)) tell((ownPhone ? '' : '<b>T</b> Make it your phone ') + drop, null, hook);
    else tell(next ? `<span>Both hands are full</span> ${drop}${build}` : heldFor < 6 && last ? (aims && gun ? loads ? magFor(gun) ? '<b>Click</b> Put the magazine in ' : '' : `<b>${isBoth(items.held[gun]) ? 'Hold click' : 'Click'}</b> Shoot ` : aims && hasArrow() ? '<b>Hold click</b> Shoot ' : '') + drop + build : null, aims && gun ? loads && magFor(gun) ? 'Load' : 'Shoot' : aims && !next && hasArrow() ? 'Shoot' : items.holds('sword') && !next ? 'Swing' : null, hook);
  }

  /** Passing out: what was held stays there, and the player wakes up the next morning by the fire lit last, or where the game began. */
  let out = 0, asleep = null, black = 0;      // black: for how long the dark screen has been up
  // The player can go to sleep once no worker works any more, overtime included.
  const WAKE = 7 * 60, canSleep = () => { const m = minutes % 1440; return m >= LATE || m < 6 * 60; };
  function sleep(shelter) {
    if (beds.list.includes(shelter)) shelter.kept = true;      // this one is the player's
    asleep = shelter; out = 3.2; black = 0; input.note('sleep', minutes); const where = beds.list.includes(shelter) ? 'bed' : 'shelter'; $('faint-why').textContent = 'Good night'; $('faint-where').textContent = `You sleep in your ${where} until morning`; $('faint').classList.remove('off');
  }
  /** Passes the night: hunger, thirst and campfires all go on. */
  function sleepOver() {
    const today = Math.floor(minutes / 1440) * 1440 + WAKE, then = today > minutes ? today : today + 1440; asleep = null;
    while (minutes < then && needs.health) {
      const passed = Math.min(10, then - minutes);
      needs.update(passed / 60); fires.update(passed, 0, time, player.pos); minutes += passed;
    }
    if (!needs.health) return passOut();
    $('faint').classList.add('off'); workers.wake(); say('Good morning'); input.note('woke', minutes); save(true);
  }
  const ENDS = { thirst: 'You collapsed from thirst', hunger: 'You collapsed from hunger' };
  function passOut() {
    if (truck?.driver) { truck.speed = 0; leave(); }
    standUp(); if (carts.pulled) letGo(); if (horses.ridden) getDown();
    const under = bedUnder(player.pos.x, player.pos.z, player.pos.y), on = under && (under.cart ?? under);      // on a loading area things stay there
    while (items.last) { if (on && kitOf(on).fits(on, items.next)) kitOf(on).put(on, items.pass(kitOf(on).stow(on, items.next))); else items.drop(player.pos, player.facing); }
    player.hold(items.inHands); $('faint-why').textContent = needs.sore ? needs.by : ENDS[needs.cause] ?? 'You passed out';
    $('faint-where').textContent = ownBed() ? 'You wake up at your bed the next morning' : shelters.list.some(s => shelters.done(s)) ? 'You wake up at your shelter the next morning' : fires.home ? 'You wake up by your campfire the next morning' : 'You wake up where you began, the next morning';
    $('faint').classList.remove('off'); out = 4; black = 0;
  }
  /** The bed the player wakes up at: the last finished one that no worker sleeps in. */
  function ownBed() { return beds.list.findLast(b => beds.done(b) && !b.hired) ?? null; }
  function wakeUp() {
    const next = Math.floor(minutes / 1440) * 1440 + MORNING, then = next > minutes ? next : next + 1440, mine = ownBed(), roof = mine ? null : shelters.list.findLast(s => shelters.done(s)), at = mine ? workers.bedside(mine) : roof ? shelters.door(roof) : fires.home ?? born;
    const free = (x, z) => !obstaclesNear(x, z).some(o => Math.hypot(o.x - x, o.z - z) < o.r + 0.4);
    let x = at.x, z = at.z;
    for (let i = 0; i < 12 && !mine && !free(x, z); i++) { x = at.x + Math.sin(i * 0.52) * 1.7; z = at.z + Math.cos(i * 0.52) * 1.7; }
    fires.update(then - minutes, 0, time, player.pos); minutes = then; workers.wake(); needs.revive();
    player.stand(x, z, mine ? mine.turn : roof ? roof.turn : fires.home ? Math.atan2(at.x - x, at.z - z) : Math.PI); view.yaw = player.facing + Math.PI; aim.copy(player.pos).y += 1.45;
    $('faint').classList.add('off');
  }

  /** Turns the start menu's shot until no tree stands in it. */
  let turned = null;
  function menuTurn() {
    const { x, z } = player.pos;
    if (turned?.x === x && turned.z === z) return turned.by;
    const list = obstaclesNear(x, z), open = by => [1.2, 2, 2.8, 3.6, 4.2].every(d => { const a = player.facing + 0.55 + by, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; return !list.some(o => o.top > 0.8 && Math.hypot(o.x - px, o.z - pz) < o.r + 0.75); });
    turned = { x, z, by: [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1].find(open) ?? 0 };
    return turned.by;
  }

  /** How far back the camera can go before a tree gets in the way. */
  function openView(want) {
    const dx = (eye.x - aim.x) / want, dy = (eye.y - aim.y) / want, dz = (eye.z - aim.z) / want;
    const trees = obstaclesNear(aim.x, aim.z).filter(o => o.crown && Math.hypot(o.x - aim.x, o.z - aim.z) < want + o.wide);
    if (!trees.length) return want;
    for (let t = 0.5; t < want; t += 0.12) {
      const x = aim.x + dx * t, y = aim.y + dy * t, z = aim.z + dz * t;
      for (const o of trees) { const high = y > o.crown - 0.2; if (Math.hypot(o.x - x, o.z - z) < (high ? o.wide : o.r + 0.16)) return Math.max(1.1, t - 0.2); }
    }
    return want;
  }

  /** Everything stands on what is under it now. The ground changes: a foundation may be finished around a thing, and a loaded game puts its houses up after the rest. */
  /** A raised yard comes or goes: what lies and stands there goes up or down with it. */
  function level(come, gone) {
    for (const [pads, by] of [[gone, -1], [come, 1]]) for (const p of pads) {
      if (by < 0) for (const it of items.loose) if (onPad(p, it.x, it.z)) it.y -= p.high;
      if (onPad(p, player.pos.x, player.pos.z) && (by < 0 ? player.pos.y >= p.high - 0.01 : player.pos.y < p.high)) player.pos.y += by * p.high;
    }
    items.raise(); unbury(); for (const t of [...trucks.list, ...trailers.list]) t.place(0); seatAll(); for (const c of carts.list) carts.stand(c, 0);
  }
  halls.onLevel = level; level(halls.pads, []); regrid(items, halls, [trucks, trailers, carts], [tables, factories, markets]); workers.reset(minutes); workers.rename(items.loose); widen(player.pos);
  /** Crafting tables of older games get their new shape. who: where the player stands. */
  function widen(who) { items.put(...tables.reshape([...lying(), ...items.loose, who], houses.list.filter(p => (p.type === 'door' || p.type === 'swing') && !p.level)).map(o => ({ turn: 0, ...o, ...(isLong(o.kind) && items.pile(o.kind, o.x, o.z, 0, items.loose.filter(a => isLong(a.kind)))) }))); }
  function seat() { markets.seat(); for (const kit of [tables, fires, sawmills, shelters, mines, furnaces, factories, wells, troughs, silos, bunkers, beds, desks, diners, power]) for (const o of kit.list) { const y = o.y || groundAt(o.x, o.z); if (o.group.position.y !== y) o.group.position.y = y; } }

  /** Where something is after dt that follows behind another thing, which went evenly from was to is in that time. rate: how closely it follows. */
  const trails = (at, was, is, rate, dt) => { if (!(dt > 0)) return at; const f = Math.exp(-rate * dt); return is - (was - at) * f - (is - was) * (1 - f) / (rate * dt); };
  const trod = player.pos.clone();      // where the player was in the last frame
  /** real: seconds on the player's own clock. On a slow machine dt is cut short, but the time of day must not lag. */
  function update(dt, real = dt) {
    if (paused) return;
    if (map.open) { map.draw(real, input.move()); return; }
    let went = dt;      // for how long whatever is driven went on in this frame
    time += dt; if (input.active && !out) minutes += real;   // the clock waits for Play
    if (!truck?.driver) truck = trucks.nearest(player.pos)?.cart ?? null;
    showClock();
    if (input.takeView()) { input.note('view'); switchView(); } showView(); wantsTow = input.takeTow();
    input.push(real); const first = settings.firstPerson, turn = LOOK * settings.sensitivity;   // radians per pixel of mouse movement
    if (input.locked) { const far = Math.hypot(input.lookX, input.lookY) * turn, most = real > 0.12 ? 0.35 : Math.max(0.6, real * 25); if (far > most) { input.lookX *= most / far; input.lookY *= most / far; } }      // no hand turns faster than this, and after a hitch the view doesn't leap by all that the mouse did meanwhile
    if (Math.hypot(input.lookX, input.lookY) * turn > 0.35) input.note('turn', input.lookX, input.lookY, real, input.most?.step ?? 0, input.most?.gap ?? 0, input.most?.n ?? 0); input.most = null;
    view.yaw -= input.lookX * turn;
    view.pitch = Math.min(first ? 1.4 : 1.25, Math.max(first ? -1.4 : -0.9, view.pitch + input.lookY * turn * (settings.invert ? -1 : 1)));
    if (input.zoom && builder.mode === 'menu') builder.mark(builder.chosen + input.zoom);
    else if (input.zoom && builder.mode === 'place') builder.turnBy(Math.sign(input.zoom));
    else if (input.zoom && ghost) twist += input.zoom * Math.PI / (isSnap(ghost.kind) || ghost.kind === 'beam' ? 2 : 12);
    else if (input.zoom && !first) {
      if (truck?.driver) view.driveZoom = Math.min(18, Math.max(6, view.driveZoom * (1 + input.zoom * 0.09)));
      else view.zoom = Math.min(11, Math.max(2.4, view.zoom * (1 + input.zoom * 0.09)));
    }
    view.still = input.lookX || input.lookY ? 0 : view.still + dt;
    input.lookX = input.lookY = input.zoom = 0;
    if (out) { black += real; out = Math.max(0, out - real); if (!out) { black = 0; if (asleep) sleepOver(); else wakeUp(); } }      // by the real clock: slow frames must not make the night longer
    bankStep(); phoneStep(dt); const still = lap.open || cell.open && !phoneSeat || !!ghost && !truck?.driver && !carts.pulled && !horses.ridden;      // still: the player stands while the ghost of a held thing shows
    const m = input.active && !out && !still ? input.move() : { x: 0, y: 0, run: false }, s = Math.sin(view.yaw), c = Math.cos(view.yaw);
    wish.set(m.x * c - m.y * s, 0, -m.x * s - m.y * c);
    if (cranking) crank(dt, m);
    const usedPhone = cell.open && input.takeUse(); if (usedPhone) closePhone();      // E puts it back
    const wantsUse = !usedPhone && input.takeUse() && !out, jump = input.takeJump() && !out && !still && !levered, driving = !!truck?.driver, exits = coarse ? wantsUse : !!(driving || carts.pulled || horses.ridden) && input.takeHitch() && !out; let usedUp = driving;      // exits: F, or the first button on a phone, on something that is ridden, driven or pulled. usedUp: this press of E has already done something
    const upOn = !!(driving || carts.pulled?.big || horses.ridden) && input.active && !out, mySwig = upOn ? flaskOn() : null; sips = upOn;
    if (mySwig && (coarse ? input.takePack() : wantsUse && !(horses.ridden && horses.handy()))) emptyFlask(mySwig);
    else if (wantsUse && !coarse) { if (driving) say('Press F to get out'); else if (carts.pulled || horses.ridden) pullTime = rideTime = 4; }      // for whoever is used to E: the keys show again
    // C goes down and up again. Jumping stands up, and so does running, once Shift is pressed anew.
    const ducks = input.takeDuck(), upright = driving || !!carts.pulled || !!horses.ridden || !!desk || !!cranking || !!out, rose = jump && player.sneaks; if (upright) player.sneaks = false; else if (ducks && input.active) { player.sneaks = !player.sneaks; hurried = m.run; } if (!m.run) hurried = false;
    if (rose || !coarse && player.sneaks && m.run && !hurried && (m.x || m.y)) player.sneaks = false; if (driving || horses.ridden || desk) player.low = 0; $('duck').setAttribute('aria-pressed', player.sneaks);
    if (driving) {
      driveTime += dt;
      const before = truck.heading;
      const busy = !!truck.task, had = truck.fuel, first = truck.tankOrder[0], ran = truck.litresIn[first] > 0;      // busy: the fork is at work
      // On a long frame it still drives as far as it should, in two steps, else it seems to hang for a moment.
      went = Math.max(dt, Math.min(real, 0.1)); const parts = went > 0.05 ? 2 : 1, halt = busy || input.braking() && !laying();
      for (let i = 0; i < parts; i++) truck.update(went / parts, busy ? 0 : Math.max(-1, Math.min(1, m.y * 1.42)), busy ? 0 : Math.max(-1, Math.min(1, m.x * 1.42)), halt);
      { const low = truck.tankful * 0.15; if (ran && !truck.litresIn[first] && truck.fuel) say(`The left tank is empty. The right one still has ${Math.ceil(truck.fuel)} L`); else if (!truck.fuel && (had > 0 || !busy && Math.abs(m.y) > 0.1 && Math.abs(truck.speed) < 0.3)) say('The tank is empty. Get out and fill it with a canister or a hose'); else if (had > low && truck.fuel <= low) say('The fuel runs low. Fill the tank with a canister or a hose'); }
      player.pos.copy(truck.pos); player.sit(dt, truck.steer * Math.sign(truck.model.base), truck.model.legs, truck.wheel);
      if (exits) truck.stopping = true;                       // brakes first when still rolling
      if (truck.stopping && Math.abs(truck.speed) < 0.3) leave();
      else if (first) view.yaw += truck.heading - before;        // looking around from the seat, the view turns with the truck
      // The camera swings back behind the truck once the mouse has rested for a moment.
      else if (view.still > 1.2 && truck.speed > 1) {
        const d = before + Math.PI - view.yaw; view.yaw += trails(0, Math.atan2(Math.sin(d), Math.cos(d)), Math.atan2(Math.sin(d), Math.cos(d)) + truck.heading - before, 2.2, went);
      }
    } else {
      if (carts.pulled && exits) { if (carts.pulled.big) carts.pulled.stopping = true; else letGo(); usedUp = true; }      // the horse stops first
      if (carts.pulled?.stopping && Math.abs(carts.pulled.v) < 0.3) { letGo(); usedUp = true; }
      if (still && player.grounded) { const k = Math.exp(-20 * dt); player.vel.x *= k; player.vel.z *= k; }
      { const look = camera.getWorldDirection(head2), { y } = camera.position, t = look.y < -0.01 ? Math.min(20, (y - player.pos.y) / -look.y) : 20; player.gaze = settings.firstPerson ? -view.pitch : Math.atan2(y + look.y * t - player.pos.y - 1.35, Math.max(1, Math.hypot(camera.position.x + look.x * t - player.pos.x, camera.position.z + look.z * t - player.pos.z))); }      // where the crosshair is, seen from the chest
      if (desk?.it) atChair(dt); else if (horses.ridden) { rideTime += dt; astride(dt, horses.ride(dt, wish, m.run)); } else if (carts.pulled?.big) driveCart(dt, m); else if (carts.pulled) pullCart(dt, m); else player.update(dt, wish, m.run, jump && !cranking && !rose, first && input.active && !cranking ? view.yaw + Math.PI : undefined);
    }
    if (input.active && !out) {
      needs.update(real / 60);
      if (!needs.health) passOut();
    }
    if (input.active && !out) { sinceLocal += real; sinceCloud += real; if (sinceCloud > 60) save(true); else if (sinceLocal > 5) save(false); }
    needs.show(); bushes.update(minutes, player.pos); mushrooms.update(minutes, player.pos, trees.cut.size); utmost.update(truck?.driver ? truck.pos : player.pos);
    fires.update(input.active && !out ? real : 0, dt, time, player.pos);
    items.update(dt, player.pos, [...fires.list, ...tables.list, ...(builder.ghost ? [{ x: builder.at.x, z: builder.at.z, wide: 9 }] : []), ...(spot ? [spot.it] : []), ...shelters.clearings(), ...sawmills.clearings(), ...markets.clearings(), ...mines.clearings(), ...furnaces.clearings(), ...power.clearings(), ...factories.clearings(), ...wells.clearings(), ...troughs.clearings(), ...silos.clearings(), ...belts.clearings(player.pos), ...beds.clearings(), ...desks.clearings(), ...trucks.clearings(), ...trailers.clearings(), ...carts.clearings(), ...horses.clearings(), ...sheep.clearings(), ...chickens.clearings(), ...pigs.clearings(), ...foals.clearings(), ...planting.clearings(player.pos), ...trees.clearings(player.pos)].map(f => ({ x: f.x, z: f.z, wide: f.wide ?? 1.5 })).filter(f => Math.hypot(f.x - player.pos.x, f.z - player.pos.z) < 40).sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - a.wide - Math.hypot(b.x - player.pos.x, b.z - player.pos.z) + b.wide).slice(0, 9)); trees.update(dt); fields.update(dt, minutes, player.pos); planting.update(minutes, player.pos, scene.fog.far + 20); sawmills.update(dt, sawn, [...workers.cranked, ...(cranking?.there ? [cranking.mill] : [])]); houses.update(dt, workers.list.map(w => w.body), [...sheep.list, ...chickens.list, ...pigs.list, ...foals.list, ...horses.list.filter(h => !h.cart)]);
    const atTruck = !!truck?.driver; if (!atTruck) input.takePick();
    stopTipping(); levered = false; opened = null; if (pulling) { pulling = false; if (!cranking) player.crank = null; }
    const pipes = input.takePipes(), piped = atTruck && truck.model.reaps && coarse && input.active && !out && !chat.open; $('pipes').hidden = !piped; if (piped) for (const [id, key] of [['crop', 'grain'], ['seed', 'grist']]) $(id).setAttribute('aria-pressed', truck.spouts[key].open);
    if (horses.ridden) onHorse(wantsUse, exits); else if (atTruck) { const taps = input.takeBuild() && coarse, switches = input.takeChoice().remove || taps; builder.close(); stopPlacing(); $('build').hidden = true; hitching(jump, switches, pipes); } else if (carts.pulled) {
      input.takeHitch(); input.takeBuild(); input.takeChoice(); builder.close(); stopPlacing(); $('build').hidden = true; items.mark(null);
      const parking = markets.list.some(m => markets.done(m) && inYard(markets.yard(m), carts.pulled.x, carts.pulled.z));
      const { big } = carts.pulled, keys = big ? '<b>W S</b> Drive <b>A D</b> Steer <b>Shift</b> Faster <b>F</b> Get off' : '<b>W</b> Pull <b>S</b> Push back <b>F</b> Let go', sell = big ? 'Get off here to sell it at the market' : 'Let go here to sell it at the market';
      tell(input.active && !out && (parking || pullTime < 7 || Math.abs(carts.pulled.v) < 0.2) ? keys + (parking ? ` <span class="info">${sell}</span>` : '') : null, input.active && !out ? big ? 'Get off' : 'Let go' : null, null, parking ? sell : undefined);
    } else gather(dt, wantsUse && !usedUp);
    if (atTruck || carts.pulled || horses.ridden) { planting.show(null); fields.show(null); } if (atTruck || carts.pulled || horses.ridden || ghost || builder.mode || out) houses.mark(null);
    seat();
    barns.update(dt, minutes, truck?.driver ? truck.pos : player.pos); arrows.update(dt); guns.update(dt); owls.update(dt, minutes, truck?.driver ? truck.pos : player.pos, camera); deer.update(dt, minutes, heard()); foxes.update(dt, minutes, heard()); bears.update(dt, minutes, besideFire(spied())); wolves.update(dt, minutes, smelled()); for (const k in marks) marks[k].update(truck?.driver ? truck.pos : player.pos); warn(); brood(); carts.update(dt, player.pos, scene.fog.far + 20); horses.update(dt, player.pos, scene.fog.far + 20, minutes); foals.update(dt, minutes, truck?.driver ? truck.pos : player.pos, scene.fog.far + 20); sheep.update(dt, minutes, truck?.driver ? truck.pos : player.pos, scene.fog.far + 20); chickens.update(dt, minutes, truck?.driver ? truck.pos : player.pos, scene.fog.far + 20); pigs.update(dt, minutes, truck?.driver ? truck.pos : player.pos, scene.fog.far + 20); trucks.update(dt, player.pos, scene.fog.far + 20); { const at = truck?.driver ? truck.pos : player.pos; warehouses.update(dt, at); garages.update(dt, at); } forks.update(dt); loaders.update(dt, say); silos.sweep(dt, items); bunkers.gather(dt, items, (x, z) => mines.list.some(m => Math.hypot(m.x - x, m.z - z) < 3.2) && !mines.fronts({ x, z }) ? 'mine' : null); claws.update(dt); seeders.update(dt, say); sprayers.on = laying() && tipHeld() ? chosen : null; sprayers.update(dt, say); harvesters.update(dt, say); trailers.update(dt, player.pos, scene.fog.far + 20); factories.update(dt, time, player.pos, scene.fog.far + 20, forged); halls.update(dt, player.pos, scene.fog.far + 20); power.lamps.hour = minutes / 60 % 24; tower.update(dt, minutes, time, truck?.driver ? truck.pos : player.pos, scene.fog.far); power.update(dt, time, player.pos, scene.fog.far + 20); hoses.update(dt, player.pos, scene.fog.far + 20); racks.update(); wells.update(player.pos, scene.fog.far + 20); troughs.update(player.pos, scene.fog.far + 20); belts.update(dt + Math.max(0, minutes - beltsAt - dt * 2), player.pos, scene.fog.far + 20); beltsAt = minutes; silos.open(...opened ?? [null, null]); teaseBack(!truck?.driver && inHand(k => k === 'screen')); for (const kit of [wells, troughs]) kit.tease(!truck?.driver && inHand(k => k === 'iron') ? player.pos : null, socketAt); silos.tease(!truck?.driver && inHand(k => k === 'screen') ? player.pos : null, slotAt); silos.update(dt, player.pos, scene.fog.far + 20, below); bunkers.update(dt, player.pos, scene.fog.far + 20); beds.update(player.pos, scene.fog.far + 20); desks.update(player.pos, scene.fog.far + 20); diners.update(dt, player.pos, scene.fog.far + 20, workers.sorted); camera.getWorldDirection(sight); workers.update(dt, minutes, player.pos, scene.fog.far + 20, { x: player.pos.x, z: player.pos.z, dx: sight.x, dz: sight.z }); contracts.update(dt, player.pos, scene.fog.far + 20); markets.update(player.pos); mines.update(minutes); furnaces.update(minutes, dt, time, player.pos, scene.fog.far + 20);
    if (truck?.driver || carts.pulled || horses.ridden || desk || out) { input.takePack(); input.takeReload(); }      // not from there
    showPacks(); $('bag').hidden = !coarse || !bag.on && !items.holds('backpack') && !packAt || !input.active || !!out || !!truck?.driver || !!carts.pulled || !!horses.ridden || !!desk; if (coarse && sips && flaskOn()) $('bag').hidden = false; $('bag').setAttribute('aria-label', sips ? 'Drink a bottle of water' : 'Backpack'); $('bag').classList.toggle('flask', sips);
    const riding = !!truck?.driver; $('aim').hidden = !input.active || !!out || riding || !!carts.pulled || !!horses.ridden || builder.mode === 'menu';
    $('duck').hidden = $('jump').hidden = !coarse || !input.active || riding || !!carts.pulled || !!horses.ridden;

    // Follow camera: trails the player a little and never goes under the ground.
    // How far it stays behind goes by the speed alone and not by how long a frame took: else whatever is driven jumps to and fro in the picture when long and short frames take turns.
    const p = player.pos; if (Math.hypot(p.x - trod.x, p.z - trod.z) > 3) trod.copy(p);
    for (const a of ['x', 'z']) aim[a] = trails(aim[a], trod[a], p[a], 14, went); trod.copy(p); aim.y += (p.y + (riding ? truck.model.high + (truck.trailer ? 0.4 : 0) + (truck.model.fork ? truck.lift * 0.45 : 0) : aloft() ? 2.2 : 1.45 - player.low * 0.45) - aim.y) * (1 - Math.exp(-9 * dt));
    view.dist += ((riding ? view.driveZoom + truck.model.zoom + (truck.model.fork ? truck.lift * 0.6 : 0) + (truck.trailer ? Math.min(14, truck.train.reduce((sum, t) => sum + t.model.bar, 2.6)) : 0) : view.zoom + (horses.ridden ? 2 : carts.pulled ? carts.pulled.big ? 4 : 1.4 : 0)) - view.dist) * (1 - Math.exp(-5 * dt));
    // While something is being placed the camera looks past the player's shoulder, so that the ghost is in plain view.
    // Otherwise it stands a little to the right, so that the player is not in front of the crosshair.
    const beside = coarse && camera.aspect < 1 ? 0.45 : 0.62, inTree = obstaclesNear(p.x, p.z).some(o => o.top > 1.5 && !o.house && Math.hypot(o.x - p.x - c * beside, o.z - p.z + s * beside) < o.r + 0.3);
    view.side += ((riding || aloft() || !input.active ? 0 : builder.mode === 'place' ? 1.05 : inTree ? 0.1 : beside) - view.side) * (1 - Math.exp(-9 * dt));
    const sideX = c * view.side, sideZ = -s * view.side; aim.x += sideX; aim.z += sideZ;
    const place = d => eye.set(aim.x + s * Math.cos(view.pitch) * d, aim.y + Math.sin(view.pitch) * d, aim.z + c * Math.cos(view.pitch) * d);
    place(view.dist);
    if (!riding) {   // in quickly when a trunk is in the way, softer for leaves, and back out gently
      // Looking up, the camera comes closer instead of stopping at the ground, which would tilt the view. It goes by the height
      // of the player, which changes smoothly, not by whatever floor, stairs or bank is under the camera itself.
      const low = Math.sin(-view.pitch), room = low > 0.01 ? Math.min(view.dist, Math.max(0.65, (aim.y - Math.max(aim.y - 1.45, 0) - 0.5) / low)) : view.dist;
      place(room); let free = openView(room);
      // A thin trunk that only passes by is let through. The camera sets off gently and never leaps.
      view.hidden = free < view.boom - 0.05 ? view.hidden + dt : 0; if (view.hidden && view.hidden < 0.2) free = view.boom;
      const soft = free < view.boom ? 0.13 : 0.35, w = 2 / soft, x = w * dt, fade = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), off = view.boom - free, step = (view.pull + w * off) * dt;
      view.pull = (view.pull - w * step) * fade; view.boom = free + (off + step) * fade;
      if (view.boom > room) { view.boom = room; view.pull = Math.min(0, view.pull); }
      place(view.boom); eye.y = Math.max(eye.y, groundAt(eye.x, eye.z) + 0.15);
    } else { view.boom = view.dist; view.pull = 0; eye.y = Math.max(eye.y, groundAt(eye.x, eye.z) + 0.85); }
    let to = aim;
    if (first) {
      eye.copy(eyes(dt)); const level = Math.cos(view.pitch);
      to = ahead.set(eye.x - Math.sin(view.yaw) * level, eye.y - Math.sin(view.pitch), eye.z - Math.cos(view.yaw) * level);
    }
    shelters.clear(first ? aim : eye, aim); houses.clear(first ? aim : eye, aim); markets.clear(first ? aim : eye, aim, aloft() || riding ? 9 : 3); factories.clear(first ? aim : eye, aim); halls.clear(first ? aim : eye, aim);
    player.hideHead(first && input.active && view.menu < 0.3);
    // Menu shot: circles slowly in front of the player, then blends into the follow camera.
    view.menu = input.active ? Math.max(0, view.menu - dt / 0.9) : 1;
    if (view.menu) {
      const a = player.facing + 0.55 + menuTurn() + (calm ? 0 : Math.sin(time * 0.16) * 0.35), t = view.menu ** 2 * (3 - 2 * view.menu), d = camera.aspect < 1 ? 5.2 : 3.7;
      eye2.set(p.x + Math.sin(a) * d, 0, p.z + Math.cos(a) * d); eye2.y = Math.max(p.y + 1.25, groundAt(eye2.x, eye2.z) + 0.6);
      const side = camera.aspect < 1 ? 0 : 0.95;
      aim2.set(p.x - Math.cos(a) * side, p.y + (camera.aspect < 1 ? 0.35 : 1.15), p.z + Math.sin(a) * side);
      camera.position.lerpVectors(eye, eye2, t); aim2.lerpVectors(to, aim2, t); camera.lookAt(aim2);
    } else { camera.position.copy(eye); camera.lookAt(to); }
    aim.x -= sideX; aim.z -= sideZ;
    for (const t of trucks.list) for (const i of t.tanksOff) t.root.userData.tanks[i].visible = t.done && isTank(items.next) && Math.hypot(t.x - player.pos.x, t.z - player.pos.z) < 7;
    { const jug = items.jug(n => n > 0); for (const t of trucks.list) t.canGhosts.forEach((g, i) => { g.visible = !!jug && t.done && Math.hypot(t.x - player.pos.x, t.z - player.pos.z) < 7 && t.atTank(i, player.pos) && t.roomIn(i) >= 1 && !hoses.onTank(t, i); }); }
    for (const t of trucks.list) if (t.mould) t.mould.visible = t.hatch.open && isEngine(items.next) && Math.hypot(t.x - player.pos.x, t.z - player.pos.z) < 7;
    for (const t of trucks.list) if (t.snail) t.snail.visible = t.done && t.hatch.open && items.next === 'turbo' && Math.hypot(t.x - player.pos.x, t.z - player.pos.z) < 7;
    for (const t of [...trucks.list, ...trailers.list]) if (t.spare.length) t.lure(items.next === 'hitch' && Math.hypot(t.x - player.pos.x, t.z - player.pos.z) < 12);
    $('mini').hidden = !input.active || !!out || coarse && !!builder.mode; map.mini(dt); showWay(); showTools(); showBelt(); showPeek(); showMoney(); rowView.show(input.active && !out && truck?.driver ? row() : null, chosen);
    updateWeather(dt); world.update(time, minutes / 60 % 24, camera, p, riding || aloft() ? 9 : player.altitude, trucks.nearest(p, true)?.cart, trailers.nearest(p, true)?.cart, weather);
  }

  // Smoothness comes before detail: when more than a few frames come late, the picture gets a step lighter, first where it shows least.
  // What counts is the share of late frames, not the average: one in ten already makes the view stutter while it turns.
  const full = ratio, LIGHTER = [[1, 1], [1, 1], [1, 0.75], [0.85, 0.6], [0.72, 0.45], [0.6, 0.35]];      // resolution, how much grass. From the first step on the shadows are coarser too. They are drawn in every frame: with only every other one the light on whatever moves jumps to and fro
  let lighter = 0, times = [], rough = 0, before = null, settled = false, calmly = 0; const tried = new Set();      // calmly: for how long hardly any frame came late. tried: the steps it went back up to, each only once, so that it never goes up and down
  function setLevel(n) {
    lighter = n; const [sharp, grass] = LIGHTER[n], to = n ? Math.min(full, n > 1 ? Math.max(1, full * 0.8) : full) * sharp : full;
    world.setDensity(grass); world.setShadows(n ? 0.75 : 1); if (Math.abs(to - ratio) > 0.01) { ratio = to; resize(); }
    try { localStorage.setItem('field-lighter-2', JSON.stringify([n, Date.now()])); } catch { /* storage can be unavailable */ }
  }
  try { const [n, at] = JSON.parse(localStorage.getItem('field-lighter-2')) ?? [Math.max(0, (JSON.parse(localStorage.getItem('field-lighter'))?.[0] ?? 0) - 2), Date.now()]; if (LIGHTER[n] && n) setLevel(Date.now() - at < 864e5 ? n : n - 1); } catch { /* same */ }      // what worked last time, and after a day one step better
  function adapt(ms) {
    if (!input.active || document.hidden) { times = []; return; }
    if (ms > 200 || settled) return; times.push(ms); if (times.length < 120) return;
    const sorted = [...times].sort((a, b) => a - b), beat = Math.min(17, Math.max(11, sorted[12])), late = times.filter(t => t > beat * 1.4).length / times.length; times = [];      // beat: how long a frame of this screen lasts
    input.pace = [lighter, Math.round(sorted[12] * 10) / 10, Math.round(sorted[60] * 10) / 10, Math.round(sorted[114] * 10) / 10, Math.round(late * 100)];
    if (before) {      // did it help? A slow screen may need several steps before that shows. When even the last one didn't, the cause is somewhere else, and the detail comes back
      const { was, from } = before; if (late < was * 0.75) before = null; else if (lighter === LIGHTER.length - 1) { input.note('no use', lighter, was, late); setLevel(from); settled = true; return; }
    }
    calmly = late < 0.025 ? calmly + 1 : 0; if (calmly >= 8 && lighter && !tried.has(lighter - 1)) { tried.add(lighter - 1); calmly = 0; before = null; setLevel(lighter - 1); input.note('finer', lighter, late, sorted[60]); return; }
    rough = late > 0.06 ? rough + 1 : 0; if (rough < 2 || lighter === LIGHTER.length - 1) return;
    rough = 0; before ??= { was: late, from: lighter }; setLevel(lighter + 1); input.note('lighter', lighter, late, sorted[60]);
  }
  /** A mistake in one frame must not stop the game for good. It goes on with the next one, and what went wrong is kept in the save. */
  function failed(e) {
    const what = `error ${e.message} ${/(\w+\.js:\d+:\d+)/.exec(e.stack)?.[1] ?? ''}`.slice(0, 200); console.error(e); stopPlacing();
    if (!input.odd.some(o => o[1] === what)) input.note(what);
  }
  let last = 0;
  function frame(now) {
    const ms = now - last; last = now;
    if (ms < 1000 && !map.open) adapt(ms); if (ms > 120 && input.active) input.note('late', ms);
    try { update(Math.min(ms / 1000, 0.05), Math.min(ms / 1000, 1)); } catch (e) { failed(e); } if (!map.open && !(out && black > 1)) renderer.render(scene, camera);      // nothing to draw behind the dark screen
  }

  let pausedAt = 0;
  function begin(hold) {
    input.active = true; $('aim').hidden = false; $('menu').classList.add('off'); clock.hidden = $('money').hidden = $('needs').hidden = false; $('duck').hidden = $('jump').hidden = $('open').hidden = $('eyes').hidden = $('talk').hidden = !coarse;
    canvas.focus({ preventScroll: true }); if (!coarse && !hold && !input.locked) input.lock();
  }
  function pause() {
    if (paused || !input.active) return;
    closePhone('back', true); endCrew(); endSkies(); lap.hide(); player.useLaptop(false); save(true); chat.close(true); map.hide(); $('mini').hidden = $('talk').hidden = $('bag').hidden = $('belt').hidden = true; beltShown = ''; paused = true; pausedAt = performance.now(); input.active = false; $('aim').hidden = true; if (desk?.lap) standUp(); builder.close(); input.release();
    $('pause').classList.remove('off'); $('shade').classList.remove('off'); $('pipes').hidden = $('duck').hidden = $('jump').hidden = $('open').hidden = $('eyes').hidden = $('build').hidden = use.hidden = hook.hidden = true; prompt.classList.add('off'); shown = undefined;
    $('resume').focus({ preventScroll: true });
  }
  function resume() {
    if (!paused) return; if (coarse) return goOn();
    // The game stands still until the mouse is really there.
    if (!input.locked) $('resume').textContent = 'One moment…'; input.claim(got => { $('resume').textContent = 'Resume'; if (got) return goOn(); $('pause').classList.remove('off'); $('saved').textContent = 'The browser did not give the mouse yet. Click Resume again'; });
  }
  /** Another part of the menu was opened while the mouse was waited for. */
  function stay() { input.unclaim(); $('resume').textContent = 'Resume'; }
  function goOn() {
    paused = false; $('pause').classList.add('off'); $('shade').classList.add('off'); begin();
  }
  /** All there is to know about the game, as plain data. */
  /** An older game doesn't know how far the player has been: at least to what stands there, and to where they are. */
  const reachedIn = s => utmost.reset(born, s.utmost, [s, ...[houses, markets, mines, silos, halls, furnaces, power, sawmills, wells, trucks, trailers, carts].flatMap(kit => kit.list.map(o => o.pos ?? o))].filter(p => Number.isFinite(p.x) && Number.isFinite(p.z)));
  reachedIn(saved);
  const state = () => (workers.save(), { refunded: true, beds: beds.save(), desks: desks.save(), diners: diners.save(), odd: input.odd, pace: input.pace, screen: `${innerWidth}x${innerHeight} at ${ratio.toFixed(2)}, ${graphics}`, chapter: CHAPTER, minutes, money, bank: loans.save(), bag: bag.save(), ...(ownPhone && { phone: { pocket: true } }), items: items.save(), fires: fires.save(), bushes: bushes.save(), mushrooms: mushrooms.save(), weather: weather.save(), needs: needs.save(), tables: tables.save(), shelters: shelters.save(), sawmills: sawmills.save(), houses: houses.save(), racks: racks.save(), markets: markets.save(), mines: mines.save(), silos: silos.save(), ...(warehouses.list.length && { warehouses: warehouses.save() }), ...(garages.list.length && { garages: garages.save() }), ...(barns.list.length && { barns: barns.save() }), bunkers: bunkers.save(), belts: belts.save(), furnaces: furnaces.save(), factories: factories.save(), halls: halls.save(), power: power.save(), hoses: hoses.save(), trucks: trucks.save(), trailers: trailers.save(), drives: trucks.list.indexOf(trucks.pulled), carts: carts.save(), horses: horses.save(), foals: foals.save(), sheep: sheep.save(), chickens: chickens.save(), pigs: pigs.save(), fields: fields.save(), riding: horses.list.indexOf(horses.ridden), wells: wells.save(), troughs: troughs.save(), tower: tower.save(), owls: owls.save(), deer: deer.save(), foxes: foxes.save(), bears: bears.save(), wolves: wolves.save(), open, pulling: carts.list.indexOf(carts.pulled), trees: trees.save(), planting: planting.save(), x: (desk?.from ?? player.pos).x, y: (desk?.from ?? player.pos).y, z: (desk?.from ?? player.pos).z, facing: player.facing, yaw: view.yaw, pitch: view.pitch, zoom: view.zoom, 
    born, utmost: utmost.save(), driving: !!truck?.driver });
  let sinceLocal = 0, sinceCloud = 0;
  function save(cloud) {
    sinceLocal = 0; if (cloud) sinceCloud = 0;
    known = Date.now(); const { id, kept } = saves.keep(gameId, state(), cloud);
    if (id !== gameId) saves.play(gameId = id, known);
    $('saved').textContent = kept ? 'Your game is saved' : 'This browser does not let the game be saved';
  }
  /** Puts a saved game on screen, or a new one when s is empty. */
  function restore(s) {
    s = saves.refund(saves.withoutSides(s));
    if (truck?.driver) { truck.driver = null; scene.add(player.object); }
    standUp(); if (carts.pulled) letGo(); if (horses.ridden) getDown();
    warnedAt = null; arrows.reset(); guns.reset(); bursting = false; slack(); minutes = s.minutes ?? MORNING; money = s.money ?? START_MONEY; loans.reset(s.bank); items.reset(s.items); bag.reset(s.bag); ownPhone = !!s.phone?.pocket; tables.reset(s.tables); shelters.reset(s.shelters); sawmills.reset(s.sawmills); houses.reset(s.houses); carts.reset(s.carts); horses.reset(s.horses); foals.reset(s.foals); sheep.reset(s.sheep); chickens.reset(s.chickens); pigs.reset(s.pigs); fields.reset(s.fields); weather.reset(s.weather, minutes); trucks.reset(s.trucks); trailers.reset(s.trailers); racks.reset(s.racks); markets.reset(s.markets); mines.reset(s.mines); silos.reset(s.silos); warehouses.reset(s.warehouses); garages.reset(s.garages); barns.reset(s.barns); bunkers.reset(s.bunkers); belts.reset(s.belts); beltsAt = minutes; furnaces.reset(s.furnaces); factories.reset(s.factories); halls.reset(s.halls); tower.reset(s.tower); owls.reset(s.owls); deer.reset(s.deer); foxes.reset(s.foxes); bears.reset(s.bears); wolves.reset(s.wolves); power.reset(s.power); wells.reset(s.wells); troughs.reset(s.troughs); beds.reset(s.beds); desks.reset(s.desks); diners.reset(s.diners); furnaces.widen(items); items.raise(); unbury(); regrid(items, halls, [trucks, trailers, carts], [tables, factories, markets]); hoses.reset(s.hoses); workers.reset(minutes); workers.rename(items.loose); contracts.settle(); told.clear(); open = openIn(s); setOpen(open); asleep = null; planting.reset(s.planting); trees.reset(s.trees); player.swinging = 0; tillAt = chopAt = wreckAt = wrecking = digAt = digging = mineAt = mining = null; fires.reset(s.fires); bushes.reset(s.bushes); mushrooms.reset(s.mushrooms); needs.reset(s.needs); widen(s.x === undefined ? SPAWN : s);
    out = 0; $('faint').classList.add('off'); known = s.savedAt ?? 0; gameId = s.id ?? null; saves.play(gameId, known); sinceLocal = 0;
    born = bornIn(s); reachedIn(s); player.stand(s.x ?? SPAWN.x, s.z ?? SPAWN.z, s.facing ?? AHEAD); player.hold(items.inHands);
    settings.firstPerson = viewOf(s); resize();
    Object.assign(view, { yaw: s.yaw ?? AHEAD + Math.PI, pitch: settings.firstPerson ? 0.05 : 0.24, otherPitch: settings.firstPerson ? 0.24 : 0.05, dist: 5.2, zoom: 5.2, driveZoom: 9.5, still: 0, boom: 5.2, pull: 0, hidden: 0 });
    sameView(s);
    aim.copy(player.pos).y += 1.45;
    loadVehicles(s);
    showClock();
  }
  /** What the start menu offers: going on with a save, or a new game. */
  function offer() {
    play.disabled = false; play.textContent = known ? 'Continue' : 'Play'; $('more').hidden = !known;
    $('last').hidden = !known; if (known) $('last').textContent = `Your last game: ${dayText(minutes)}`;
  }
  const dayText = m => `Day ${Math.floor(m / 1440) + 1}, ${timeText(m)}`;
  /** Everything back to how a new game begins. Settings and the other games are kept. */
  function newGame() {
    restore({});
    if (paused) resume(); else begin();
  }
  $('fresh').addEventListener('click', newGame); $('begin').addEventListener('click', newGame);

  // The list of saved games, opened from the start menu or the pause menu.
  let from = null;
  function openLoads(button) { stay(); from = button; drawLoads(); button.closest('.panel').classList.add('off'); $('loads').classList.remove('off'); ($('loads-list').querySelector('button:not(:disabled)') ?? $('back')).focus({ preventScroll: true }); }
  function closeLoads(back = true) {
    if (!from) return;
    $('loads').classList.add('off'); $('loads-note').textContent = '';
    if (back) { from.closest('.panel').classList.remove('off'); (from.hidden ? play : from).focus({ preventScroll: true }); }
    from = null;
  }
  // Settings and controls, opened from the same two menus.
  let asked = null;
  function openOptions(button) { stay(); asked = button; button.closest('.panel').classList.add('off'); $('options').classList.remove('off'); $('done').focus({ preventScroll: true }); }
  function closeOptions() { if (!asked) return; $('options').classList.add('off'); asked.closest('.panel').classList.remove('off'); asked.focus({ preventScroll: true }); asked = null; }
  for (const id of ['setup', 'adjust']) $(id).addEventListener('click', () => openOptions($(id)));
  $('done').addEventListener('click', closeOptions);
  function drawLoads() {
    const played = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const games = saves.list();
    $('loads-list').replaceChildren(...games.map(g => {
      const row = document.createElement('div'), load = document.createElement('button'), small = document.createElement('small'), now = paused && g.id === gameId;
      load.append(dayText(g.minutes), small); small.textContent = now ? 'Playing now' : `Played ${played.format(g.savedAt)}`; load.disabled = now;
      load.addEventListener('click', () => loadGame(g)); row.append(load);
      if (now) return row;
      const bin = document.createElement('button'), calmBin = () => { bin.classList.remove('sure'); bin.textContent = 'Delete'; };
      bin.className = 'bin'; calmBin(); bin.setAttribute('aria-label', `Delete ${dayText(g.minutes)}`); bin.addEventListener('blur', calmBin);
      bin.addEventListener('click', () => {
        if (!bin.classList.contains('sure')) { bin.classList.add('sure'); bin.textContent = 'Sure?'; return; }
        saves.erase(g.id);
        if (g.id === gameId) { showLatest(); }
        offer(); drawLoads(); $('back').focus({ preventScroll: true });
      });
      row.append(bin); return row;
    }));
    if (!games.length) $('loads-list').textContent = 'You have no saved games.';
  }
  /** Puts a game on screen. A damaged one is set aside, and false comes back. */
  function tryRestore(g) {
    try { restore(g); return true; } catch (e) { console.error(e); saves.setAside(g.id); return false; }
  }
  function showLatest() { for (const g of saves.list()) if (tryRestore(g)) return; restore({}); }
  function loadGame(g) {
    const before = { ...state(), id: gameId, savedAt: known };
    if (!tryRestore(g)) { restore(before); drawLoads(); $('loads-note').textContent = 'That game is damaged and could not be opened.'; return; }
    closeLoads(false); if (paused) resume(); else begin();
  }
  $('load').addEventListener('click', () => openLoads($('load'))); $('reload').addEventListener('click', () => openLoads($('reload')));
  $('back').addEventListener('click', () => closeLoads());
  // Esc also ends mouse capture, and the browser may report that before, after or instead of the key press.
  input.onLock = locked => { if (!locked) pause(); };
  addEventListener('keydown', e => {
    if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { if (map.open) closeMap(); else openMap(); return; }
    if (e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP')) return;
    if (map.open) { if (!map.back()) closeMap(); return; }
    if (cell.open) { if (!cell.back()) closePhone(); return; }
    if (lap.open && !desk) { if (crewMap.open) { endCrew(); lapWorkers(1); } else if (skiesOpen) endSkies(); else closeLap(); return; }
    if (builder.mode === 'menu') { if (desk || builder.up) builder.back(); else builder.close(); return; }
    if (from) { closeLoads(); return; }
    if (asked) { if (performance.now() - pausedAt > 250) closeOptions(); return; }
    if (!paused) pause(); else if (performance.now() - pausedAt > 250) resume();
  });
  $('resume').addEventListener('click', e => { input.note('resume', performance.now() - pausedAt, e.detail); resume(); }); $('open').addEventListener('click', pause);
  bindSettings(coarse, tune); if (Array.isArray(saved.odd)) input.odd.push(...saved.odd.slice(-30)); input.note('start', saved.playing ? 1 : 0);
  play.addEventListener('click', () => { view.yaw = player.facing + Math.PI; begin(); });
  loadVehicles(saved);
  // Leaving the page, or only looking away from it, saves too.
  const leaving = () => { if (input.active || paused) save(true); };
  addEventListener('pagehide', leaving); document.addEventListener('visibilitychange', () => { if (document.hidden) leaving(); });
  const idle = () => !input.active && !paused;
  // The page was loaded again in the middle of the game, for an update. A browser only gives the mouse after a click, so a computer waits in the pause menu.
  if (saved.playing) { begin(!coarse); if (!coarse) { for (let i = 0; i < 20; i++) update(1 / 60, 1 / 60); pause(); $('saved').textContent = 'The game was updated. Your game is saved'; } }
  else if (known) offer();
  else { play.textContent = 'Looking for your saved games…'; setTimeout(() => { if (idle()) offer(); }, 6000); }
  saves.connect().then(() => {
    if (idle() && saves.list()[0]?.savedAt > known) showLatest();
    if (idle()) offer();
    if (from) drawLoads();
  });

  window.claude?.hot?.snapshot?.(() => ({ ...state(), id: gameId, savedAt: known, playing: input.active || paused }));
  window.game = { warehouses, garages, barns, slip: v => { slippery.wet = v; }, weather, soak, roofed, forecast, marks, deer, foxes, bears, wolves, smelled, mushrooms, crewMap, loans, utmost, owls, tower, lapTower, raiseTower, state, restore, bag, lap, cell, get torchOn() { return torchOn; }, get ownPhone() { return ownPhone; }, set ownPhone(v) { ownPhone = v; }, phonesOwned, arrows, troughs, sprayers, harvesters, loaders, claws, seeders, hoses, frame, peek, regrid: () => regrid(items, halls, [trucks, trailers, carts], [tables, factories, markets]), silos, bunkers, belts, chat, contracts, beds, desks, diners, get desk() { return desk; }, workers, map, forks, player, items, tables, sawmills, houses, shelters, carts, horses, foals, sheep, chickens, pigs, fields, racks, markets, mines, furnaces, factories, halls, power, trucks, trailers, wells, trees, planting, fires, bushes, needs, builder, world, get truck() { return truck; }, get trailer() { return truck?.trailer ?? trailers.list[0] ?? null; }, addVehicles, get minutes() { return minutes; }, set minutes(m) { minutes = m; }, get money() { return money; }, set money(m) { money = m; }, view, input, camera, renderer, adapt, get lighter() { return lighter; }, step(dt, n = 1) { for (let i = 0; i < n; i++) update(dt); }, render: () => renderer.render(scene, camera) };
  // Everything is readied now, so that nothing stutters when it first comes into view: also a held thing, a ghost and a burning campfire.
  world.update(0, minutes / 60 % 24, camera, player.pos, 0, trucks.nearest(player.pos, true)?.cart, trailers.nearest(player.pos, true)?.cart);
  { const mine = fires.save(), ovens = furnaces.save(), extra = [handItem('brush'), deerModel(), foxModel(), bearModel(), wolfModel(), wolfModel(true), handItem('bone'), handItem('backpack'), handItem('barrel'), handItem('canister'), handItem('bucket'), handItem('waterbucket'), handItem('bottle'), handItem('waterbottle'), ghostTrough('food').object, ghostTrough('water').object, handItem('hose'), handItem('rubber'), handItem('plastic'), handItem('gunpowder'), handItem('pistol'), handItem('rifle'), handItem('pistolmag'), handItem('riflemag'), handItem('stick'), handItem('stone'), handItem('axe'), handItem('hammer'), handItem('shovel'), handItem('pickaxe'), handItem('sapling'), handItem('berry'), handItem('ore'), handItem('copperore'), handItem('zincore'), handItem('sand'), handItem('glass'), handItem('zinc'), handItem('brass'), handItem('coal'), handItem('iron'), handItem('copper'), handItem('wire'), handItem('cable'), handItem('circuit'), handItem('screen'), handItem('laptop'), handItem('smartphone'), handItem('myphone'), handItem('turbo'), handItem('steel'), handItem('wool'), handItem('meat'), handItem('cooked'), handItem('shears'), handItem('hoe'), handItem('seeds'), handItem('wheat'), handItem('corn'), handItem('cornseed'), handItem('carrot'), handItem('berries'), handItem('potato'), handItem('baked'), handItem('egg'), handItem('friedegg'), handItem('feather'), handItem('mushroom'), handItem('medicine'), handItem('bow'), handItem('arrow'), ...fieldModels(), sheepModel(), chickenModel(), pigModel(), heartModel(), ...['axe', 'hammer', 'shovel', 'pickaxe', 'hoe', 'sword'].flatMap(k => [handItem('iron' + k), handItem('steel' + k)]), ...['sword', 'can', 'beam', 'engine', 'engine2', 'engine3', 'wheel', 'panel', 'tank', 'minitank', 'bigtank', 'hitch', 'pallet', 'crate'].map(handItem), ghostFurnace(), halls.ghost(), ghostTruck(), ghostTruck('pickup'), ghostTrailer(), ghostTruck('semi'), ghostTrailer('semi'), ghostTruck('logtruck'), ghostTrailer('logsemi'), ghostTrailer('claw'), ghostTrailer('seeder'), ghostTrailer('cultivator'), ghostTruck('harvester'), ghostTrailer('wheathead'), ghostTrailer('cornhead'), ghostTrailer('roothead'), ghostTrailer('headtrailer'), ghostTrailer('sprayer'), ghostTruck('tipper'), ghostTrailer('tiptrailer'), ghostTrailer('shortsemi'), ghostTrailer('shorttip'), ghostTrailer('rampsemi'), ghostTrailer('shortramp'), ghostTrailer('dolly'), ghostFire(), ghostCart(), ghostWagon(), horseModel(), ghostWell(), ghostSawmill(), ghostMine(), ghostPart('wall').object, ghostDisplay().object, makeDisplay(makePicture()), gridLines().mesh], at = { x: player.pos.x, z: player.pos.z };
    fires.reset({ home: null, list: [{ ...at, stones: 0, fuel: 0, lit: false }, { ...at, stones: 5, fuel: 200, lit: true }] }); fires.update(0, 0, 0, player.pos); furnaces.reset([{ ...at, stone: 12, ore: 1, fuel: 30 }]);
    scene.add(...extra.map(e => e.object ?? e)); renderer.compile(scene, camera); scene.remove(...extra.map(e => e.object ?? e)); fires.reset(mine); furnaces.reset(ovens); }
  if (!window.__manual) renderer.setAnimationLoop(frame);
}

const hot = window.claude?.hot;
/** A save that can't be read must never keep the game from opening. */
function open(data) {
  try { start(data ?? {}); }
  catch (e) { console.error(e); if (saves.current()) { saves.setAside(saves.current()); location.reload(); } }
}
if (hot?.ready) hot.ready(open); else open(hot?.data);
