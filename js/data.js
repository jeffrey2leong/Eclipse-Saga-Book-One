/* Eclipse Saga - game data: elements, heroes, magic, items, fiends, places and story */

const EL = { Water: '#3aa0ff', Fire: '#ff5a3a', Metal: '#c9d1d9', Wood: '#4cc26a', Earth: '#c9933a' };
const BEATS = { Water: 'Fire', Fire: 'Metal', Metal: 'Wood', Wood: 'Earth', Earth: 'Water' };
const ALL = ['Water', 'Wood', 'Earth', 'Fire', 'Metal'];
const weakTo = el => ALL.find(e => BEATS[e] === el);
/* Book Three: a monster with no element at all. It is in no circle, so it is not listed with the five. */
Object.defineProperty(EL, 'None', { value: '#c8ccd8' });
/* Book Three: Wick's element is the colour of its glass, kept in the game as glass */
const glassOf = s => (s && ALL.includes(s.glass) ? s.glass : 'Fire');

/* magic comes in three strengths; a hero learns the next one at the level shown */
const TIERS = [{ pow: 95, mp: 10, lvl: 1 }, { pow: 150, mp: 16, lvl: 5 }, { pow: 220, mp: 24, lvl: 10 }];
const SPELLS = {
  Water: ['Aqua', 'Aqua Surge', 'Tidal Wrath'],
  Fire: ['Ember', 'Flare Burst', 'Inferno'],
  Metal: ['Steel Edge', 'Iron Storm', 'Blade Tempest'],
  Wood: ['Thorn', 'Briar Lash', 'Verdant Fury'],
  Earth: ['Quake', 'Stone Crush', 'Terra Break']
};
const spellTier = lvl => (lvl >= TIERS[2].lvl ? 2 : lvl >= TIERS[1].lvl ? 1 : 0);

/* Kai's five forms. Each shrine wakes the next one. */
const FORMS = [
  { name: 'Water Blade', els: ['Water'] },
  { name: 'Tide and Leaf', els: ['Water', 'Wood'] },
  { name: 'Stone Tide', els: ['Water', 'Wood', 'Earth'] },
  { name: 'Golden Awakening', els: ALL },
  { name: 'Five-Element Ascended', els: ALL }
];

const HEROES = {
  kai: { name: 'Kai', role: 'Swordsman', el: 'Water', hp: 520, mp: 80, atk: 70, mag: 95, spd: 12, od: 'Tide Storm' },
  lyra: { name: 'Lyra', role: 'Flame mage', el: 'Fire', hp: 400, mp: 110, atk: 52, mag: 112, spd: 10, od: 'Inferno Rain', cure: true, raise: 8 },
  ren: { name: 'Ren', role: 'Lancer', el: 'Metal', hp: 560, mp: 60, atk: 86, mag: 70, spd: 9, od: 'Storm Dive', pierce: true },
  /* Book Two. ranged: arrows hit FLYING monsters in full. art: the picture key when it is not the hero's own id */
  suri: { name: 'Suri', role: 'Scout', el: 'Earth', hp: 450, mp: 90, atk: 80, mag: 82, spd: 13, od: 'Arrow Rain', ranged: true },
  vega: { name: 'Vega', role: 'Dusk knight', el: 'Wood', hp: 510, mp: 85, atk: 90, mag: 90, spd: 12, od: 'Night Edge', art: 'vega_hero' },
  /* Book Three. Tavi's hook flies on a line (ranged). glass: Wick's element is the colour of its glass, and its Finisher is magic. */
  tavi: { name: 'Tavi', role: 'Cloud-fisher', el: 'Water', hp: 430, mp: 100, atk: 74, mag: 92, spd: 15, od: 'Cloudburst', ranged: true },
  wick: { name: 'Wick', role: 'Lamp helper', el: 'Fire', hp: 380, mp: 120, atk: 46, mag: 104, spd: 14, od: 'Lantern Burst', glass: true }
};
/* weapons and armour come in five grades (0 to 4). A better weapon is a big step up in power. */
const GEAR = {
  kai: { w: ['Tideblade', 'Keen Tideblade', 'Bright Tideblade', 'Radiant Tideblade', 'Tideblade of Five'], a: ['Fisher Tunic', 'Scale Mail', 'Drake Plate', 'Stormguard Plate', 'Dawn Armour'] },
  lyra: { w: ['Ember Staff', 'Cinder Staff', 'Phoenix Staff', 'Sunfire Staff', 'Staff of Noon'], a: ['Red Robe', 'Mage Cloak', 'Flameweave Robe', 'Ashen Mantle', 'Robe of Embers'] },
  ren: { w: ['Guard Spear', 'Iron Pike', 'Stormlance', 'Skypiercer', 'Lance of the Peaks'], a: ['Guard Plate', 'Ironhold Plate', 'Golem Plate', 'Summit Plate', 'Aegis Plate'] },
  suri: { w: ['Caravan Bow', 'Dune Bow', 'Sandstorm Bow', 'Mirage Bow', 'Bow of the Red Sun'], a: ['Scout Tunic', 'Caravan Leathers', 'Dunewalker Coat', 'Mirage Cloak', 'Sunweave Coat'] },
  vega: { w: ['Night Edge', 'Dusk Edge', 'Umbral Edge', 'Eclipse Edge', 'Edge of the Last Shadow'], a: ['Black Mail', 'Shadow Plate', 'Umbral Plate', 'Nightguard Plate', 'Plate of the Quiet Dark'] },
  tavi: { w: ['Kite-hook', 'Skysteel Hook', 'Fogsilver Hook', 'Frostglass Hook', 'Starsalt Hook'], a: ['Fisher Smock', 'Skysteel Vest', 'Fogsilver Coat', 'Frostglass Mail', 'Starsalt Coat'] },
  wick: { w: ['Cracked Glass', 'Frostglass Shade', 'Starsalt Shade', 'Jar Glass Shade', 'Bright Glass'], a: ['Dented Brass', 'Polished Brass', 'Frostproof Casing', 'Starsalt Casing', 'Garden Brass'] }
};
/* materials are dropped by fiends. The blacksmith forges them, for a fee, into the next grade of a weapon or armour. */
const MATS = {
  ember: 'Ember Shard', shell: 'Reef Shell', scale: 'Drake Scale', thorn: 'Thornwood', core: 'Stone Core', branch: 'Heartwood Branch',
  plate: 'Iron Plate', feather: 'Storm Feather', steel: 'Eclipse Steel', essence: 'Shadow Essence', sun: 'Black Sun Fragment'
};
const FORGE = {
  fee: [0, 150, 500, 1400, 4000],
  w: [null, { ember: 2 }, { thorn: 3 }, { feather: 4, branch: 1 }, { essence: 4, steel: 1 }],
  a: [null, { shell: 2 }, { core: 3, scale: 1 }, { plate: 4 }, { essence: 4 }]
};
const WEAPON_POWER = 0.3, ARMOUR_HP = 0.12, ARMOUR_GUARD = 0.08;
/* boots and kits: bought in town, owned by the party, worn by any hero. Most raise one number and lower another.
   hp, mp, atk, mag and def are shares (0.15 = 15%); spd is added to Speed. */
