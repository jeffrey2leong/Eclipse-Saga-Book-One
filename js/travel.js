/* Eclipse Saga - travel between the books.
   THIS FILE IS THE SAME IN EVERY BOOK (js/travel.js). Change it in one book and copy it to the others.

   The heroes belong to the child, not to a book. Everything the party owns is "the pack": the heroes with their levels and
   XP, who fights, Kai's form, Sol, items, materials, weapons and armour, boots and kits, runes, the dragon, the colour of
   Wick's glass, the Sunrise Shards and the time played. The pack goes with the party from book to book. What happened in a
   book's own world (its story, its quests, its opened places) stays in that book's save and is never copied.

   How a voyage works: this book saves itself, then opens the other book with ?from=<this book>. The other book reads this
   book's newest save, takes the pack out of it, and puts it into its own save (or into a new game, if it was never played).
   A book never writes into another book's saves. On the web the books share one site address, so they read each other's
   saves in the browser's store. The Windows launcher reads the saves folder of the book next to it.

   For Windows there is ONE launcher for all the books ("Eclipse Saga.exe", in the folder that holds the book folders).
   The books are then side by side on one address (../Eclipse%20Saga/, ../Eclipse%20Saga%20Book%20Two/, ...), and a voyage
   is a plain link to the other book's folder, as on the web. The saves stay files: each book reads and writes its own
   through api/save, and reads another book's through api/book. (An old launcher that serves one book only is still
   understood: it is asked to start the other book's launcher, see url.) The front page of the one launcher opens a book
   with ?continue: straight into the game, as the Continue button of the title screen does.

   Every save carries a stamp, saga { id, n }. The same id means the same heroes: the save with the higher n has the newer
   pack and replaces the older one. A different id (two adventures that meet, or a save from before this file existed)
   means the two packs are joined and the better of each thing is kept. The book being played always takes the lead. */