const WEAR = {
  travel: { name: "Traveller's Boots", slot: 'b', price: 200, mods: { spd: 1 } },
  sandals: { name: 'Sage Sandals', slot: 'b', price: 450, mods: { mp: 0.25, atk: -0.08 } },
  greaves: { name: 'Iron Greaves', slot: 'b', price: 900, mods: { def: 0.1, spd: -1 } },
  wind: { name: 'Windrunner Boots', slot: 'b', price: 1400, mods: { spd: 3, hp: -0.08 } },
  band: { name: 'Power Band', slot: 'k', price: 350, mods: { atk: 0.15, mag: -0.1 } },
  ring: { name: 'Mage Ring', slot: 'k', price: 350, mods: { mag: 0.15, hp: -0.1 } },
  locket: { name: 'Spirit Locket', slot: 'k', price: 700, mods: { mp: 0.3 } },
  charm: { name: 'Guardian Charm', slot: 'k', price: 1100, mods: { hp: 0.15 } },
  fury: { name: 'Berserker Kit', slot: 'k', price: 2200, mods: { atk: 0.25, def: -0.12 } }
};
function wearMods(gear) {
  const m = { hp: 0, mp: 0, atk: 0, mag: 0, spd: 0, def: 0 };
  ['b', 'k'].forEach(slot => { const p = gear && WEAR[gear[slot]]; if (p && p.slot === slot) Object.keys(p.mods).forEach(k => { m[k] += p.mods[k]; }); });
  const rune = gear && typeof RUNES !== 'undefined' && RUNES[gear.r];           // a rune cut into the weapon
  if (rune && rune.mods) Object.keys(rune.mods).forEach(k => { m[k] += rune.mods[k]; });
  return m;
}
/* Book Three: every Sunrise Shard the party holds makes every hero stronger (shards = how many, 0 to 5). The light is
   shared, so everyone grows. */
const DAWN_BOOST = { power: 0.13, hp: 0.02 };
const SHARD_LANDS = ['wi', 'mf', 'gt', 'mr', 'ng'];
/* in this book the shards are a number in the party's pack (js/travel.js): they are won in Book Three and come here with the party */
const dawnShards = s => (s ? Math.max(0, Math.min(5, Math.round(Number(s.shards) || 0))) : 0);
function heroStats(id, lvl, form, gear, shards) {
  const d = HEROES[id], g = lvl - 1, f = id === 'kai' ? form : 0, w = gear ? gear.w : 0, a = gear ? gear.a : 0, m = wearMods(gear), n = shards || 0;
  return {
    hp: Math.round(d.hp * (1 + 0.06 * g) * (1 + 0.08 * f) * (1 + ARMOUR_HP * a) * (1 + m.hp) * (1 + DAWN_BOOST.hp * n)),
    mp: Math.round(d.mp * (1 + 0.04 * g) * (1 + m.mp)),
    atk: d.atk * (1 + 0.05 * g) * (1 + 0.12 * f) * (1 + WEAPON_POWER * w) * (1 + m.atk) * (1 + DAWN_BOOST.power * n),
    mag: d.mag * (1 + 0.05 * g) * (1 + 0.12 * f) * (1 + WEAPON_POWER * w) * (1 + m.mag) * (1 + DAWN_BOOST.power * n),
    spd: d.spd + m.spd,
    guard: (1 - ARMOUR_GUARD * a) * (1 - m.def)
  };
}
/* a hero's numbers in a given game: level, Kai's form, the weapon and armour worn, and the Sunrise Shards held */
function statsFor(state, m) { const st = heroStats(m.id, m.lvl, state.form, state.gear && state.gear[m.id], dawnShards(state)); return typeof evoStats === 'function' ? evoStats(state, m.id, st) : st; }   // evoStats: a hero who has evolved in their own chapter (the hero stories)
/* Wick has one element at a time: the colour of its glass (in battle the battle's own game, outside it the game in progress) */
const heroEls = (id, form) => (id === 'kai' ? FORMS[form].els : id === 'wick' ? [glassOf(typeof mode !== 'undefined' && mode === 'battle' && BS ? BS : typeof G !== 'undefined' ? G : null)] : [HEROES[id].el]);
const xpNeed = lvl => Math.round(50 * Math.pow(lvl, 1.6));
const MAX_LEVEL = 50;              // the same in all three books, so a party that travels between them keeps its true levels

/* three ways to bring a fallen hero back: Lyra's Rekindle (costs a large share of her MP), a Revive Leaf (few can be carried), or an inn or shrine */
const RAISE = { cost: 0.3, hp: 0.5 };
const ITEMS = {
  potion: { name: 'Potion', desc: 'Restores 220 HP to the most hurt hero', price: 30, hp: 220, max: 20 },
  hipotion: { name: 'Great Potion', desc: 'Restores 600 HP to the most hurt hero', price: 120, hp: 600, max: 10 },
  megapotion: { name: 'Sun Potion', desc: 'Restores 400 HP to every standing hero', price: 350, hp: 400, all: true, max: 6 },
  ether: { name: 'Tonic', desc: 'Restores 40 MP to the hero lowest on MP', price: 80, mp: 40, max: 10 },
  hiether: { name: 'Great Tonic', desc: 'Restores 120 MP to the hero lowest on MP', price: 250, mp: 120, max: 6 },
  elixir: { name: 'Elixir', desc: 'Restores all HP and MP to one hero', price: 2500, full: true, max: 3 },
  revive: { name: 'Revive Leaf', desc: 'Brings a fallen hero back with 30% HP. Any hero can use it.', price: 300, revive: 0.3, max: 6 },
  antidote: { name: 'Antidote', desc: 'Cures poison on one hero. Battle only.', price: 40, cure: ['poison'], max: 10 },
  remedy: { name: 'Remedy', desc: 'Cures poison, sleep, silence and slow on one hero. Battle only.', price: 180, cure: ['poison', 'sleep', 'silence', 'slow'], max: 6 },
  kicrystal: { name: 'Ki Crystal', desc: 'Fills one hero\'s KI to 3. Battle only.', price: 500, ki: true, max: 5 },
  tent: { name: 'Tent', desc: 'Rest anywhere outside battle: revives everyone, full HP and MP', price: 400, tent: true, max: 3 }
};
const emptyBag = () => { const bag = {}; Object.keys(ITEMS).forEach(k => { bag[k] = 0; }); return bag; };