const SAGA = {
  site: 'https://jeffrey2leong.github.io',
  books: {
    1: { id: 'eclipse-saga', key: 'eclipseSaga.save.', name: 'Book One', dir: 'Eclipse Saga', web: '/Eclipse-Saga-Book-One/', webOld: '/Games/RPG/Eclipse%20Saga/', land: 'the Sunken Coast' },   // webOld: where Book One was before it had a repository of its own; still looked at, second (see webAddr)
    2: { id: 'eclipse-saga-2', key: 'eclipseSaga2.save.', name: 'Book Two', dir: 'Eclipse Saga Book Two', web: '/Eclipse-Saga-Book-Two/', land: 'the lands of the Four Suns' },
    3: { id: 'eclipse-saga-3', key: 'eclipseSaga3.save.', name: 'Book Three', dir: 'Eclipse Saga Book Three', web: '/Eclipse-Saga-Book-Three/', land: 'the Windward Isles' }
  },
  /* the words of each voyage: [button, small line under it, the line of the travel moment] */
  routes: {
    '1>2': ['Sail to the lands of the Four Suns', 'Book Two. Your whole party sails with you.', 'The ship leaves the harbour of Tidewatch and sails for the lands of the Four Suns.'],
    '1>3': ['Sail to the Windward Isles', 'Book Three. Your whole party sails with you.', 'The ship leaves the harbour of Tidewatch and sails for the Windward Isles.'],
    '2>1': ['Sail back to the Sunken Coast', 'Book One. Your whole party sails with you, to fight and to shop there.', 'The Gull\'s Promise sails back across the sea, to the Sunken Coast.'],
    '2>3': ['Sail on to the Windward Isles', 'Book Three. Your whole party sails with you.', 'The Gull\'s Promise sails on, towards the Windward Isles.'],
    '3>1': ['Fly back to the Sunken Coast', 'Book One. Your whole party flies with you, to fight and to shop there.', 'The airship turns in the sky and flies back, to the Sunken Coast.'],
    '3>2': ['Fly back to the Burning Desert', 'Book Two. Your whole party flies with you, to fight and to shop there.', 'The airship turns in the sky and flies back, to the Burning Desert.']
  },
  /* a voyage that has no words of its own yet: [button, small line under it, the line of the travel moment] */
  plain: { on: ['Sail on', 'Your whole party sails with you.', 'The ship sails on, towards new lands.'], back: ['Sail back', 'Your whole party sails with you.', 'The ship turns and sails back.'] },
  /* what every book must know, so that a hero wears the same boots and has the same numbers in each of them:
     the boots and kits of Books Two and Three, the materials of their lands, and the Spare Key */
  wear: {
    ds_striders: { name: 'Sand Striders', slot: 'b', mods: { spd: 2, def: -0.05 } }, ds_scarf: { name: 'Sunshade Scarf', slot: 'k', mods: { hp: 0.1, mp: 0.15 } },
    ic_badge: { name: 'True Seal Badge', slot: 'k', mods: { def: 0.12, mp: 0.15 } }, ic_cap: { name: 'Clock Winder\'s Cap', slot: 'k', mods: { mag: 0.2, hp: -0.05 } },
    ic_springs: { name: 'Spring-Heel Boots', slot: 'b', mods: { spd: 3, def: 0.05 } }, jg_waders: { name: 'Reed Waders', slot: 'b', mods: { spd: 2, def: 0.05 } },
    jg_satchel: { name: 'Healer\'s Satchel', slot: 'k', mods: { hp: 0.2, mp: 0.15 } }, cn_lens: { name: 'Checker\'s Lens', slot: 'k', mods: { mag: 0.2, mp: 0.15 } },
    cn_fourcrest: { name: 'Crest of Four Suns', slot: 'k', mods: { atk: 0.25, mag: 0.25, hp: 0.15 } },
    wi_grips: { name: 'Bridge Grips', slot: 'b', mods: { spd: 2, def: 0.05 } }, wi_sash: { name: 'Cloud-silk Sash', slot: 'k', mods: { mp: 0.2, spd: 1 } },
    wi_fin: { name: 'Skybreaker Fin', slot: 'k', mods: { atk: 0.18, spd: 2 } }, mf_waders: { name: 'Marsh Waders', slot: 'b', mods: { def: 0.1, spd: 1 } },
    mf_hood: { name: 'Lamp-lighter\'s Hood', slot: 'k', mods: { mag: 0.2, mp: 0.15 } }, mf_keyring: { name: 'Gate Watch Keyring', slot: 'k', mods: { hp: 0.15, def: 0.1 } },
    gt_snowshoes: { name: 'Sled Smith\'s Snowshoes', slot: 'b', mods: { spd: 2, def: 0.06 } }, gt_muffler: { name: 'Bath-house Muffler', slot: 'k', mods: { hp: 0.15, mp: 0.15 } },
    gt_lens: { name: 'Sky-watcher\'s Lens', slot: 'k', mods: { mag: 0.22, mp: 0.1 } }, gt_rimefang: { name: 'Rime Fang', slot: 'k', mods: { atk: 0.22, spd: 1 } },
    mr_waders: { name: 'Salt Waders', slot: 'b', mods: { spd: 2, def: 0.06 } }, mr_glass: { name: 'Star-reader\'s Glass', slot: 'k', mods: { mag: 0.2, mp: 0.15 } },
    mr_band: { name: 'Second-Look Band', slot: 'k', mods: { atk: 0.22, mag: 0.22, hp: 0.05 } }, ng_cloudboots: { name: 'Cloudwalker Boots', slot: 'b', mods: { spd: 3, def: 0.05 } },
    ng_gardenhat: { name: 'Gardener\'s Hat', slot: 'k', mods: { hp: 0.15, mp: 0.2 } }, ng_rootband: { name: 'Thousand-Root Band', slot: 'k', mods: { atk: 0.2, def: 0.1 } },
    ng_nightlantern: { name: 'Night Lantern', slot: 'k', mods: { atk: 0.25, mag: 0.25, hp: 0.2 } }, ng_leaf: { name: 'Leaf of the Sun Tree', slot: 'k', mods: { hp: 0.1, mp: 0.1, atk: 0.1, mag: 0.1 } }
  },
  mats: {
    ds_glass: 'Desert Glass', ds_coal: 'Red Sun Coal', ic_cog: 'Brass Cog', ic_spring: 'Tempered Spring', jg_moss: 'Glowmoss', jg_pearl: 'Rain Pearl', cn_sunstone: 'Gold Sunstone', cn_shard: 'Echo Shard',
    wi_silk: 'Cloud-silk', wi_skysteel: 'Skysteel', mf_fogsilver: 'Fogsilver', mf_brass: 'Lock-brass', gt_frostglass: 'Frostglass', gt_springstone: 'Spring-stone', mr_starsalt: 'Starsalt', mr_shard: 'Mirror Shard',
    ng_glass: 'Jar Glass', ng_bark: 'Sun Bark'
  },
  items: { sparekey: { name: 'Spare Key', desc: 'Opens a padlock: cures Silence on one hero. Battle only.', price: 900, cure: ['silence'], max: 5, jar: true } }
};
/* a book learns what it does not know yet (its own tables always win; nothing added here is sold in its shops) */
if (typeof WEAR !== 'undefined') Object.keys(SAGA.wear).forEach(k => { if (!Object.prototype.hasOwnProperty.call(WEAR, k)) WEAR[k] = Object.assign({ price: 0 }, SAGA.wear[k]); });
if (typeof MATS !== 'undefined') Object.keys(SAGA.mats).forEach(k => { if (!Object.prototype.hasOwnProperty.call(MATS, k)) MATS[k] = SAGA.mats[k]; });
if (typeof ITEMS !== 'undefined') Object.keys(SAGA.items).forEach(k => { if (!Object.prototype.hasOwnProperty.call(ITEMS, k)) ITEMS[k] = Object.assign({ far: true }, SAGA.items[k]); });   // far: from another book, so it is listed only when the party holds one
const Travel = {
  SLOTS: ['auto', '1', '2', '3'],
  PACK: ['party', 'team', 'form', 'gil', 'items', 'mats', 'gear', 'own', 'wear', 'dragon', 'secs', 'evo', 'glass', 'shards', 'sky'],   // evo: the heroes who have evolved in their own chapter (the hero stories); glass, shards, sky: Wick's glass, the Sunrise Shards and the Sky Charts skill (Book Three)
  SKY: ['grid', 'compass', 'distance', 'sum', 'fuel', 'storm', 'shortest'],      // the badges of the Sky Charts
  ELS: ['Wood', 'Fire', 'Earth', 'Metal', 'Water'],
  SHARDS: ['wi_shard', 'mf_shard', 'gt_shard', 'mr_shard', 'ng_shard'],
  NS: Object.keys(SAGA.books).map(Number),       // the numbers of the books
  seen: {},                           // the saves found on this device, by book (see scan)
  there: {},                          // is each other book on this device (the Windows launcher) or on this site (web)? See look
  addr: {},                           // on the web: the address of each other book
  busy: false,
  bg: null,                           // set by each book: the picture behind the travel moment

  /* ---------- small tools ---------- */
  int(v, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(Number(v) || 0))); },
  key(k) { return typeof k === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(k); },
  has(o, k) { return !!o && typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); },
  obj(o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; },
  /* a list of how many of each thing: only sound names, whole numbers above zero */
  /* small loose values, kept as they are: whole or broken numbers, and short plain words */
  loose(o) { const out = {}; Object.keys(this.obj(o)).slice(0, 40).forEach(k => { const v = o[k]; if (this.key(k) && Object.keys(out).length < 16 && ((typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && /^[A-Za-z0-9 _.-]{0,40}$/.test(v)))) out[k] = v; }); return out; },
  /* a hero as the pack carries one, and the weapon, armour, boots, kit and rune of a hero */
  hero(m) { return { id: m.id, lvl: this.int(m.lvl, 1, 99), xp: this.int(m.xp, 0, 1e7), hp: this.int(m.hp, 0, 1e6), mp: this.int(m.mp, 0, 1e6), od: this.int(m.od, 0, 100) }; },
  worn(g) { g = this.obj(g); const o = { w: this.int(g.w, 0, 9), a: this.int(g.a, 0, 9), b: this.key(g.b) ? g.b : null, k: this.key(g.k) ? g.k : null }; if (this.key(g.r)) o.r = g.r; return o; },
  /* the heroes a book has put aside because it does not know them (see close) */
  aside(a) { const out = []; (Array.isArray(this.obj(a).heroes) ? a.heroes : []).slice(0, 12).forEach(h => { if (h && this.key(h.id) && !out.some(x => x.id === h.id)) out.push(Object.assign(this.hero(h), { gear: this.worn(h.gear), own: { w: this.int(this.obj(h.own).w, 0, 9), a: this.int(this.obj(h.own).a, 0, 9) } })); }); return out; },
  name(n) { return (SAGA.books[n] && SAGA.books[n].name) || 'the next book'; },
  route(a, b) { return SAGA.routes[a + '>' + b] || (b > a ? SAGA.plain.on : SAGA.plain.back); },
  counts(o) { const out = {}; Object.keys(this.obj(o)).slice(0, 300).forEach(k => { const n = this.int(o[k], 0, 999); if (this.key(k) && n > 0) out[k] = n; }); return out; },
  me() { const id = typeof GAME_ID !== 'undefined' ? GAME_ID : ''; return this.NS.find(n => SAGA.books[n].id === id) || 0; },
  bookOf(id) { return this.NS.find(n => SAGA.books[n].id === id) || 0; },
  off() { return typeof location === 'undefined' || location.protocol === 'file:' || !this.me(); },
  newId() { let s = ''; while (s.length < 10) s += Math.floor(Math.random() * 36).toString(36); return s; },
  sagaOf(v) { const o = this.obj(v); return { id: typeof o.id === 'string' && /^[a-z0-9]{6,16}$/.test(o.id) ? o.id : '', n: this.int(o.n, 0, 1e9) }; },
  /* every save is stamped as it is written (see saveText in game.js) */
  stamp(g) { if (g) { g.saga = this.sagaOf(g.saga); if (!g.saga.id) g.saga.id = this.newId(); this.carry(g); } return g; },
  /* Wick's glass and the Sunrise Shards are also written into away.more, as small loose values. A book that does not know
     them (a copy of Book One or Two from before Book Three was out) reads another book's save without its tables: it finds
     the two values there, keeps them in its own away.more, and so carries them on to the next book (see packOf and close).
     Only what such a book could not guess is written: a glass that is not Fire (the colour Wick begins with), and shards
     when there are any. So a party that has never been in Book Three has nothing in away for them. */
  carry(g) {
    const sh = Math.max(this.int(g.shards, 0, 5), this.SHARDS.filter(f => g.flags && g.flags[f]).length), glass = this.ELS.includes(g.glass) && g.glass !== 'Fire' ? g.glass : '';
    const away = Object.assign({}, this.obj(g.away)), more = Object.assign({}, this.loose(away.more));
    if (glass) more.glass = glass; else delete more.glass;
    if (sh) more.shards = sh; else delete more.shards;
    if (Object.keys(more).length) away.more = more; else delete away.more;
    if (Object.keys(away).length) g.away = away; else delete g.away;
  },

  /* ---------- the pack ---------- */
  /* the pack inside any book's saved game, read without knowing that book's tables: every value is checked for shape only */
  packOf(s) {
    s = this.obj(s); const a = this.obj(s.away), p = {}, I = (v, lo, hi) => this.int(v, lo, hi);
    const aside = this.aside(a);                                       // heroes this book does not know travel with the others
    p.party = (Array.isArray(s.party) ? s.party : []).filter(m => m && this.key(m.id)).slice(0, 12).map(m => this.hero(m));
    aside.forEach(h => { if (p.party.length < 12 && !p.party.some(m => m.id === h.id)) p.party.push(this.hero(h)); });
    if (Array.isArray(s.team)) p.team = s.team.filter(id => this.key(id)).slice(0, 3);
    p.form = I(s.form, 0, 4); p.gil = I(s.gil, 0, 9999999); p.secs = I(s.secs, 0, 1e9);
    ['items', 'mats', 'wear'].forEach(kind => { const mine = this.counts(s[kind]), kept = this.counts(a[kind]); Object.keys(kept).forEach(k => { mine[k] = Math.max(mine[k] || 0, kept[k]); }); p[kind] = mine; });
    p.gear = {}; p.own = {};
    Object.keys(this.obj(s.gear)).filter(id => this.key(id)).slice(0, 12).forEach(id => {
      const g = this.obj(s.gear[id]), w = this.obj(this.obj(a.worn)[id]), slot = k => (this.key(g[k]) ? g[k] : this.key(w[k]) ? w[k] : null);
      const hi = this.obj(this.obj(a.grade)[id]);                      // a grade this book could not hold (see close)
      p.gear[id] = { w: Math.max(I(g.w, 0, 9), I(hi.w, 0, 9)), a: Math.max(I(g.a, 0, 9), I(hi.a, 0, 9)), b: slot('b'), k: slot('k') }; if (slot('r')) p.gear[id].r = slot('r');
    });
    Object.keys(this.obj(s.own)).filter(id => this.key(id)).slice(0, 12).forEach(id => { const o = this.obj(s.own[id]), hi = this.obj(this.obj(a.grade)[id]); p.own[id] = { w: Math.max(I(o.w, 0, 9), I(hi.w, 0, 9)), a: Math.max(I(o.a, 0, 9), I(hi.a, 0, 9)) }; });
    aside.forEach(h => { if (!this.has(p.gear, h.id)) p.gear[h.id] = h.gear; if (!this.has(p.own, h.id)) p.own[h.id] = h.own; });
    const d = s.dragon;
    p.dragon = d && typeof d === 'object' ? { stage: I(d.stage, 0, 3), fed: I(d.fed, 0, 9999), wins: I(d.wins, 0, 99), food: this.counts(d.food), skill: I(d.skill, 0, 100), badges: {} } : null;
    if (p.dragon) { Object.keys(p.dragon.food).forEach(k => { p.dragon.food[k] = I(d.food[k], 0, 9999); }); Object.keys(this.obj(d.badges)).slice(0, 40).forEach(k => { if (this.key(k) && d.badges[k]) p.dragon.badges[k] = true; }); }
    const evo = this.counts(s.evo); if (Object.keys(evo).length) p.evo = evo;      // a hero who has evolved is evolved in every book
    p.more = this.loose(a.more);                                     // values no table of this book knows (see close)
    /* Wick's glass and the Sunrise Shards: this save's own, or the ones a book that did not know them kept in away.more */
    const glass = this.ELS.includes(s.glass) ? s.glass : this.ELS.includes(p.more.glass) ? p.more.glass : ''; if (glass) p.glass = glass;
    p.shards = Math.max(I(s.shards, 0, 5), I(p.more.shards, 0, 5), this.SHARDS.filter(f => s.flags && s.flags[f]).length);
    delete p.more.glass; delete p.more.shards;
    if (s.sky && typeof s.sky === 'object') { p.sky = { skill: I(s.sky.skill, 0, 100), badges: {} }; this.SKY.forEach(k => { if (this.obj(s.sky.badges)[k]) p.sky.badges[k] = true; }); }
    return p;
  },
  /* a book's own world with a pack put into it. The book's cleanState then checks every value against its own tables. */
  stateWith(base, pack) {
    const s = Object.assign({}, base); delete s.away;
    this.PACK.forEach(k => { if (pack[k] !== undefined && pack[k] !== null) s[k] = JSON.parse(JSON.stringify(pack[k])); });
    const mine = this.counts(base.evo); Object.keys(mine).forEach(k => { s.evo = Object.assign({}, s.evo); s.evo[k] = Math.max(mine[k], this.int(s.evo[k], 0, 9)); });   // an evolution this book holds is never lost to an older pack
    const more = this.loose(pack.more); Object.keys(more).forEach(k => { if (!(k in s)) s[k] = more[k]; });      // never in place of anything of the book's own
    return s;
  },
  /* two adventures meet: the better of each thing is kept (a is this book's own pack, b the one that arrives) */
  mergePacks(a, b) {
    const out = JSON.parse(JSON.stringify(b)), max = (x, y) => Math.max(x || 0, y || 0);
    a.party.forEach(m => { const o = out.party.find(x => x.id === m.id); if (!o) out.party.push(Object.assign({}, m)); else if (m.lvl > o.lvl || (m.lvl === o.lvl && m.xp > o.xp)) Object.assign(o, m); });
    if (!out.team && a.team) out.team = a.team.slice();
    out.form = max(a.form, b.form); out.gil = max(a.gil, b.gil); out.secs = max(a.secs, b.secs); out.more = Object.assign({}, this.loose(a.more), this.loose(b.more));
    out.evo = Object.assign({}, this.counts(a.evo), this.counts(b.evo)); if (!Object.keys(out.evo).length) delete out.evo;
    out.shards = max(a.shards, b.shards); if (!out.glass && a.glass) out.glass = a.glass;
    if (a.sky) { if (!out.sky) out.sky = JSON.parse(JSON.stringify(a.sky)); else { out.sky.skill = max(a.sky.skill, out.sky.skill); Object.assign(out.sky.badges, a.sky.badges); } }
    ['items', 'mats', 'wear'].forEach(kind => { Object.keys(a[kind]).forEach(k => { out[kind][k] = max(a[kind][k], out[kind][k]); }); });
    Object.keys(a.gear).forEach(id => { const g = a.gear[id], o = out.gear[id]; if (!o) { out.gear[id] = Object.assign({}, g); return; } o.w = max(g.w, o.w); o.a = max(g.a, o.a); ['b', 'k', 'r'].forEach(k => { if (!o[k] && g[k]) o[k] = g[k]; }); });
    Object.keys(a.own).forEach(id => { const g = a.own[id], o = out.own[id]; if (!o) out.own[id] = Object.assign({}, g); else { o.w = max(g.w, o.w); o.a = max(g.a, o.a); } });
    if (a.dragon) {
      if (!out.dragon) out.dragon = JSON.parse(JSON.stringify(a.dragon));
      else { const d = out.dragon, e = a.dragon; ['stage', 'fed', 'wins', 'skill'].forEach(k => { d[k] = max(d[k], e[k]); }); Object.keys(e.food).forEach(k => { d.food[k] = max(d.food[k], e.food[k]); }); Object.assign(d.badges, e.badges); }
    }
    return out;
  },
  /* cleanState of every book starts with open and ends with close.
     open: what this book once put aside as unknown is laid beside the rest again (the book may know it by now). */
  open(s0) {
    const s = Object.assign({}, s0), a = this.obj(s0.away);
    ['items', 'mats', 'wear'].forEach(kind => { const kept = this.counts(a[kind]); if (!Object.keys(kept).length) return; const mine = Object.assign({}, this.obj(s0[kind])); Object.keys(kept).forEach(k => { mine[k] = Math.max(this.int(mine[k], 0, 999), kept[k]); }); s[kind] = mine; });
    const worn = this.obj(a.worn);
    if (Object.keys(worn).length && s0.gear && typeof s0.gear === 'object') {
      s.gear = Object.assign({}, s0.gear);
      Object.keys(worn).forEach(id => { if (!this.has(s.gear, id) || !s.gear[id]) return; const g = s.gear[id] = Object.assign({}, s.gear[id]), w = this.obj(worn[id]); ['b', 'k', 'r'].forEach(k => { if (!g[k] && this.key(w[k])) g[k] = w[k]; }); });
    }
    const aside = this.aside(a);                                       // the heroes put aside stand with the party again, with all they wear
    if (aside.length && Array.isArray(s0.party)) {
      s.party = s0.party.slice(); s.gear = Object.assign({}, this.obj(s.gear)); s.own = Object.assign({}, this.obj(s0.own));
      aside.forEach(h => { if (s.party.some(m => m && m.id === h.id)) return; s.party.push(this.hero(h)); if (!this.has(s.gear, h.id)) s.gear[h.id] = h.gear; if (!this.has(s.own, h.id)) s.own[h.id] = h.own; });
    }
    const more = this.loose(a.more); Object.keys(more).forEach(k => { if (!(k in s)) s[k] = more[k]; });
    return s;
  },
  /* close: whatever no table of this book knows is kept, untouched, in away. It goes back into the pack on the next voyage.
     That is true of a whole hero as well: a hero of a book that this one has never heard of waits in away.heroes with level,
     XP and everything worn, takes no part here, and sails on with the party. A small loose value (a number, a short word)
     that this book has no place for is kept in away.more in the same way. */
  close(s, out) {
    const away = {};
    [['items', typeof ITEMS !== 'undefined' ? ITEMS : {}], ['mats', typeof MATS !== 'undefined' ? MATS : {}], ['wear', typeof WEAR !== 'undefined' ? WEAR : {}]].forEach(x => {
      const c = this.counts(s[x[0]]); Object.keys(c).forEach(k => { if (!this.has(x[1], k)) (away[x[0]] = away[x[0]] || {})[k] = c[k]; });
    });
    const wear = typeof WEAR !== 'undefined' ? WEAR : {}, runes = typeof RUNES !== 'undefined' ? RUNES : {};
    Object.keys(this.obj(out.gear)).forEach(id => { const g = this.obj(this.obj(s.gear)[id]); [['b', wear], ['k', wear], ['r', runes]].forEach(x => { const v = g[x[0]]; if (this.key(v) && !this.has(x[1], v)) ((away.worn = away.worn || {})[id] = away.worn[id] || {})[x[0]] = v; }); });
    /* a weapon or armour grade above this book's own top (a relic woken in another book): the hero uses this book's best here, and the true grade is kept */
    const kept = this.obj(this.obj(s.away).grade);
    Object.keys(this.obj(out.gear)).forEach(id => { const g = this.obj(this.obj(s.gear)[id]), o = this.obj(this.obj(s.own)[id]), k = this.obj(kept[id]), og = out.gear[id], oo = this.obj(this.obj(out.own)[id]);
      ['w', 'a'].forEach(x => { const top = Math.max(this.int(g[x], 0, 5), this.int(o[x], 0, 5), this.int(k[x], 0, 5)); /* 5: a relic, the highest grade in the saga */ if (top > Math.max(this.int(og[x], 0, 9), this.int(oo[x], 0, 9))) ((away.grade = away.grade || {})[id] = away.grade[id] || {})[x] = top; }); });
    const known = typeof HEROES !== 'undefined' ? HEROES : {}, aside = [];
    (Array.isArray(s.party) ? s.party : []).forEach(m => {
      if (!m || !this.key(m.id) || this.has(known, m.id) || aside.length >= 12 || aside.some(h => h.id === m.id)) return;
      const g = this.worn(this.obj(s.gear)[m.id]), o = this.obj(this.obj(s.own)[m.id]);
      aside.push(Object.assign(this.hero(m), { gear: g, own: { w: Math.max(g.w, this.int(o.w, 0, 9)), a: Math.max(g.a, this.int(o.a, 0, 9)) } }));
    });
    if (aside.length) away.heroes = aside;
    const more = {}; Object.keys(this.obj(s)).forEach(k => { if (!this.has(out, k) && !this.PACK.includes(k) && k !== 'away' && k !== 'saga') more[k] = s[k]; });
    if (Object.keys(this.loose(more)).length) away.more = this.loose(more);
    if (Object.keys(away).length) out.away = away;
    out.saga = this.sagaOf(s.saga);
    return out;
  },

  /* ---------- the saves on this device ---------- */
  async read(n, slot) {
    if (this.off() || !this.SLOTS.includes(slot) || !SAGA.books[n]) return null;
    if (n === this.me()) return Store.get(slot);
    if (Store.disk) { try { const r = await fetch('api/book/' + n + '/' + slot, { cache: 'no-store' }); return r.ok ? await r.text() : null; } catch (e) { return null; } }
    try { return localStorage.getItem(SAGA.books[n].key + slot); } catch (e) { return null; }
  },
  info(text, n, slot) {
    try {
      if (typeof text !== 'string' || text.length > 300000) return null;
      const o = JSON.parse(text), s = o && o.game === SAGA.books[n].id && o.state; if (!s || !Array.isArray(s.party) || !s.party.some(m => m && m.id === 'kai')) return null;
      return { book: n, slot, when: this.int(o.when, 0, 9e15), done: !!(s.flags && s.flags.done), saga: this.sagaOf(s.saga), saved: o };
    } catch (e) { return null; }
  },
  async scan() {
    const seen = {}; this.NS.forEach(n => { seen[n] = []; });
    if (!this.off()) for (const n of this.NS) for (const sl of this.SLOTS) { const x = this.info(await this.read(n, sl), n, sl); if (x) seen[n].push(x); }
    this.seen = seen; await this.look(); return seen;
  },
  /* Is the other book here at all? The Windows launcher looks for the folder beside this one; on the web the book is
     asked for at its public place, then beside this one. It is asked once for each page. A book that is not here is shown
     as locked ("not here yet"), never as a button that leads nowhere. A book counts as here only when that was answered
     with a clear yes: when the question could not be asked, it is asked again at the next look. */
  async look() {
    if (this.off()) return;
    for (const n of this.NS) {
      if (n === this.me() || this.there[n] !== undefined) continue;
      if (Store.disk) {
        try {
          const r = await fetch('api/there/' + n, { cache: 'no-store' }), j = r.ok ? await r.json() : null; this.there[n] = !!j && j.there === true;
          if (this.there[n] && j.beside === true) this.addr[n] = this.beside(n);      // one launcher for all the books: the book is in the folder beside this one, on this same address
        } catch (e) { /* asked again next time */ }
      }
      else { this.addr[n] = await this.webAddr(n); this.there[n] = !!this.addr[n]; }
    }
  },
  present(n) { return !!SAGA.books[n] && this.there[n] === true; },
  /* the address of a book in the folder beside this one, on this same address */
  beside(n) { return new URL('../' + encodeURIComponent(SAGA.books[n].dir) + '/', location.href).href; },
  async webAddr(n) {
    for (const u of [SAGA.books[n].web, SAGA.books[n].webOld, '../' + encodeURIComponent(SAGA.books[n].dir) + '/'].filter(Boolean)) {
      try { const r = await fetch(u + 'js/travel.js', { method: 'HEAD', cache: 'no-store' }); if (r.ok) return new URL(u, location.href).href; } catch (e) { /* try the next place */ }
    }
    return '';
  },
  /* is save a newer than save b? The same heroes: the higher stamp. Otherwise: the later clock. */
  newer(a, b) { return a.saga.id && a.saga.id === b.saga.id && a.saga.n !== b.saga.n ? a.saga.n > b.saga.n : a.when > b.when; },
  best(n) { return (this.seen[n] || []).slice().sort((a, b) => (this.newer(a, b) ? -1 : 1))[0] || null; },
  top() { let n = 0; this.NS.forEach(b => (this.seen[b] || []).forEach(x => { n = Math.max(n, x.saga.n); })); return n; },
  /* the game being played takes the lead: its pack is the newest on this device from now on */
  async lead() { if (!G) return; const g = G; await this.scan(); if (G !== g) return; this.stamp(G); G.saga.n = Math.max(G.saga.n, this.top()) + 1; },
  /* the old autosave is kept once more, in slot "back", before anything replaces it */
  keep() { const x = this.off() ? null : (this.seen[this.me()] || []).find(y => y.slot === 'auto'); return x ? Store.set('back', JSON.stringify(x.saved)) : Promise.resolve(false); },   // as the last scan read it: nothing written since can get in
  /* the newest save, in any book, of the same heroes as this one */
  freshest(x) { let f = x; if (x.saga.id) this.NS.forEach(b => (this.seen[b] || []).forEach(y => { if (y.saga.id === x.saga.id && y.saga.n > f.saga.n) f = y; })); return f; },

  /* this book's saved game (own) with the pack of another book's save (src) */
  join(own, src) {
    const same = !!src.saga.id && src.saga.id === own.saga.id; let pack = this.packOf(src.saved.state);
    if (same && src.saga.n <= own.saga.n) return null;                 // this book already has the newer pack
    if (!same) pack = this.mergePacks(this.packOf(own.saved.state), pack);
    const st = cleanState({ state: this.stateWith(own.saved.state, pack) }); if (!st) return null;
    st.saga = { id: src.saga.id || own.saga.id || this.newId(), n: Math.max(src.saga.n, own.saga.n, this.top()) + 1 };
    return st;
  },
  /* a new game of this book that begins with the pack of another book's save */
  begin(src) {
    const st = cleanState({ state: this.stateWith(newState(), this.packOf(src.saved.state)) }); if (!st) return null;
    st.saga = { id: src.saga.id || this.newId(), n: Math.max(src.saga.n, this.top()) + 1 };
    return st;
  },
  heal(g) { g.party.forEach(m => { const st = statsFor(g, m); m.hp = st.hp; m.mp = st.mp; }); },

  /* Continue on the title screen: this book's autosave, with the newer pack if the same heroes have been in another book since */
  async resume() {
    await this.scan(); const me = this.me(), own = (this.seen[me] || []).find(x => x.slot === 'auto');
    const src = own ? this.freshest(own) : null, st = src && src !== own && src.book !== me ? this.join(own, src) : null;
    if (!st) return loadFrom('auto');
    await this.keep(); G = st; this.heal(G); closeModal(); autosave(); showMap();
    toast('Your party is back from ' + this.name(src.book) + ', with everything it earned there.');
  },
  /* the page was opened by a voyage (?from=2): load at once, with the pack that has just arrived. No title screen. */
  async boot(title) {
    const q = typeof location !== 'undefined' ? location.search : '', m = /[?&]from=(\d)\b/.exec(q), from = m ? Number(m[1]) : 0;
    if (this.off()) return title();
    await this.scan();
    /* opened by "Continue your adventure" on the front page (?continue): straight into the game, as Continue on the title screen does */
    if (/[?&]continue\b/.test(q) && (this.seen[this.me()] || []).some(x => x.slot === 'auto')) { try { await this.resume(); } catch (e) { /* the title screen, then */ } return G ? undefined : title(); }
    if (!SAGA.books[from] || from === this.me()) return title();
    try { if (await this.land(from)) return; } catch (e) { /* fall through to the title screen */ }
    return title();
  },
  async land(from) {
    const me = this.me(), src = this.best(from); if (!src) return false;
    const own = (this.seen[me] || []).find(x => x.slot === 'auto') || this.best(me);
    let st = null, first = false, joined = false;
    if (own) { st = this.join(own, src); joined = !!st; if (!st) st = cleanState(own.saved); }      // not joined: the page was loaded again, this book already has the pack
    else { if (from < me && !(src.done && from === me - 1)) return false; st = this.begin(src); first = true; }   // a later book begins only when the book before it is cleared
    if (!st) return false;
    if (joined) await this.keep();
    G = st; if (joined || first) this.heal(G);
    if (first) { if (typeof travelBegin === 'function') travelBegin(src); else { G.node = G.town = homeTown(); enterNode(G.node); } }
    else { G.at = null; G.node = G.town; autosave(); showTown(G.town); }
    if (joined || first) toast('Your party has arrived from ' + this.name(from) + '.');
    return true;
  },

  /* ---------- the voyage ---------- */
  /* where the party can go from here: back to an earlier book always; on to the next book when this one is cleared;
     and to any book it has already been in */
  ways() {
    const me = this.me(), out = []; if (!G || this.off() || G.solo) return out;      // G.solo: no voyage in the middle of a hero's own story
    this.NS.forEach(n => {
      if (n === me) return; const there = (this.seen[n] || []).length > 0, r = this.route(me, n);
      if (!this.present(n)) { if (n < me || there || n === me + 1) out.push({ n, shut: true, text: r[0], small: this.name(n) + ' is not here yet.' }); return; }
      if (n < me || there || (n === me + 1 && G.flags && G.flags.done)) out.push({ n, there, text: r[0], small: r[1] });
      else if (n === me + 1) out.push({ n, shut: true, text: r[0], small: 'Not yet. First finish ' + SAGA.books[me].name + '.' });
    });
    return out;
  },
  /* the words on a way that is open: where it goes, and the name of the book when it has one */
  label(w) { return w.text + (SAGA.books[w.n].name ? ' (' + SAGA.books[w.n].name + ')' : ''); },
  /* the buttons, for a ship screen */
  buttons() {
    return this.ways().map(w => '<button ' + (w.shut ? 'disabled' : 'class="primary" onclick="Travel.go(' + w.n + ')"') + '>' + this.label(w) + '<small>' + w.small + '</small></button>').join('');
  },
  /* the title screen of a finished book: one big button that goes on to the next book */
  titleButton() {
    const me = this.me(), own = (this.seen[me] || []).find(x => x.slot === 'auto'), n = me + 1;
    if (this.off() || !own || !own.done || !this.present(n) || (own.saved.state && own.saved.state.solo) || (typeof TEST_TOOLS !== 'undefined' && TEST_TOOLS)) return '';     // the test title (local only) has two more buttons already
    return '<button class="primary" style="font-size:13.5px" onclick="Travel.fromTitle(' + n + ')">Continue in ' + this.name(n) + '</button>';
  },
  /* the title screen: one quiet link to the main page on GitHub; when this book is finished it asks for a star */
  gitLine() {
    const own = (this.seen[this.me()] || []).find(x => x.slot === 'auto'), done = !!(own && own.done);
    return ' &middot; <a href="https://github.com/jeffrey2leong/Games" target="_blank" rel="noopener">' + (done ? 'Enjoyed it? A star on GitHub is appreciated' : 'Source and more games on GitHub') + '</a>';
  },
  async fromTitle(n) { const p = parseSave(await Store.get('auto')); if (!p || this.busy) return; G = p.state; this.go(n); },
  /* the box at the end of a book: the same button */
  endButton() {
    const n = this.me() + 1; if (this.off() || !G || !G.flags || !G.flags.done || !this.present(n)) return '';
    return '<button class="inline primary" onclick="Travel.go(' + n + ')">Continue in ' + this.name(n) + '</button>';
  },
  /* the address of another book. One launcher for all the books: the folder beside this one, on this same address (see look).
     An old launcher of one book: it finds (or starts) the launcher of the book next to it. On the web: the book is asked
     for at its public place, then beside this one. */
  async url(n) {
    if (Store.disk && this.addr[n]) return this.addr[n];
    if (Store.disk) { try { const r = await fetch('api/travel/' + n, { method: 'POST' }), j = r.ok ? await r.json() : null; return j && typeof j.url === 'string' && /^http:\/\/localhost:\d+\/$/.test(j.url) ? j.url : ''; } catch (e) { return ''; } }
    return this.addr[n] || this.webAddr(n);
  },
  moment(line) {
    closeModal(); if (typeof Town3D !== 'undefined' && Town3D.ok && Town3D.leave) Town3D.leave();
    setMode('voyage'); if (this.bg) screenBg = this.bg;
    $('screen').innerHTML = '<div class="win" style="left:180px;top:392px;width:600px;padding:16px 20px;font-size:17px;line-height:1.45;text-align:center;border-color:#ffe14a">' + line + '</div>';
  },
  async go(n) {
    const me = this.me(), w = this.ways().find(x => x.n === n && !x.shut); if (this.busy || !w || (typeof rush !== 'undefined' && rush)) return;
    this.busy = true; const t0 = Date.now(), back = () => { this.busy = false; G.node = G.town; showTown(G.town); };
    try {
      this.moment(this.route(me, n)[2]); if (typeof sound === 'function') sound('step');
      await this.lead(); G.at = null;
      if (!(await Store.set('auto', saveText()))) { back(); toast('The game could not be saved, so the ship stays here.'); return; }
      const url = await this.url(n);
      if (!url) { back(); this.missing(n); return; }
      await new Promise(r => setTimeout(r, Math.max(0, 1700 - (Date.now() - t0))));
      location.href = url + '?from=' + me;
    } catch (e) { back(); }
  },
  missing(n) {
    const b = SAGA.books[n], nm = this.name(n), web = !!b.name && Store.disk && typeof navigator !== 'undefined' && navigator.onLine;
    openModal('<h2>' + nm.charAt(0).toUpperCase() + nm.slice(1) + ' is not on this computer yet</h2><p>Ask a grown-up to put ' + nm + ' next to this game. Your game is saved.</p>' +
      (web ? '<p><button class="inline" onclick="window.open(\'' + SAGA.site + b.web + '\')">Play ' + nm + ' on the web</button> <small>The web game keeps its own saves.</small></p>' : '') +
      '<p><button class="inline primary" onclick="closeModal()">Stay here</button></p>');
  }
};