/* picture settings: file in art/, height on the battle screen, where the face is (x, y, width as fractions) */
const ART = {
  kai: { file: 'kai2_cut', h: 190, face: [0.51, 0.17, 0.28] },
  kai_awake: { file: 'kai_awake_cut', h: 196, face: [0.515, 0.2, 0.26] },
  kai_final: { file: 'kai_final_cut', h: 198, face: [0.515, 0.2, 0.26] },
  lyra: { file: 'lyra_cut', h: 185, face: [0.53, 0.21, 0.26] },
  ren: { file: 'ren_cut', h: 195, face: [0.51, 0.125, 0.24] },
  /* Book Two: the two heroes who join there (vega_hero: Vega as a friend; vega is the knight the party fights here) */
  suri: { file: 'suri_cut', h: 186, face: [0.4, 0.2, 0.18] },
  vega_hero: { file: 'vega_hero_cut', h: 200, face: [0.5, 0.29, 0.2] },
  /* Book Three: the two heroes who join there (Tavi's picture holds the hook high over her head) */
  tavi: { file: 'tavi_cut', h: 215, face: [0.46, 0.33, 0.22] },
  wick: { file: 'wick_cut', h: 125, face: [0.475, 0.46, 0.5] },
  drake: { file: 'drake_cut', h: 185, face: [0.11, 0.44, 0.24] },
  garg: { file: 'gargoyle_cut', h: 215, face: [0.32, 0.32, 0.2], hover: true },
  crawler: { file: 'crawler_cut', h: 165, face: [0.5, 0.22, 0.3] },
  imp: { file: 'imp_cut', h: 165, face: [0.43, 0.29, 0.22], hover: true },
  stalker: { file: 'stalker_cut', h: 170, face: [0.11, 0.42, 0.22] },
  golem: { file: 'golem_cut', h: 240, face: [0.4, 0.1, 0.2] },
  harpy: { file: 'harpy_cut', h: 225, face: [0.29, 0.43, 0.2], hover: true },
  shade: { file: 'shade_cut', h: 230, face: [0.38, 0.25, 0.2], hover: true },
  warden: { file: 'warden_cut', h: 300, face: [0.38, 0.42, 0.2] },
  vega: { file: 'vega_cut', h: 210, face: [0.45, 0.1, 0.2] },
  lord: { file: 'lord_cut', h: 315, face: [0.45, 0.28, 0.16], hover: true },
  elder: { file: 'elder_cut', h: 200, face: [0.42, 0.36, 0.45] },
  merchant: { file: 'merchant_cut', h: 200, face: [0.47, 0.38, 0.42] },
  bram: { file: 'bram_cut', h: 200, face: [0.49, 0.12, 0.25] },
  mira: { file: 'mira_cut', h: 195, face: [0.37, 0.1, 0.22] },
  sato: { file: 'sato_cut', h: 195, face: [0.48, 0.1, 0.24] },
  elder_full: { file: 'elder_full_cut', h: 180, face: [0.54, 0.12, 0.33] },
  innkeeper: { file: 'innkeeper_cut', h: 195, face: [0.49, 0.08, 0.2] },
  smith: { file: 'smith_cut', h: 210, face: [0.52, 0.08, 0.17] },
  hale: { file: 'hale_cut', h: 195, face: [0.45, 0.07, 0.20] },
  dorn: { file: 'dorn_cut', h: 175, face: [0.53, 0.15, 0.18] },
  ysa: { file: 'ysa_cut', h: 190, face: [0.51, 0.09, 0.24] },
  merchant_full: { file: 'merchant_full_cut', h: 190, face: [0.42, 0.14, 0.19] },
  innkeeper2: { file: 'innkeeper2_cut', h: 200, face: [0.47, 0.07, 0.27] },
  smith2: { file: 'smith2_cut', h: 195, face: [0.58, 0.09, 0.18] },
  board: { file: 'prop_board_cut', h: 150, face: [0.5, 0.5, 0.5] }
};

/* fiends. special = a big attack the fiend charges for one or more turns before firing. */
const ENEMIES = {
  imp: { name: 'Ember Imp', el: 'Fire', hp: 280, atk: 36, spd: 12, xp: 18, gil: 22, drop: ['ember', 0.75, 1] },
  crawler: { name: 'Reef Crawler', el: 'Water', hp: 420, atk: 42, spd: 7, xp: 22, gil: 28, drop: ['shell', 0.75, 1], armoured: true },
  drake: { name: 'Armoured Drake', el: 'Fire', hp: 2400, atk: 75, spd: 8, xp: 160, gil: 300, drop: ['scale', 1, 3], armoured: true, boss: true,
    special: { name: 'Flame Breath', power: 95, chance: 0.4, color: '#ff5a3a' } },
  stalker: { name: 'Thorn Stalker', el: 'Wood', hp: 1500, atk: 145, spd: 13, xp: 110, gil: 95, drop: ['thorn', 0.75, 1] },
  garg: { name: 'Stone Gargoyle', el: 'Earth', hp: 1800, atk: 150, spd: 11, xp: 120, gil: 105, drop: ['core', 0.75, 1], flying: true },
  warden: { name: 'Forest Warden', el: 'Wood', hp: 28000, atk: 315, spd: 9, xp: 900, gil: 1200, drop: ['branch', 1, 3], boss: true,
    special: { name: 'Burning Canopy', power: 400, chance: 0.35, color: '#ff8a2a' },
    phase2: { at: 0.5, el: 'Fire', atk: 1.2, msg: 'The Warden\'s antlers blaze. It is now Fire!' } },
  golem: { name: 'Iron Golem', el: 'Metal', hp: 6500, atk: 305, spd: 6, xp: 300, gil: 260, drop: ['plate', 0.75, 1], armoured: true },
  harpy: { name: 'Storm Harpy', el: 'Metal', hp: 4600, atk: 285, spd: 15, xp: 280, gil: 240, drop: ['feather', 0.75, 1], flying: true },
  vega: { name: 'Vega', el: 'Metal', hp: 36000, atk: 430, spd: 13, xp: 2200, gil: 3500, drop: ['steel', 1, 3], boss: true, vanish: 0.2,
    special: { name: 'Eclipse Beam', power: 680, chance: 0.35, color: '#b06cff', struggle: true },
    phase2: { at: 0.4, atk: 1.2, spd: 1.25, msg: 'Vega drops his cape. He is faster now!' } },
  shade: { name: 'Eclipse Shade', el: 'random', hp: 9000, atk: 400, spd: 12, xp: 600, gil: 520, drop: ['essence', 0.75, 1], flying: true },
  lord: { name: 'Eclipse Lord', el: 'Earth', hp: 56000, atk: 535, spd: 11, xp: 0, gil: 0, drop: ['sun', 1, 3], boss: true, shift: 3, finalBlow: true,
    special: { name: 'Total Eclipse', power: 860, chance: 0.3, color: '#ffffff', turns: 2 },
    phase2: { at: 0.5, atk: 1.15, spd: 1.2, msg: 'The black sun widens. The Eclipse Lord grows stronger!' } }
};

const BACKGROUNDS = { ruins: 'bg_ruins', forest: 'bg_forest', peaks: 'bg_peaks', tower: 'bg_tower', tidewatch: 'bg_tidewatch', ironhold: 'bg_ironhold', shrine: 'bg_shrine', map: 'worldmap' };

/* places on the world map, in the order of the road. x and y are positions on the 960 x 540 screen. */
const PATH = ['tidewatch', 'coast', 'ruins', 'emberwood', 'heartwood', 'ironhold', 'pass', 'summit', 'causeway', 'tower'];
const NODES = {
  tidewatch: { name: 'Tidewatch Village', type: 'town', x: 357, y: 428, inn: 20, shop: ['potion', 'ether', 'antidote', 'revive', 'tent'], wear: ['travel', 'band', 'ring', 'sandals'], chapter: 1, bg: 'tidewatch', about: 'Kai\'s home, a fishing village on the south coast.', who: 'Elder' },
  coast: { name: 'Sunken Coast', type: 'field', x: 178, y: 392, bg: 'ruins', chapter: 1,
    about: 'Fiends crawl out of the sea and the old stones.',
    fights: [['imp'], ['imp', 'crawler'], ['crawler', 'imp', 'imp']], hunt: ['imp', 'crawler'] },
  ruins: { name: 'Coast Ruins', type: 'boss', x: 264, y: 342, bg: 'ruins', boss: 'drake', escort: [], chapter: 1, shrine: 'Water Shrine' },
  emberwood: { name: 'Ember Forest', type: 'field', x: 307, y: 263, bg: 'forest', chapter: 2,
    about: 'The forest smoulders. Something has set the old trees against the living.',
    fights: [['stalker', 'garg'], ['stalker', 'stalker'], ['garg', 'stalker', 'garg']], hunt: ['stalker', 'garg'] },
  heartwood: { name: 'Heartwood', type: 'boss', x: 421, y: 235, bg: 'forest', boss: 'warden', escort: [], chapter: 2, shrine: 'Wood Shrine' },
  ironhold: { name: 'Ironhold', type: 'town', x: 600, y: 120, inn: 60, shop: ['potion', 'hipotion', 'megapotion', 'ether', 'hiether', 'elixir', 'antidote', 'remedy', 'revive', 'kicrystal', 'tent'], wear: ['travel', 'sandals', 'greaves', 'wind', 'band', 'ring', 'locket', 'charm', 'fury'], chapter: 3, bg: 'ironhold', about: 'A mining town high in the Iron Peaks.', who: 'merchant', mats: { ember: 60, shell: 60, thorn: 180, core: 180 } },
  pass: { name: 'Iron Pass', type: 'field', x: 664, y: 170, bg: 'peaks', chapter: 3,
    about: 'Old mine machines walk the pass, and harpies ride the storm above it.',
    fights: [['golem', 'harpy'], ['harpy', 'harpy'], ['golem', 'harpy', 'golem']], hunt: ['golem', 'harpy'] },
  summit: { name: 'Storm Summit', type: 'boss', x: 721, y: 99, bg: 'peaks', boss: 'vega', escort: [], chapter: 3, shrine: 'Metal Shrine' },
  causeway: { name: 'Black Causeway', type: 'field', x: 757, y: 277, bg: 'tower', chapter: 4,
    about: 'A road of black stone under a sky that never clears. Shades of the Eclipse guard it.',
    fights: [['shade', 'shade'], ['shade', 'golem', 'harpy'], ['shade', 'shade', 'shade']], hunt: ['shade', 'golem', 'harpy'] },
  tower: { name: 'Eclipse Tower', type: 'boss', x: 846, y: 206, bg: 'tower', boss: 'lord', escort: [], chapter: 4, shrine: 'Shrine of Five', shrineFirst: true }
};
const CHAPTERS = ['', 'Chapter 1: The Sunken Coast', 'Chapter 2: The Ember Forest', 'Chapter 3: The Iron Peaks', 'Chapter 4: The Eclipse Tower'];

/* story scenes. w = who speaks ('' = the storyteller). */
/* scenes whose lines have been spoken by tools/voice_batch.py */
const VOICED = Object.keys({ intro: 1, meetLyra: 1, preDrake: 1, postDrake: 1, form1: 1, meetRen: 1, preWarden: 1, postWarden: 1, form2: 1, ironhold: 1, preVega: 1, postVega: 1, form3: 1, preTower: 1, form4: 1, preLord: 1, ending: 1 });
const SCENES = {
  intro: { bg: 'tidewatch', lines: [
    { w: '', t: 'For three days the sun over Tidewatch has been going dark, a little more each noon. The fishermen call it the Eclipse.', cam: [700, 150, 1.55, 5200], fx: 'eclipse', snd: 'storm' },
    { w: '', t: 'On the third night, monsters came out of the sea.', cam: [760, 330, 1.5, 2600], fx: ['night', 'shake'], snd: 'storm',
      cast: [{ k: 'imp', x: 700, y: 392, h: 118, from: 'rise', dark: true }, { k: 'crawler', x: 800, y: 424, h: 104, from: 'rise', dark: true }, { k: 'imp', x: 880, y: 380, h: 104, from: 'rise', dark: true }] },
    { w: 'Elder', t: 'Kai! Thank the tides you are alive. They broke the harbour wall. We drove them back, but they will come again.', fx: 'day', clip: 'tidewatch', cast: [{ k: 'kai', x: 330, y: 486, h: 215, from: 'left' }] },
    { w: 'Kai', t: 'Then I will meet them on the coast, before they reach the village.' },
    { w: 'Elder', t: 'Not with a fishing knife. Take this. It lay in the Water Shrine longer than this village has stood.' },
    { w: '', t: 'Kai received the Tideblade. Its edge shines like clear water.', cam: [360, 330, 1.45, 1800], fx: ['flash', 'blade'], snd: 'awaken' },
    { w: 'Elder', t: 'The blade knows Water. Water puts out Fire, remember that. The old books say there are five elements, each one stronger than the next in the circle.' },
    { w: 'Elder', t: 'Go to the Sunken Coast. Rest at the inn when you are hurt, and buy potions before you leave. And Kai: come back.' },
    { w: '', t: 'Kai set out along the coast road, the Tideblade at his side, under a sun that was no longer whole.', cam: [640, 250, 1.12, 4200], fx: 'eclipse', cast: [{ k: 'kai', x: 700, y: 470, h: 150, from: 'left' }] }
  ] },
  meetLyra: { bg: 'ruins', lines: [
    { w: '', t: 'As the imp fell, a ball of fire flew past Kai\'s ear and burst against the rocks behind him.' },
    { w: 'Lyra', t: 'Sorry! That one was meant for the imp. You are quicker than you look.' },
    { w: 'Kai', t: 'You nearly took my head off. Who are you?' },
    { w: 'Lyra', t: 'Lyra. Flame mage, from the academy across the bay. I am following the Eclipse, and it leads to the ruins on this coast.' },
    { w: 'Lyra', t: 'I throw Fire and I can mend wounds. You have a sword that cuts like the sea. Shall we walk together?' },
    { w: '', t: 'Lyra joined the party. She can cast Fire magic and Cure.' },
    { w: '', t: 'With two heroes you can use CHAIN: when both have 2 KI, they fire one great beam together.' }
  ] },
  preDrake: { bg: 'ruins', lines: [
    { w: '', t: 'In the heart of the ruins, something huge lay coiled around the door of the Water Shrine.', clip: 'boss_drake', cam: [540, 290, 1.14, 7000], snd: 'storm', cast: [{ k: 'drake', x: 557, y: 523, h: 408, from: 'fade' }] },
    { w: 'Lyra', t: 'An Armoured Drake. Its scales turn a sword aside. Magic will not care about armour.' },
    { w: 'Kai', t: 'It is Fire. And my blade is Water.' },
    { w: 'Lyra', t: 'Watch its throat. When it glows, it is gathering its breath. GUARD before it lets go.' }
  ] },
  postDrake: { bg: 'shrine', lines: [
    { w: '', t: 'The drake fell, and the shrine door opened by itself.' },
    { w: '', t: 'Inside, a crystal turned slowly above a ring of five pillars. One pillar shone blue. The next began to glow green.' },
    { w: 'Lyra', t: 'It is answering your sword. Step closer, Kai.' }
  ] },
  form1: { bg: 'shrine', lines: [
    { w: '', t: 'Light poured into the Tideblade. Kai felt roots and leaves move in the water of the blade.' },
    { w: '', t: 'Kai evolved to Form 2: Tide and Leaf. He can now cast Wood magic. Wood breaks Earth.', clip: 'kai_form2', cam: [480, 250, 1.16, 7000], fx: ['flash', 'glow'], snd: 'evolve', cast: [{ k: 'kai', x: 480, y: 523, h: 510, from: 'fade' }] },
    { w: 'Lyra', t: 'Five pillars, five elements. If each shrine wakes one, there are more shrines to find. The next glow comes from the forest to the north.' }
  ] },
  meetRen: { bg: 'forest', lines: [
    { w: '', t: 'At the edge of the Ember Forest a knight in blue armour stood alone over three fallen monsters, breathing hard.' },
    { w: 'Ren', t: 'Stay back. The forest is not safe. I am Ren, lancer of the Ironhold guard. My patrol went in two days ago. I am the one who walked out.' },
    { w: 'Kai', t: 'We are going in. The Eclipse woke something in there.' },
    { w: 'Ren', t: 'Then you will want a spear that goes through armour. And I will want two friends who can burn and drown what my spear cannot reach.' },
    { w: '', t: 'Ren joined the party. His spear pierces ARMOURED monsters.' },
    { w: '', t: 'Flying monsters take half damage from swords and spears. Use magic or SPIRIT BURST on them.' }
  ] },
  preWarden: { bg: 'forest', lines: [
    { w: '', t: 'The oldest tree in the forest had pulled its roots out of the ground and was walking.', clip: 'boss_warden', cam: [520, 260, 1.14, 7000], fx: 'shake', snd: 'storm', cast: [{ k: 'warden', x: 528, y: 523, h: 510, from: 'fade' }] },
    { w: 'Ren', t: 'The Forest Warden. It guarded this place for a thousand years. Look at its antlers. Something has set it on fire from the inside.' },
    { w: 'Lyra', t: 'It is Wood now. Metal cuts Wood. But if that fire takes it over, it will change.' }
  ] },
  postWarden: { bg: 'shrine', lines: [
    { w: '', t: 'The fire in the Warden\'s antlers went out. For a moment the great head bowed to them. Then it sank back into the earth.' },
    { w: 'Ren', t: 'It thanked us. I am sure of it.' },
    { w: '', t: 'Under its roots lay the Wood Shrine. A third pillar began to glow, the colour of stone.' }
  ] },
  form2: { bg: 'shrine', lines: [
    { w: '', t: 'Kai evolved to Form 3: Stone Tide. He can now cast Earth magic. Earth swallows Water.', clip: 'kai_form3', cam: [480, 250, 1.16, 7000], fx: ['flash', 'glow'], snd: 'evolve', cast: [{ k: 'kai', x: 480, y: 523, h: 510, from: 'fade' }] },
    { w: 'Ren', t: 'The last two pillars are red and silver. Fire and Metal. Those glows come from my home, the Iron Peaks.' },
    { w: 'Lyra', t: 'Then we go to Ironhold. I hope your town has a good inn.' }
  ] },
  ironhold: { bg: 'ironhold', lines: [
    { w: '', t: 'Ironhold sat high in the mountains, its roofs heavy with snow. The gates opened when the guards saw Ren.' },
    { w: 'Merchant', t: 'Ren! We thought the forest had you. And you bring heroes. Come in, come in. I have Great Potions and Revive Leaves, fresh from the lowlands.' },
    { w: 'Ren', t: 'Any news from the pass?' },
    { w: 'Merchant', t: 'Bad news. The old mine golems are walking again, and a knight in black has taken the summit. He calls himself Vega. He says he serves the Eclipse Lord.' },
    { w: 'Kai', t: 'Then the summit is where we are going.' }
  ] },
  preVega: { bg: 'peaks', lines: [
    { w: '', t: 'A man in black armour waited at the Storm Summit, sitting on the steps of the Metal Shrine as if he owned it.', clip: 'boss_vega', cam: [530, 250, 1.16, 7000], cast: [{ k: 'vega', x: 538, y: 523, h: 499, from: 'fade' }] },
    { w: 'Vega', t: 'So you are the boy with the water sword. Three shrines woken already. My master said you would come.' },
    { w: 'Kai', t: 'Who is your master?' },
    { w: 'Vega', t: 'The Eclipse Lord. He held all five elements once, and he will again. He does not need the sun. Neither will you, when he is finished.' },
    { w: 'Ren', t: 'Careful. He moves too fast to follow, and when he gathers that dark light he fires a beam.' },
    { w: 'Lyra', t: 'If he fires it, we fire back. Save your KI. The side with more KI wins a light clash.' }
  ] },
  postVega: { bg: 'shrine', lines: [
    { w: 'Vega', t: 'Ha. You push back harder than he said. Keep the summit. You will need more than this at the Tower.' },
    { w: '', t: 'Vega stepped backwards off the cliff and was gone into the storm.' },
    { w: '', t: 'In the Metal Shrine the last two pillars lit together, red and silver.' }
  ] },
  form3: { bg: 'shrine', lines: [
    { w: '', t: 'Kai evolved to Form 4: Golden Awakening. He holds all five elements.', clip: 'kai_awake', cam: [480, 250, 1.16, 7000], fx: ['flash', 'glow'], snd: 'awaken', art: { Kai: 'kai_awake' },
      cast: [{ k: 'kai_awake', x: 480, y: 523, h: 510, from: 'fade' }] },   // the sharp painting stands over the living clip, which becomes his aura and the shrine light
    { w: '', t: 'New command: AWAKEN. For 2 KI, Kai burns with golden light: double speed and much more damage for 3 turns, and he may VANISH from an enemy attack.' },
    { w: 'Lyra', t: 'Your hair is glowing. Do not look at me like that, it suits you.' },
    { w: 'Ren', t: 'East of here the mountains end at the Black Causeway. The Tower stands at the end of it.' }
  ] },
  preTower: { bg: 'shrine', lines: [
    { w: '', t: 'At the foot of the Eclipse Tower stood one last shrine, older than the others. All five pillars burned around its crystal.' },
    { w: 'Lyra', t: 'The Shrine of Five. He built his tower on top of it so that no one else could reach it.' },
    { w: 'Kai', t: 'Then he built it badly.' }
  ] },
  form4: { bg: 'shrine', lines: [
    { w: '', t: 'Kai evolved to his final form: Five-Element Ascended. No element is strong against him now.', clip: 'kai_final', cam: [480, 250, 1.16, 7000], fx: ['flash', 'glow'], snd: 'evolve', art: { Kai: 'kai_final' }, cast: [{ k: 'kai_final', x: 480, y: 523, h: 510, from: 'fade' }] },
    { w: '', t: 'New command: SUPER KILL. When all three heroes have full KI, they gather the Five-Element Nova and throw it.' },
    { w: 'Ren', t: 'Whatever is up there, we finish it together.' }
  ] },
  preLord: { bg: 'tower', lines: [
    { w: '', t: 'At the top of the tower the sky was a black sun with a ring of white fire. Beneath it floated the Eclipse Lord.', clip: 'boss_lord', cam: [480, 240, 1.16, 8000], fx: 'shake', snd: 'storm', cast: [{ k: 'lord', x: 480, y: 523, h: 522, from: 'fade' }] },
    { w: 'Eclipse Lord', t: 'Five shrines. Five keys. You carried them all the way up to me, little swordsman. I am grateful.' },
    { w: 'Kai', t: 'I did not bring them for you.' },
    { w: 'Eclipse Lord', t: 'Everything under my sun is brought for me. I will change my element as I please, and no single one of yours will end me.' },
    { w: 'Lyra', t: 'No single one. Did you hear that, Kai? Then we use all five at once.' }
  ] },
  ending: { bg: 'tower', lines: [
    { w: '', t: 'The Five-Element Nova went through the black sun like a stone through glass.' },
    { w: '', t: 'Light came back all at once: over the tower, the mountains, the forest and the sea.' },
    { w: 'Ren', t: 'It is warm. I had forgotten the sun was warm.' },
    { w: 'Lyra', t: 'The academy will never believe this. I am going to write it all down, and I am going to make my part bigger.' },
    { w: 'Kai', t: 'Wait. Look out there, past the sea.' },
    { w: '', t: 'From the top of the tower they could see farther than anyone on the island had ever seen. Far across the water, low on the horizon, hung four more suns. All four were black.' },
    { w: 'Vega', t: 'Now you understand. My master was the first shadow, not the last. There are four more lords, one for each of the elements you carry.' },
    { w: 'Ren', t: 'Vega! You are alive. Whose side are you on?' },
    { w: 'Vega', t: 'Ask me again on the other shore. If you can find a ship.' },
    { w: '', t: 'In Tidewatch, the Elder was waiting on the harbour wall. She had been waiting every day.' },
    { w: 'Elder', t: 'You came back. And you are not staying, are you? I can see it in your face.' },
    { w: 'Kai', t: 'Not yet. There is more sky to mend.' },
    { w: '', t: 'END OF BOOK ONE: THE BLACK SUN. Thank you for playing Eclipse Saga.' },
    { w: '', t: 'Book Two, The Four Dark Suns, is waiting: the ship is ready in the harbour. And every place here stays open: there are hunts to claim, relics to wake, and something old still waiting on the dark shore.' }
  ] }
};

/* who appears beside the words in a story scene */
const PORTRAITS = { Kai: 'kai', Lyra: 'lyra', Ren: 'ren', Suri: 'suri', Tavi: 'tavi', Wick: 'wick', Elder: 'elder', Merchant: 'merchant', Vega: 'vega', 'Eclipse Lord': 'lord', Bram: 'bram', Mira: 'mira', Sato: 'sato', Innkeeper: 'innkeeper', Smith: 'smith', Hale: 'hale', Dorn: 'dorn', Ysa: 'ysa', Tam: 'innkeeper2', Brenna: 'smith2' };

/* what townsfolk say, picked by how far the story has gone */
const TALK = {
  tidewatch: [
    'Elder: The Water Shrine is in the ruins past the Sunken Coast. Something heavy has moved in there.',
    'Elder: A green glow in the north. That is the Ember Forest. Take the forest road past the ruins.',
    'Elder: You have grown, Kai. The sword has changed, and so have you.',
    'Elder: The sun is still dim. Finish it, and come home.',
    'Elder: The sun is back. Sit down, eat something. You have earned it.'
  ],
  ironhold: [
    'Merchant: Golems on the pass are Metal and armoured. Fire melts Metal, and Ren\'s spear goes through the plates.',
    'Merchant: Harpies fly. Do not waste your sword on them. Magic and SPIRIT BURST.',
    'Merchant: They say the knight on the summit fires a beam. Keep your KI for it.',
    'Merchant: Past the summit is the Black Causeway. Nobody who walked it came back to tell me about it.',
    'Merchant: Sunshine on my stall again! Everything half price. No, wait, I did not say that.'
  ]
};
