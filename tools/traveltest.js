/* Travel between the books, tested in Node (no browser):  node tools/traveltest.js
   THIS FILE IS THE SAME IN BOOKS ONE AND TWO. It loads Book One and Book Two from the folders beside each other, with one
   pretend browser store for both (as on the web, where they share one site address), and checks:
   the pack round trip One -> Two -> One -> Two, things no book knows (away) and whole heroes no book knows, a damaged
   save, two adventures that meet, a book opened from its own icon after a voyage, the backup slot, Book Three when it
   is not here ("not here yet"), and a level 47 party in Book One.
   Then the Windows launcher: ONE launcher for all the books, which serves them side by side on one address (a pretend launcher
   answers the pages here): the saves are files, a voyage is a plain link to the folder beside, and the front page's
   "Continue your adventure" (?continue) goes straight into the game. An old launcher of one book is still understood.
   The last part, THREE BOOKS, runs when the folder of Book Three is beside the other two: the way forward opens only when
   the rule says so; a party of all seven heroes (Tavi and Wick among them, plain and evolved, with their relic weapons,
   Wick's glass, the Sunrise Shards and the Sky Charts skill) travels Three -> One -> Two -> Three and stands whole in every
   book, with the same numbers, and comes back the same plus what it earned; a save written by v1.1.1 of these books, in
   which Tavi and Wick waited aside, gives them back to the party; and a hero that no book knows is still kept safe.
   It reads the game files only. It writes nothing to disk. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..'), DIRS = { 1: 'Eclipse Saga', 2: 'Eclipse Saga Book Two', 3: 'Eclipse Saga Book Three' };
function fakeEl() {
  const el = { style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, children: [], dataset: {}, innerHTML: '', textContent: '', value: '',
    getContext() { return new Proxy({}, { get: (t, k) => (k in t ? t[k] : (k === 'canvas' ? el : k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: [] }) : () => {})), set: (t, k, v) => { t[k] = v; return true; } }); },
    appendChild(c) { return c; }, removeChild() {}, remove() {}, addEventListener() {}, removeEventListener() {}, querySelector() { return fakeEl(); }, querySelectorAll() { return []; }, getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540 }; },
    setAttribute() {}, getAttribute() { return null; }, focus() {}, click() {}, play() { return Promise.resolve(); }, pause() {}, load() {}, cloneNode() { return fakeEl(); }, width: 960, height: 540 };
  el.parentNode = { scrollTop: 0, removeChild() {}, appendChild() {} };
  return el;
}
/* opt (the Windows launcher): { fetch, search } - what the launcher answers to this page, and the end of the page's address */
function load(n, mem, opt) {
  opt = opt || {};
  const dir = path.join(ROOT, DIRS[n]), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), files = [], els = {};
  html.replace(/<script src="([^"]+)"/g, (m, f) => { files.push(f); return m; });
  const box = { console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, URL,
    document: { getElementById: id => (els[id] = els[id] || fakeEl()), createElement: () => fakeEl(), querySelector: () => fakeEl(), querySelectorAll: () => [], addEventListener() {}, body: fakeEl(), documentElement: fakeEl(), hidden: false },
    location: opt.fetch ? { protocol: 'http:', search: opt.search || '', href: SIDE + encodeURIComponent(DIRS[n]) + '/' + (opt.search || ''), origin: SIDE.slice(0, -1) } : { protocol: 'http:', search: '', href: 'http://test/' + n + '/', origin: 'http://test' },
    localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } },
    navigator: { onLine: false, sendBeacon() {}, userAgent: 'node' }, performance: { now: () => Date.now() }, Image: function () { return fakeEl(); }, Audio: function () { return fakeEl(); },
    requestAnimationFrame: () => 0, cancelAnimationFrame() {}, addEventListener() {}, removeEventListener() {}, innerWidth: 960, innerHeight: 540, devicePixelRatio: 1, fetch: opt.fetch || (() => Promise.reject(new Error('no network'))) };
  box.window = box; box.globalThis = box; box.self = box; vm.createContext(box);
  files.forEach(f => vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), box, { filename: 'book' + n + '/' + f }));
  if (!opt.fetch) vm.runInContext('Travel.there = { 1: true, 2: true, 3: false }', box);       // Books One and Two are here, Book Three is not (there is no network in this test to ask)
  return { n, run: code => vm.runInContext(code, box) };
}
/* The Windows launcher. SIDE: the address of the one launcher. A pretend launcher: the saves of each book as "files" (disk), and
   what it answers to the page of book "me". old: an old launcher that serves one book only (it starts the other book's
   launcher on api/travel, and its api/there does not say "beside"). asked: every address a page asked for. */
const SIDE = 'http://localhost:47801/', IDS = { 1: 'eclipse-saga', 2: 'eclipse-saga-2' };
function launcher(old) {
  const disk = { 1: {}, 2: {} }, asked = [];
  const answer = (ok, body) => Promise.resolve({ ok, status: ok ? 200 : 404, text: () => Promise.resolve(body || ''), json: () => Promise.resolve(JSON.parse(body)) });
  const fetchFor = me => (u, o) => {
    o = o || {}; const post = o.method === 'POST'; let m; asked.push((post ? 'POST ' : 'GET ') + u);
    if (u === 'api/ping') return answer(true, JSON.stringify(old ? { app: IDS[me], travel: 1, folder: 'saves' } : { app: IDS[me], travel: 1, beside: true, folder: 'saves' }));
    if (u === 'api/alive' || u === 'api/bye') return answer(true);
    if ((m = /^api\/save\/(\w+)$/.exec(u))) { if (post) { disk[me][m[1]] = String(o.body); return answer(true); } return m[1] in disk[me] ? answer(true, disk[me][m[1]]) : answer(false); }
    if ((m = /^api\/book\/(\d)\/(\w+)$/.exec(u)) && !post) { const n = Number(m[1]); return n !== me && disk[n] && m[2] in disk[n] ? answer(true, disk[n][m[2]]) : answer(false); }
    if ((m = /^api\/there\/(\d)$/.exec(u)) && !post) { const n = Number(m[1]); return n === me ? answer(false) : answer(true, JSON.stringify(!disk[n] ? { there: false } : old ? { there: true } : { there: true, beside: true })); }
    if (old && (m = /^api\/travel\/(\d)$/.exec(u)) && post) return answer(true, JSON.stringify({ url: 'http://localhost:478' + (2 * Number(m[1])) + '1/' }));
    return answer(false);       // the one launcher has no api/travel: it starts nothing
  };
  return { disk, asked, fetchFor };
}
const results = []; let failed = 0;
const check = (name, ok, detail) => { results.push((ok ? 'ok      ' : 'FAILED  ') + name + (detail ? ': ' + detail : '')); if (!ok) failed++; };
const sorted = o => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sorted(o[k])])) : Array.isArray(o) ? o.map(sorted) : o);
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const diff = (a, b) => Object.keys(Object.assign({}, a, b)).filter(k => !same(a[k], b[k])).map(k => k + ' ' + String(JSON.stringify(sorted(a[k]))).slice(0, 160) + ' / ' + String(JSON.stringify(sorted(b[k]))).slice(0, 160)).join(' | ');
const wait = ms => new Promise(r => setTimeout(r, ms));
const KEY = { 1: 'eclipseSaga.save.', 2: 'eclipseSaga2.save.', 3: 'eclipseSaga3.save.' };

(async () => {
  const mem = {}, B = { 1: load(1, mem), 2: load(2, mem) }; await wait(80);     // each page shows its title screen first
  const pack = n => JSON.parse(B[n].run('JSON.stringify(Travel.packOf(G))')), state = n => JSON.parse(B[n].run('JSON.stringify(G)'));
  const save = n => B[n].run('Store.set("auto", saveText())');
  /* a voyage: book a saves, book b lands. The screens are not drawn here: only the game in progress is looked at. */
  const sail = async (a, b) => { await B[a].run('Travel.lead().then(() => Store.set("auto", saveText()))'); await B[b].run('Travel.scan()'); return B[b].run('Travel.land(' + a + ').catch(e => "threw: " + e.message)'); };
  const heal = p => { p = JSON.parse(JSON.stringify(p)); p.party.forEach(m => { delete m.hp; delete m.mp; }); return p; };     // a new kit changes a hero's top HP: HP is full after every voyage
  const world = s => { const w = Object.assign({}, s); B[1].run('Travel.PACK').concat(['away', 'saga', 'at']).forEach(k => delete w[k]); return w; };     // at: where the party stands on the map (it lands in town)

  /* ---- 1. the same tables in both books ---- */
  const tables = n => JSON.parse(B[n].run('JSON.stringify({ heroes: HEROES, gear: Object.fromEntries(Object.keys(GEAR).map(k => [k, [GEAR[k].w.length, GEAR[k].a]])), max: MAX_LEVEL, xp: [1, 10, 30, 49].map(xpNeed), wear: Object.fromEntries(Object.keys(WEAR).map(k => [k, [WEAR[k].slot, WEAR[k].mods]])), mats: Object.keys(MATS).sort(), items: Object.fromEntries(Object.keys(ITEMS).map(k => [k, ITEMS[k].max])), runes: Object.keys(RUNES), skills: SKILLS, stat: heroStats("vega", 47, 4, { w: 4, a: 4, b: "ds_striders", k: "cn_fourcrest", r: "tide" }) })'));
  const t2 = tables(2), t1 = tables(1);
  check('Books One and Two have the same hero, gear, level, XP, wear, material, item, rune and skill tables', same(t1, t2), same(t1, t2) ? Object.keys(t2.heroes).length + ' heroes, level cap ' + t2.max + ', ' + Object.keys(t2.wear).length + ' boots and kits, ' + t2.mats.length + ' materials, ' + Object.keys(t2.items).length + ' items' : diff(t1, t2));
  ['travel.js', 'battle.js', 'skills.js', 'equip.js', 'battle3d.js', 'rigs3d.js', 'core.js', 'actor3d.js'].forEach(f => { const r = n => fs.readFileSync(path.join(ROOT, DIRS[n], 'js', f), 'utf8').replace(/\r\n/g, '\n'); check('js/' + f + ' is the same file in Books One and Two', r(1) === r(2)); });

  /* ---- 2. a strong party in Book One, with four things and two heroes that no book here knows ---- */
  B[1].run(`G = newState(); ['lyra', 'ren', 'suri', 'vega'].forEach(id => addMember(id));
    G.party.forEach((m, i) => { m.lvl = 47 - i; m.xp = 1000 + 37 * i; m.od = 10 * i; });
    Object.keys(HEROES).forEach(id => { G.gear[id].w = 4; G.gear[id].a = 4; G.own[id] = { w: 4, a: 4 }; });
    G.gear.kai.w = 5; G.own.kai.w = 5; G.gear.kai.b = 'ds_striders'; G.gear.kai.k = 'cn_fourcrest'; G.gear.kai.r = 'tide'; G.gear.suri.r = 'ember';
    G.wear = { ds_striders: 1, cn_fourcrest: 1, travel: 1, charm: 3 };
    G.gil = 54321; G.secs = 99999; G.form = 4; G.team = ['kai', 'suri', 'vega'];
    Object.assign(G.items, { potion: 17, elixir: 2, tent: 1 }); G.mats = { ds_glass: 9, ember: 12, sun: 1 };
    G.dragon = { stage: 3, fed: 44, wins: 9, food: { Fire: 11, Water: 5 }, skill: 77, badges: { test: true, bias: true } };
    G.flags.intro = true; G.flags.done = true; G.clears.coast = 3; Travel.heal(G); null`);
  /* The things no book knows are put straight into the saved file, as a later version of a book would write them:
     an item, a material, a kit, a rune, two whole heroes with what they wear, and two loose values of the party. */
  await save(1);
  const raw = JSON.parse(mem[KEY[1] + 'auto']);
  raw.state.items.moonpearl = 2; raw.state.mats.xx_dust = 4; raw.state.wear.zz_cape = 1; raw.state.gear.lyra.k = 'zz_cape'; raw.state.gear.ren.r = 'zz_rune';
  const strangers = [{ id: 'zz_fisher', lvl: 44, xp: 321, hp: 900, mp: 200, od: 40, gear: { w: 3, a: 2, b: 'zz_boots', k: 'charm', r: 'tide' }, own: { w: 4, a: 2 } }, { id: 'zz_lamp', lvl: 43, xp: 5, hp: 700, mp: 300, od: 0, gear: { w: 1, a: 1, b: null, k: null }, own: { w: 1, a: 1 } }];
  strangers.forEach(h => { const m = Object.assign({}, h); delete m.gear; delete m.own; raw.state.party.push(m); raw.state.gear[h.id] = h.gear; raw.state.own[h.id] = h.own; });
  raw.state.team = ['kai', 'zz_fisher', 'zz_lamp']; raw.state.zz_light = 'Water'; raw.state.zz_count = 3;
  mem[KEY[1] + 'auto'] = JSON.stringify(raw);
  let threw = ''; try { await B[1].run('loadFrom("auto")'); } catch (e) { threw = e.message; }
  const world1 = state(1), p0 = pack(1), away0 = { items: { moonpearl: 2 }, mats: { xx_dust: 4 }, wear: { zz_cape: 1 }, worn: { lyra: { k: 'zz_cape' }, ren: { r: 'zz_rune' } }, heroes: strangers, more: { zz_light: 'Water', zz_count: 3 } };
  check('a save with two heroes and four things this book does not know loads without an error', !threw && world1.party.length === 5 && world1.gil === 54321, threw || world1.party.map(m => m.id).join(', '));
  check('Book One keeps what it does not know in away, untouched: the things, the two heroes with what they wear, the loose values', same(world1.away, away0), JSON.stringify(world1.away));
  check('the pack holds all seven heroes and the unknown things', p0.party.length === 7 && p0.items.moonpearl === 2 && p0.gear.lyra.k === 'zz_cape' && p0.gear.ren.r === 'zz_rune' && p0.gear.zz_fisher.b === 'zz_boots' && p0.own.zz_fisher.w === 4 && p0.more.zz_count === 3, p0.party.map(m => m.id + ' ' + m.lvl).join(', '));
  check('loading the same save again changes nothing', same(JSON.parse(B[1].run('JSON.stringify(cleanState({ state: JSON.parse(JSON.stringify(G)) }))')), world1));
  check('a level 47 party in Book One: every number is finite and no bar is over full', B[1].run('G.party.every(m => { const s = statsFor(G, m); return [s.hp, s.mp, s.atk, s.mag, s.spd, s.guard, xpNeed(m.lvl)].every(Number.isFinite) && s.hp > 0 && s.mp > 0 && m.hp <= s.hp && m.mp <= s.mp && m.xp >= 0 && xpNeed(m.lvl) > 0; })'));
  check('Book One: three fight and two wait in reserve; the heroes it does not know take no part', B[1].run('teamOf(G).length') === 3 && B[1].run('G.party.length - teamOf(G).length') === 2);

  /* ---- 3. Book One (cleared) -> Book Two (never played) ---- */
  let r = await sail(1, 2); await wait(20);
  const p2 = pack(2), s2 = state(2);
  check('Book One to Book Two: the party lands and the story of Book Two begins', r === true && s2.flags.from1 === true && !s2.flags.done && !s2.flags.intro && !s2.clears.coast, String(r) + ' ' + JSON.stringify(s2.flags));
  check('Book One to Book Two: the pack is equal, thing for thing', same(p2, p0), same(p2, p0) ? 'Kai Lv ' + p2.party[0].lvl + ', ' + p2.gil + ' Sol, ' + p2.party.length + ' heroes, ' + Object.keys(p2.wear).length + ' kinds of boots and kits, ' + Object.keys(p2.mats).length + ' materials' : diff(p2, p0));
  const st = (n, id) => JSON.parse(B[n].run('JSON.stringify((() => { const m = G.party.find(x => x.id === "' + id + '"), s = statsFor(G, m); return [s.hp, s.mp, Math.round(s.atk), Math.round(s.mag), s.spd, m.hp, m.mp]; })())'));
  check('every hero has the same numbers in Book Two as in Book One', world1.party.every(m => same(st(1, m.id), st(2, m.id))), world1.party.map(m => m.id + ' HP ' + st(2, m.id)[0] + ' atk ' + st(2, m.id)[2]).join(', '));
  check('Book Two keeps the same unknown things and heroes in away', same(s2.away, away0), JSON.stringify(s2.away).slice(0, 200));
  /* Book Two is played for a while */
  B[2].run('G.gil += 500; G.party[1].lvl += 1; G.wear.ds_scarf = 1; G.gear.ren.k = "ds_scarf"; G.dragon.skill = 80; G.q[Object.keys(QUESTS)[0]] = "done"; null');
  const want = JSON.parse(JSON.stringify(p0)); want.gil += 500; want.party[1].lvl += 1; want.wear.ds_scarf = 1; want.gear.ren.k = 'ds_scarf'; want.dragon.skill = 80;
  const world2 = state(2);

  /* ---- 4. back to Book One, a fight and a purchase there, and forward again ---- */
  r = await sail(2, 1); await wait(20);
  const p1b = pack(1), s1b = state(1);
  check('back to Book One: the pack is the same, plus what was earned in Book Two', r === true && same(heal(p1b), heal(want)), same(heal(p1b), heal(want)) ? p1b.gil + ' Sol, Lyra Lv ' + p1b.party[1].lvl + ', dragon skill ' + p1b.dragon.skill + ', Ren wears ' + p1b.gear.ren.k : String(r) + ' ' + diff(heal(p1b), heal(want)));
  check('Book One\'s own world is exactly as it was left', same(world(s1b), world(world1)), same(world(s1b), world(world1)) ? Object.keys(world(s1b)).join(' ') : diff(world(s1b), world(world1)));
  check('the autosave from before the voyage is kept in slot "back"', !!mem[KEY[1] + 'back'] && JSON.parse(mem[KEY[1] + 'back']).state.gil === 54321);
  check('every hero is at full HP and MP after the voyage', B[1].run('G.party.every(m => { const s = statsFor(G, m); return m.hp === s.hp && m.mp === s.mp; })'));
  /* a fight is won and a thing is bought in Book One */
  B[1].run('G.gil += 111 - ITEMS.hipotion.price; G.items.hipotion += 1; G.party.forEach(m => { m.xp += 50; }); G.mats.shell = (G.mats.shell || 0) + 2; null');
  want.gil += 111 - 120; want.items.hipotion = (want.items.hipotion || 0) + 1; want.party.slice(0, 5).forEach(m => { m.xp += 50; }); want.mats.shell = 2;
  r = await sail(1, 2); await wait(20);
  const p2b = pack(2), s2b = state(2);
  check('round trip One, Two, One, Two: the pack is the same, plus what was earned on the way', r === true && same(heal(p2b), heal(want)), same(heal(p2b), heal(want)) ? p2b.gil + ' Sol, Great Potions ' + p2b.items.hipotion + ', Kai XP ' + p2b.party[0].xp + ', Reef Shell ' + p2b.mats.shell : String(r) + ' ' + diff(heal(p2b), heal(want)));
  check('Book Two\'s own world is exactly as it was left', same(world(s2b), world(world2)), same(world(s2b), world(world2)) ? Object.keys(world(s2b)).join(' ') : diff(world(s2b), world(world2)));
  check('the unknown things and the two unknown heroes came all the way round, untouched', same(s2b.away, away0) && same(s1b.away, away0), JSON.stringify(s2b.away).slice(0, 240));

  /* ---- 5. a book opened from its own icon: Continue takes the newer pack of the same heroes ---- */
  await save(2); B[2].run('G.gil += 7; null'); await B[2].run('Travel.lead().then(() => Store.set("auto", saveText()))');
  const before1 = state(1); await B[1].run('Travel.resume()'); await wait(20);
  check('Book One opened by itself: Continue brings the newer pack from Book Two, and keeps Book One\'s world', pack(1).gil === want.gil + 7 && same(state(1).clears, before1.clears) && same(state(1).flags, before1.flags), pack(1).gil + ' Sol');
  const g1 = pack(1).gil; await save(1); await B[1].run('Travel.resume()'); await wait(20);
  check('Continue again changes nothing', pack(1).gil === g1);
  await B[2].run('Travel.scan()');
  check('the ship of Book Two: back to Book One is open; Book Three, which is not here, is locked: "Book Three is not here yet."', same(B[2].run('JSON.stringify(Travel.ways().map(w => [w.n, !!w.shut, w.shut ? w.small : ""]))'), JSON.stringify([[1, false, ''], [3, true, 'Book Three is not here yet.']])));

  /* ---- 6. the rule of the voyage ---- */
  const mem2 = {}, C = { 1: load(1, mem2), 2: load(2, mem2) }; await wait(80);
  C[1].run('G = newState(); G.flags.intro = true; null'); await C[1].run('Store.set("auto", saveText())'); await C[2].run('Travel.scan()');
  check('Book Two does not begin from a Book One that is not cleared', (await C[2].run('Travel.land(1)')) === false);
  C[2].run('G = freshState(); G.node = G.town = homeTown(); null'); await C[2].run('Travel.scan()');
  C[2].run('Travel.there[3] = true; null');
  check('Book Two not cleared, Book Three here: back to Book One is open, on to Book Three is shut', same(C[2].run('JSON.stringify(Travel.ways().map(w => [w.n, !!w.shut, w.shut ? w.small : ""]))'), JSON.stringify([[1, false, ''], [3, true, 'Not yet. First finish Book Two.']])));
  C[2].run('Travel.there[3] = false; null');
  await C[2].run('Store.set("auto", saveText())'); await C[1].run('Travel.scan()');
  check('Book One not cleared, but the party has been in Book Two: the harbour is open', same(C[1].run('JSON.stringify(Travel.ways().map(w => [w.n, !!w.shut]))'), JSON.stringify([[2, false]])));
  const mem3 = {}, D = { 1: load(1, mem3) }; await wait(80); D[1].run('G = newState(); null'); await D[1].run('Travel.scan()');
  check('Book One not cleared and no other book played: no harbour', D[1].run('Travel.ways().filter(w => !w.shut).length') === 0);
  D[1].run('G.flags.done = true; null');
  check('Book One cleared: the harbour sails to Book Two', same(D[1].run('JSON.stringify(Travel.ways().map(w => [w.n, !!w.shut]))'), JSON.stringify([[2, false]])));

  /* a book that is not here: locked, and no button leads to it */
  const mem4 = {}, E = { 2: load(2, mem4) }; await wait(80); E[2].run('Travel.there = { 1: false, 3: false }; G = freshState(); G.node = G.town = homeTown(); G.flags.done = true; null');
  check('Book Two cleared but Book Three not here: the ship shows it locked, "Book Three is not here yet.", and the end box has no button', same(E[2].run('JSON.stringify(Travel.ways().map(w => [w.n, !!w.shut, w.small]))'), JSON.stringify([[1, true, 'Book One is not here yet.'], [3, true, 'Book Three is not here yet.']])) && E[2].run('Travel.endButton()') === '' && E[2].run('Travel.titleButton()') === '' && !/onclick/.test(E[2].run('Travel.buttons()')), E[2].run('Travel.buttons()').replace(/<[^>]+>/g, ' | '));
  E[2].run('Travel.there = {}; null');
  check('a book counts as here only after a clear yes: nothing answered, nothing offered', E[2].run('Travel.present(1) || Travel.present(3)') === false && !/onclick/.test(E[2].run('Travel.buttons()')));
  E[2].run('Travel.there = { 1: true, 3: true }; null');
  check('Book Two cleared and Book Three here: the ship sails on to the Windward Isles, and the end box has the button "Continue in Book Three"', same(E[2].run('JSON.stringify(Travel.ways().map(w => [w.n, !!w.shut]))'), JSON.stringify([[1, false], [3, false]])) && />Continue in Book Three</.test(E[2].run('Travel.endButton()')) && /Sail on to the Windward Isles \(Book Three\)/.test(E[2].run('Travel.buttons()')), E[2].run('Travel.buttons()').replace(/<[^>]+>/g, ' | '));

  /* ---- 7. two adventures that meet: the better of each thing is kept ---- */
  C[1].run('G = newState(); G.gil = 9000; G.items.potion = 9; G.party[0].lvl = 5; G.flags.intro = true; G.clears.coast = 2; null'); await C[1].run('Store.set("auto", saveText())');
  C[2].run('G.gil = 50; G.items.potion = 2; null'); r = await (async () => { await C[2].run('Travel.lead().then(() => Store.set("auto", saveText()))'); await C[1].run('Travel.scan()'); return C[1].run('Travel.land(2)'); })(); await wait(20);
  const m1 = JSON.parse(C[1].run('JSON.stringify(G)'));
  check('two adventures meet in Book One: nothing is lost', r === true && m1.gil === 9000 && m1.items.potion === 9 && m1.party.find(m => m.id === 'kai').lvl === 18 && m1.party.length === 3 && m1.clears.coast === 2 && m1.flags.intro === true, 'Sol ' + m1.gil + ', potions ' + m1.items.potion + ', Kai Lv ' + m1.party[0].lvl + ', ' + m1.party.length + ' heroes, coast ' + m1.clears.coast);

  /* a grade a book does not know (a relic woken in another book, here pretended by taking Vega's relic out of the table) is kept and comes back */
  {
    const F = load(2, {}); await wait(80);
    const c = JSON.parse(F.run('JSON.stringify((() => { GEAR.vega.w.length = 5; const g = freshState(); g.gear.vega.w = 5; g.own.vega.w = 5; const c = cleanState({ state: JSON.parse(JSON.stringify(g)) }), again = cleanState({ state: JSON.parse(JSON.stringify(c)) }); return { top: GEAR.vega.w.length - 1, w: c.gear.vega.w, away: c.away, pack: Travel.packOf(again).own.vega.w, packGear: Travel.packOf(again).gear.vega.w }; })())'));
    check('a weapon grade above a book\'s own top is kept and goes back into the pack', c.w === 4 && c.top === 4 && c.away && c.away.grade.vega.w === 5 && c.pack === 5 && c.packGear === 5, JSON.stringify(c));
  }

  /* ---- 8. a damaged save is mended, never a crash ---- */
  const junk = { game: '', when: 'soon', state: { party: [{ id: 'kai', lvl: 'abc', xp: -5, hp: 1e99, mp: null, od: 999 }, { id: 'nobody', lvl: 3 }, null, 7, { id: 'kai', lvl: 9 }, { id: '<b>', lvl: 2 }], team: [1, {}, 'kai', 'kai', 'ghost'], form: 99, gil: 'NaN', secs: -1,
    items: { potion: -3, evil: {}, '<b>': 5, hipotion: 1e9 }, mats: 'x', wear: [1, 2], gear: { kai: 'x', lyra: { w: 99, a: -2, b: 7, k: '<script>', r: {} }, nobody: 'x' }, own: null, dragon: 'egg', away: 7, saga: { id: '<script>', n: -4 }, flags: 'yes', clears: 5, q: [], hunts: 1, quiz: 2, dg: 'x',
    zz_note: 'kept', zz_bad: '<script>', zz_obj: { a: 1 }, zz_list: [1], '<i>': 4 } };
  [1, 2].forEach(n => {
    let out = 'threw';
    try {
      const j = JSON.parse(JSON.stringify(junk)); j.game = B[n].run('GAME_ID');
      const c = JSON.parse(B[n].run('JSON.stringify(cleanState(' + JSON.stringify(j) + '))')), p = JSON.parse(B[n].run('JSON.stringify(Travel.packOf(' + JSON.stringify(j.state) + '))'));
      const max = B[n].run('ITEMS.hipotion.max');
      out = c && c.party.length === 1 && c.party[0].lvl === 1 && c.party[0].xp === 0 && c.party[0].hp >= 1 && c.gil === 0 && c.form === 4 && c.items.potion === 0 && c.items.hipotion === max && c.gear.lyra.w === 5 && c.gear.lyra.a === 0 && c.gear.lyra.b === null && c.gear.lyra.k === null && !c.dragon && c.saga.id === '' && c.saga.n === 0 &&
        same(c.away, { heroes: [{ id: 'nobody', lvl: 3, xp: 0, hp: 0, mp: 0, od: 0, gear: { w: 0, a: 0, b: null, k: null }, own: { w: 0, a: 0 } }], more: { zz_note: 'kept' } }) && p.party.length === 3 ? 'mended' : 'wrong: ' + JSON.stringify(c).slice(0, 500);
      B[n].run('Travel.info("not json", 1, "auto"); Travel.info(' + JSON.stringify(JSON.stringify(j)) + ', ' + n + ', "auto"); Travel.open({ away: { items: 5, worn: "x", heroes: "x", more: 3 }, gear: 3 }); Travel.open({ party: [], away: { heroes: [null, 5, { id: "<b>" }, { id: "ok", gear: 7, own: "x" }] } }); Travel.mergePacks(Travel.packOf({}), Travel.packOf(' + JSON.stringify(j.state) + ')); null');
    } catch (e) { out = 'threw: ' + e.message; }
    check('a damaged save is mended in Book ' + ['', 'One', 'Two'][n], out === 'mended', out);
  });
  check('a file of another game is refused', [1, 2].every(n => B[n].run('carryFrom({ game: "some-other-game", state: { party: [{ id: "kai", lvl: 3 }] } })') === null));
  check('a file of another book gives its party, with the heroes this book does not know kept aside (Load from a file)', B[1].run('(() => { const c = carryFrom(' + mem[KEY[2] + 'auto'] + '); return !!c && c.state.party.length === 5 && c.state.away.heroes.length === 2 && c.state.gil === ' + JSON.parse(mem[KEY[2] + 'auto']).state.gil + ' && !c.state.flags.from1; })()'));

  /* ---- 9. the Windows launcher: one launcher for all the books, side by side on one address ---- */
  {
    const L = launcher(), mem5 = {}, two = SIDE + 'Eclipse%20Saga%20Book%20Two/', one = SIDE + 'Eclipse%20Saga/';
    const P = load(1, mem5, { fetch: L.fetchFor(1) }); await wait(150);
    check('one launcher: Book One keeps its saves as files, finds Book Two in the folder beside it, and shows nothing of a book that is not there',
      P.run('Store.disk') === true && P.run('Travel.present(2)') === true && P.run('Travel.present(3)') === false && P.run('Travel.addr[2]') === two && P.run('Travel.addr[3]') === undefined, String(P.run('Travel.addr[2]')));
    P.run(`G = newState(); ['lyra', 'ren'].forEach(id => addMember(id)); G.party[0].lvl = 21; G.gil = 4321; G.items.potion = 7; G.flags.intro = true; G.flags.done = true; Travel.heal(G); null`);
    await P.run('Travel.lead().then(() => Store.set("auto", saveText()))');
    const want1 = JSON.parse(P.run('JSON.stringify(Travel.packOf(G))'));
    check('one launcher: the save is a file of Book One, and nothing is put in the browser\'s store', !!L.disk[1].auto && JSON.parse(L.disk[1].auto).state.gil === 4321 && !Object.keys(mem5).length && !Object.keys(L.disk[2]).length);
    await P.run('Travel.scan()'); await P.run('Travel.go(2)');
    check('one launcher: the voyage is a plain link to the folder beside, with ?from=1, and no other program is asked for', P.run('location.href') === two + '?from=1' && !L.asked.some(a => /travel/.test(a)), String(P.run('location.href')));
    /* the window is now at Book Two's page */
    const Q = load(2, mem5, { fetch: L.fetchFor(2), search: '?from=1' }); await wait(200);
    const got2 = Q.run('G ? JSON.stringify(Travel.packOf(G)) : ""'), s2 = Q.run('G ? JSON.stringify(G.flags) : ""');
    check('one launcher: Book Two opens with the same party, Sol and items, and its own story begins', !!got2 && same(heal(JSON.parse(got2)), heal(want1)) && JSON.parse(s2).from1 === true, got2 ? diff(heal(JSON.parse(got2)), heal(want1)) || 'Kai Lv ' + JSON.parse(got2).party[0].lvl + ', ' + JSON.parse(got2).gil + ' Sol' : 'no game');
    Q.run('G.gil += 250; G.items.potion += 1; G.node = G.town = homeTown(); null'); await Q.run('Travel.scan()'); await Q.run('Travel.go(1)');
    check('one launcher: Book Two saves into its own file and sails back by a plain link, with ?from=2', Q.run('location.href') === one + '?from=2' && !!L.disk[2].auto && JSON.parse(L.disk[2].auto).state.gil === 4571 && !Object.keys(mem5).length, String(Q.run('location.href')));
    const P2 = load(1, mem5, { fetch: L.fetchFor(1), search: '?from=2' }); await wait(200);
    check('one launcher: back in Book One with what was earned in Book Two; the autosave from before is kept in "back"', P2.run('G && G.gil') === 4571 && P2.run('G.items.potion') === 8 && P2.run('G.flags.done') === true && !!L.disk[1].back && JSON.parse(L.disk[1].back).state.gil === 4321, 'Sol ' + P2.run('G && G.gil'));
    /* the front page: "Continue your adventure" opens the book with ?continue */
    const P3 = load(1, mem5, { fetch: L.fetchFor(1), search: '?continue' }); await wait(200);
    check('one launcher: ?continue goes straight into the saved game, with no title screen', P3.run('!!G && G.gil') === 4571 && P3.run('mode') !== 'title', 'mode ' + P3.run('mode'));
    const L0 = launcher(), P4 = load(1, {}, { fetch: L0.fetchFor(1), search: '?continue' }); await wait(200);
    check('one launcher: ?continue with no saved game shows the title screen', P4.run('G') === null && P4.run('mode') === 'title');
    /* an old launcher that serves one book only */
    const O = launcher(true), P5 = load(1, {}, { fetch: O.fetchFor(1) }); await wait(150);
    check('an old launcher of one book is still understood: it is asked for the other book\'s address', P5.run('Travel.present(2)') === true && P5.run('Travel.addr[2]') === undefined && (await P5.run('Travel.url(2)')) === 'http://localhost:47841/' && O.asked.includes('POST api/travel/2'));
  }

  /* ---- the hero stories: a hero who has evolved in one book is evolved in the other, and back (G.evo is in the pack) ---- */
  {
    const memE = {}, E = { 1: load(1, memE), 2: load(2, memE) }; await wait(80);
    const sailE = async (a, b) => { await E[a].run('Travel.lead().then(() => Store.set("auto", saveText()))'); await E[b].run('Travel.scan()'); return E[b].run('Travel.land(' + a + ').catch(e => "threw: " + e.message)'); };
    const evo = n => JSON.parse(E[n].run('JSON.stringify(G.evo || null)')), tab = n => E[n].run('JSON.stringify([EVO, EVO_STEP, Object.keys(EVO).map(k => ART[EVO[k].art])])'), four = { lyra: 1, ren: 1, suri: 1, vega: 1 };
    const partA = n => { const s = fs.readFileSync(path.join(ROOT, DIRS[n], n === 1 ? 'js/stories1.js' : 'js/b2/stories2.js'), 'utf8').replace(/\r\n/g, '\n'), a = s.indexOf('PART A: THE HERO STORIES ENGINE'), b = s.indexOf('END OF PART A'); return a > 0 && b > a ? s.slice(a, b) : 'none ' + n; };
    check('the hero stories: the engine part, the six evolutions and their pictures are the same in Books One and Two', partA(1) === partA(2) && tab(1) === tab(2) && JSON.parse(tab(1))[2].length === 6 && JSON.parse(tab(1))[2].every(a => !!a && !!a.file), Object.keys(JSON.parse(tab(1))[0]).join(', '));
    E[1].run(`G = newState(); ['lyra', 'ren', 'suri', 'vega'].forEach(id => addMember(id)); G.party.forEach(m => { m.lvl = 30; }); G.form = 4; G.gil = 777;
      ['intro', 'done', 'ly_open', 'ly_done', 'rn_open', 'rn_done', 'rn_back'].forEach(f => { G.flags[f] = true; }); G.evo = { lyra: 1, ren: 1 }; Travel.heal(G); null`);
    const hp1 = E[1].run('statsFor(G, G.party.find(m => m.id === "lyra")).hp'), plain1 = E[1].run('heroStats("lyra", 30, 4, G.gear.lyra).hp');
    let r = await sailE(1, 2); await wait(20);
    check('Book One to Book Two: Lyra and Ren arrive evolved, with the evolved numbers and finishing moves; Suri and Vega are not',
      r === true && same(evo(2), { lyra: 1, ren: 1 }) && hp1 > plain1 && E[2].run('statsFor(G, G.party.find(m => m.id === "lyra")).hp') === hp1 && E[2].run('G.party.find(m => m.id === "lyra").hp') === hp1 &&
      E[2].run('evoOdName(G, "ren")') === 'Oath Lance' && E[2].run('evoOdName(G, "suri")') === 'Arrow Rain' && E[2].run('evoOn(G, "vega")') === false, String(r) + ' ' + JSON.stringify(evo(2)) + ', Lyra HP ' + plain1 + ' to ' + hp1);
    E[2].run('G.evo.suri = 1; G.evo.vega = 1; ["su_open", "su_done", "vg_open", "vg_done", "vg_back"].forEach(f => { G.flags[f] = true; }); G.gil += 5; null');
    check('in the middle of a hero\'s own story no ship sails', E[2].run('G.solo = { id: "vg", hero: "vega" }; const n = Travel.ways().length; delete G.solo; n') === 0 && E[2].run('Travel.ways().length') > 0);
    r = await sailE(2, 1); await wait(20);
    check('Book Two back to Book One: all four heroes are evolved there, and each book keeps its own story flags',
      r === true && same(evo(1), four) && E[1].run('!!(G.flags.ly_done && G.flags.rn_back) && !G.flags.vg_done && G.gil === 782') === true && E[2].run('!!G.flags.vg_back && !G.flags.ly_done') === true, String(r) + ' ' + JSON.stringify(evo(1)));
    check('a save and a load keep the four evolutions, and Vega has his new finishing move in Book One', same(JSON.parse(E[1].run('JSON.stringify(cleanState({ state: JSON.parse(JSON.stringify(G)) }).evo)')), four) && E[1].run('evoOdName(G, "vega")') === 'Dawn Bloom');
    E[1].run('G.evo = {}; G.gil += 1; null'); r = await sailE(1, 2); await wait(20);
    check('a pack with no evolution in it (an older save) does not take away the ones a book holds', r === true && same(evo(2), four) && E[2].run('G.gil') === 783, String(r) + ' ' + JSON.stringify(evo(2)));
    const junk = JSON.parse(E[2].run(`JSON.stringify((() => { const c = cleanState({ state: Object.assign(JSON.parse(JSON.stringify(G)), { evo: { lyra: 'x', kai: 1, ren: 7, zz: 2 }, chap: { vg: 99, zz: 3, su: -4 }, lost: { vg: 1e9 }, solo: { id: 'zz', hero: 'kai' }, gone: { kai: true, zz: true, vega: 5 } }) }); return c && { evo: c.evo, chap: c.chap, lost: c.lost, solo: c.solo || null, gone: c.gone }; })())`));
    check('rubbish in the story fields of a save is cleaned: only known heroes and chapters, whole numbers in range, no story that is not being told',
      !!junk && same(junk.evo, { ren: 1 }) && same(junk.chap, { vg: E[2].run('STORIES.vg.steps.length') }) && same(junk.lost, { vg: 9 }) && junk.solo === null && same(junk.gone, { vega: true }), JSON.stringify(junk));
    check('a save from before the hero stories (none of the new fields) loads, and gets them empty', E[2].run(`(() => { const s = JSON.parse(JSON.stringify(G)); ['evo', 'chap', 'lost', 'gone', 'solo'].forEach(k => delete s[k]); const c = cleanState({ state: s }); return !!c && JSON.stringify([c.evo, c.chap, c.lost, c.gone, c.solo]) === '[{},{},{},{},null]'; })()`) === true);
  }

  /* ---- on the web, Book One has a repository of its own: its new place is asked first, then its old place, then the folder beside ---- */
  {
    const NEW = '/Eclipse-Saga-Book-One/', OLD = '/Games/RPG/Eclipse%20Saga/', asked = [];
    const web = there => (url, o) => { const u = String(url); asked.push(((o && o.method) || 'GET') + ' ' + u); return Promise.resolve({ ok: !!(o && o.method === 'HEAD') && there.some(t => u.indexOf(t) === 0 || u.indexOf('/' + t) > 0), json: () => Promise.resolve({}), text: () => Promise.resolve('') }); };
    const tryWeb = async there => { asked.length = 0; const P = load(2, {}, { fetch: web(there) }); await wait(60); return { addr: await P.run('Travel.webAddr(1)'), disk: P.run('Store.disk'), order: asked.filter(a => /^HEAD/.test(a) && /travel\.js$/.test(a)).map(a => a.slice(5)) }; };
    const a = await tryWeb([NEW]), b = await tryWeb([OLD]), c = await tryWeb(['../' + encodeURIComponent(DIRS[1]) + '/']), d = await tryWeb([]);
    check('travel.js names Book One\'s own repository first and keeps its old place as the second', load(1, {}).run('SAGA.books[1].web') === NEW && load(2, {}).run('SAGA.books[1].webOld') === OLD);
    check('the web: Book One is found at its new place when it is there', a.disk === false && new URL(a.addr).pathname === NEW, a.addr);
    check('the web: Book One is still found at its old place when it is not at the new one', new URL(b.addr || 'http://x/none').pathname === OLD && b.order[0].indexOf(NEW) === 0, b.addr + ' asked: ' + b.order.join(', '));
    check('the web: or in the folder beside this book; and a book that is nowhere is not offered', /Eclipse%20Saga\/$/.test(c.addr) && c.order.length >= 3 && d.addr === '', c.addr + ' | ' + JSON.stringify(d.addr));
  }


  /* ---- THREE BOOKS: Book Three beside Books One and Two (one store, as on the web and with the one launcher) ---- */
  if (!fs.existsSync(path.join(ROOT, DIRS[3], 'index.html'))) results.push('note    Book Three is not in the folder beside this one: the part THREE BOOKS was not run.');
  else {
    const three = () => ({ 1: true, 2: true, 3: true });
    const open3 = async mem => { const X = { 1: load(1, mem), 2: load(2, mem), 3: load(3, mem) }; await wait(150); [1, 2, 3].forEach(n => X[n].run('Travel.there = ' + JSON.stringify(three()) + '; null')); return X; };
    const HAS = h => !h || (!h.heroes && !h.items && !h.mats && !h.wear && !h.worn && !h.grade && Object.keys(h.more || {}).every(k => k === 'glass' || k === 'shards'));   // nothing waits aside (the glass and the shards may be written a second time, for an older copy of a book)

    /* what the three books must know of each other */
    {
      const X = await open3({});
      const tabs = n => JSON.parse(X[n].run('JSON.stringify({ heroes: HEROES, gear: Object.fromEntries(Object.keys(GEAR).map(k => [k, [GEAR[k].w, GEAR[k].a]])), max: MAX_LEVEL, wear: Object.fromEntries(Object.keys(WEAR).map(k => [k, [WEAR[k].slot, WEAR[k].mods]])), mats: MATS, items: Object.fromEntries(Object.keys(ITEMS).map(k => [k, ITEMS[k].name])), runes: Object.keys(RUNES), relics: Object.fromEntries(Object.keys(RELICS).map(k => [k, RELICS[k].name])), skills: Object.fromEntries(Object.keys(SKILLS).map(k => [k, SKILLS[k].map(s => s.id)])), evo: [EVO, EVO_STEP, Object.fromEntries(Object.keys(EVO).map(k => [k, ART[EVO[k].art]])), Object.fromEntries(Object.keys(EVO).map(k => [k, ART[EVO[k].art + "_stand"]]))], boost: [DAWN_BOOST, heroStats("wick", 40, 4, { w: 5, a: 4, b: "wi_grips", k: "mf_hood", r: "tide" }, 3), heroStats("tavi", 44, 4, { w: 4, a: 4 }, 5)] })'));
      const t1 = tabs(1), t2 = tabs(2), t3 = tabs(3), lacks = [];
      [[t1, t3, 'Book Three lacks, of Book One: '], [t2, t3, 'Book Three lacks, of Book Two: '], [t3, t1, 'Book One lacks, of Book Three: '], [t3, t2, 'Book Two lacks, of Book Three: ']].forEach(x => {
        ['heroes', 'gear', 'relics', 'skills'].forEach(kind => Object.keys(x[0][kind]).forEach(k => { if (!same(x[0][kind][k], x[1][kind][k])) lacks.push(x[2] + kind + ' ' + k); }));
        ['wear', 'mats', 'items'].forEach(kind => Object.keys(x[0][kind]).forEach(k => { if (x[2].indexOf('Book Three lacks') === 0 && !same(x[0][kind][k], x[1][kind][k])) lacks.push(x[2] + kind + ' ' + k); }));
        x[0].runes.forEach(k => { if (!x[1].runes.includes(k)) lacks.push(x[2] + 'rune ' + k); });
      });
      const far = [];   // the boots, kits, materials and the Spare Key of Book Three, as Books One and Two learn them from js/travel.js
      [t1, t2].forEach((t, i) => { Object.keys(t3.wear).forEach(k => { if (/^(wi|mf|gt|mr|ng)_/.test(k) && !same(t.wear[k], t3.wear[k])) far.push('Book ' + (i + 1) + ' wear ' + k); }); Object.keys(t3.mats).forEach(k => { if (/^(wi|mf|gt|mr|ng)_/.test(k) && t.mats[k] !== t3.mats[k]) far.push('Book ' + (i + 1) + ' material ' + k); }); if (t.items.sparekey !== t3.items.sparekey) far.push('Book ' + (i + 1) + ' Spare Key'); });
      check('all three books know the same seven heroes, with the same numbers, weapons and armour, relics, abilities and runes; Book Three knows every boot, kit, material and item of the other two', !lacks.length && t3.max === t2.max && t3.max === t1.max && Object.keys(t1.heroes).length === 7,
        lacks.length ? lacks.slice(0, 12).join(', ') : Object.keys(t1.heroes).join(', ') + '; relics ' + Object.values(t1.relics).join(', '));
      check('Books One and Two know the boots, kits and materials of Book Three and its Spare Key, so nothing of them waits aside', !far.length, far.slice(0, 12).join(', '));
      check('the six evolutions (Tavi the Raincaster and Wick the Lamplighter among them), their numbers and their pictures are the same in all three books', same(t1.evo, t3.evo) && same(t2.evo, t3.evo) && same(Object.keys(t1.evo[0]), ['lyra', 'ren', 'suri', 'vega', 'tavi', 'wick']) && t1.evo[0].tavi.od === 'Long Cast' && t2.evo[0].wick.od === 'Forty Whys' && Object.values(t1.evo[2]).concat(Object.values(t1.evo[3])).every(a => !!a && !!a.file),
        same(t1.evo, t3.evo) ? t1.evo[0].tavi.title + ', ' + t1.evo[0].wick.title : diff({ evo: t1.evo }, { evo: t3.evo }).slice(0, 300));
      {                                                                // the shared files and the engine of the hero stories, read from the three folders
        const rd = (n, f) => fs.readFileSync(path.join(ROOT, DIRS[n], f), 'utf8').replace(/\r\n/g, '\n'), odd = ['travel.js', 'battle.js', 'skills.js', 'equip.js', 'battle3d.js', 'rigs3d.js', 'core.js', 'actor3d.js'].filter(f => rd(3, 'js/' + f) !== rd(2, 'js/' + f));
        const pa = (n, f) => { const s = rd(n, f), a = s.indexOf('PART A: THE HERO STORIES ENGINE'), b = s.indexOf('END OF PART A'); return a > 0 && b > a ? s.slice(a, b) : 'none ' + n; };
        check('the eight shared files of the engine are the same in Book Three as in Books One and Two', !odd.length, odd.length ? 'not the same: ' + odd.join(', ') : 'travel, battle, skills, equip, battle3d, rigs3d, core, actor3d');
        check('the engine part of the hero stories (Part A) is the same in all three books, word for word', pa(3, 'js/b3/stories3.js') === pa(2, 'js/b2/stories2.js') && pa(1, 'js/stories1.js') === pa(2, 'js/b2/stories2.js'));
      }
      check('the Sunrise Shards make a hero stronger by the same numbers in all three books', same(t1.boost, t3.boost) && same(t2.boost, t3.boost), JSON.stringify(t1.boost[0]) + ', Wick with 3 shards HP ' + t1.boost[1].hp);
      const files = ['art/tavi_cut.png', 'art/wick_cut.png', 'art/tavi_evo_b_cut.png', 'art/tavi_evo_walk_cut.png', 'art/wick_evo_b_cut.png', 'art/wick_evo_walk_cut.png', 'art/item_wi_kitehook.png', 'art/item_rainhook.png', 'art/item_morningglass.png', 'art/item_sparekey.png',
        'models/tavi.glb', 'models/wick.glb', 'models/tavi_evo_b.glb', 'models/wick_evo_b.glb', 'models/tavi_walk.glb', 'models/wick_walk.glb', 'models/tavi_evo_walk.glb', 'models/wick_evo_walk.glb', 'sound/voice/relic_7.ogg', 'sound/voice/relic_8.ogg'];
      const gone = []; [1, 2].forEach(n => files.forEach(f => { const p = path.join(ROOT, DIRS[n], f); if (!fs.existsSync(p) || fs.statSync(p).size < 1000 || fs.statSync(p).size > 100 * 1024 * 1024) gone.push('Book ' + n + ' ' + f); }));
      check('Books One and Two hold the pictures, the battle and walk models (plain and evolved) and the two relic lines of Tavi and Wick, each file under 100 MB', !gone.length, gone.length ? gone.join(', ') : files.length + ' files in each book');
      const rigs = n => X[n].run('typeof 1') && fs.readFileSync(path.join(ROOT, DIRS[n], 'js/rigs3d.js'), 'utf8'), b3d = n => fs.readFileSync(path.join(ROOT, DIRS[n], 'js/battle3d.js'), 'utf8'), t3d = n => fs.readFileSync(path.join(ROOT, DIRS[n], 'js/town3d.js'), 'utf8');
      check('the 3D layers of Books One and Two know Tavi and Wick: a rig for each battle model, the evolved models, and the walk models (Wick with its own short legs)', [1, 2].every(n => ['tavi:', 'tavi_evo_b:', 'wick:', 'wick_evo_b:'].every(k => rigs(n).includes('  ' + k + ' [[')) && /tavi_evo: 'tavi_evo_b', wick_evo: 'wick_evo_b'/.test(b3d(n)) && /WALK = new Set\(\['lyra', 'ren', 'suri', 'vega', 'tavi', 'wick'\]\)/.test(t3d(n)) && /WALK_SHAPE = \{ wick_walk:/.test(t3d(n)) && /WALK_REL = \{ tavi: 0\.88, wick: 0\.6 \}/.test(t3d(n))));
    }

    /* the way forward: Book Three opens from Book Two when Book Two is cleared, and from Book One only once the party has been there */
    {
      const mg = {}, X = await open3(mg);
      const ways = n => X[n].run('JSON.stringify(Travel.ways().map(w => [w.n, !!w.shut, w.shut ? w.small : Travel.label(w)]))'), btn = n => [X[n].run('Travel.endButton()'), X[n].run('Travel.titleButton()')];
      X[1].run('G = newState(); G.flags.intro = true; G.flags.done = true; null'); await X[1].run('Store.set("auto", saveText())'); await X[1].run('Travel.scan()');
      check('Book One cleared, Book Three never visited: the harbour sails to Book Two only, and "Continue in" names Book Two', ways(1) === JSON.stringify([[2, false, 'Sail to the lands of the Four Suns (Book Two)']]) && />Continue in Book Two</.test(btn(1)[0]) && !/Book Three/.test(X[1].run('Travel.buttons()') + btn(1).join('')), ways(1));
      await X[3].run('Travel.scan()');
      check('Book Three does not begin from Book One, even a cleared one: Book Two comes first', (await X[3].run('Travel.land(1)')) === false && X[3].run('G') === null);
      X[2].run('G = freshState(); G.node = G.town = homeTown(); null'); await X[2].run('Store.set("auto", saveText())'); await X[2].run('Travel.scan()');
      check('Book Two not cleared: the way to Book Three is shut ("Not yet. First finish Book Two."), and no box or title offers it', ways(2) === JSON.stringify([[1, false, 'Sail back to the Sunken Coast (Book One)'], [3, true, 'Not yet. First finish Book Two.']]) && btn(2).join('') === '' && (X[2].run('Travel.buttons()').match(/onclick/g) || []).length === 1, ways(2));
      await X[3].run('Travel.scan()');
      check('Book Three does not begin from a Book Two that is not cleared', (await X[3].run('Travel.land(2)')) === false && X[3].run('G') === null);
      X[2].run('G.flags.done = true; null'); await X[2].run('Store.set("auto", saveText())'); await X[2].run('Travel.scan()');
      check('Book Two cleared: the ship has "Sail on to the Windward Isles (Book Three)", and the end box and the title screen have "Continue in Book Three"', ways(2) === JSON.stringify([[1, false, 'Sail back to the Sunken Coast (Book One)'], [3, false, 'Sail on to the Windward Isles (Book Three)']]) && btn(2).every(b => />Continue in Book Three</.test(b) && /Travel\.(go|fromTitle)\(3\)/.test(b)), ways(2) + ' ' + btn(2).join(' ').replace(/<[^>]+>/g, '|'));
      await X[3].run('Travel.scan()'); const r = await X[3].run('Travel.land(2).catch(e => "threw: " + e.message)'); await wait(40);
      check('Book Two cleared: Book Three begins with its party', r === true && X[3].run('!!G && G.flags.from2 === true && G.party.length') === X[2].run('G.party.length'), String(r));
      await X[3].run('Travel.lead().then(() => Store.set("auto", saveText()))'); await X[1].run('Travel.scan()');
      check('once the party has been in Book Three, the harbour of Book One sails there too: "Sail to the Windward Isles (Book Three)"', ways(1) === JSON.stringify([[2, false, 'Sail to the lands of the Four Suns (Book Two)'], [3, false, 'Sail to the Windward Isles (Book Three)']]), ways(1));
      /* the Windows launcher: one launcher, three folders side by side: the voyage on is a plain link to the folder of Book Three */
      IDS[3] = 'eclipse-saga-3'; const L = launcher(), ml = {}; L.disk[3] = {};
      const P = load(2, ml, { fetch: L.fetchFor(2) }); await wait(150);
      P.run('G = freshState(); G.node = G.town = homeTown(); G.flags.done = true; G.gil = 2468; Travel.heal(G); null'); await P.run('Travel.lead().then(() => Store.set("auto", saveText()))'); await P.run('Travel.scan()'); await P.run('Travel.go(3)');
      const side3 = SIDE + 'Eclipse%20Saga%20Book%20Three/';
      check('one launcher, three books side by side: Book Two finds Book Three in the folder beside it, and the voyage on is a plain link with ?from=2', P.run('Travel.present(3)') === true && P.run('Travel.addr[3]') === side3 && P.run('location.href') === side3 + '?from=2' && !L.asked.some(a => /travel/.test(a)) && !Object.keys(ml).length, String(P.run('location.href')));
      const Q = load(3, ml, { fetch: L.fetchFor(3), search: '?from=2' }); await wait(250);
      check('one launcher: Book Three opens with the party of Book Two, and writes only its own save file', Q.run('!!G && G.gil') === 2468 && Q.run('!!G && G.flags.from2') === true && !Object.keys(ml).length && JSON.parse(L.disk[2].auto).state.gil === 2468 && !L.disk[1].auto, 'Sol ' + Q.run('G && G.gil'));
    }

    const m3 = {}, T = await open3(m3);
    const packT = n => JSON.parse(T[n].run('JSON.stringify(Travel.packOf(G))')), stT = n => JSON.parse(T[n].run('JSON.stringify(G)'));
    const fly = async (a, b) => { await T[a].run('Travel.lead().then(() => Store.set("auto", saveText()))'); await T[b].run('Travel.scan()'); const r = await T[b].run('Travel.land(' + a + ').catch(e => "threw: " + e.message)'); await wait(30); return r; };
    const world3 = s => { const w = Object.assign({}, s); T[3].run('Travel.PACK').concat(['away', 'saga', 'at']).forEach(k => delete w[k]); return w; };
    const num = (n, id) => JSON.parse(T[n].run('JSON.stringify((() => { const m = G.party.find(x => x.id === "' + id + '"), s = statsFor(G, m); return [s.hp, s.mp, Math.round(s.atk), Math.round(s.mag), s.spd, evoOdName(G, m.id), GEAR[m.id].w[G.gear[m.id].w], GEAR[m.id].a[G.gear[m.id].a], skillsOf({ id: m.id, lvl: m.lvl, hero: true }).map(x => x.id).join(), heroEls(m.id, G.form).join()]; })())'));
    const nums = n => Object.fromEntries(stT(n).party.map(m => [m.id, num(n, m.id)]));
    const IDS7 = ['kai', 'lyra', 'ren', 'suri', 'vega', 'tavi', 'wick'];

    /* a party of seven in Book Three: four evolved, relics, runes, boots and kits of all three books, the glass, three shards, the Sky Charts */
    T[3].run(`G = newState(); ['lyra', 'ren', 'suri', 'vega', 'tavi', 'wick'].forEach(id => addMember(id));
      G.party.forEach((m, i) => { m.lvl = 46 - i; m.xp = 500 + 31 * i; m.od = 10 * i; });
      Object.keys(HEROES).forEach(id => { G.gear[id].w = 4; G.gear[id].a = 4; G.own[id] = { w: 4, a: 4 }; });
      G.gear.kai.w = 5; G.own.kai.w = 5; G.gear.suri.w = 5; G.own.suri.w = 5; G.gear.vega.w = 5; G.own.vega.w = 5; G.gear.wick.a = 3;
      G.gear.kai.b = 'ds_striders'; G.gear.kai.k = 'cn_fourcrest'; G.gear.kai.r = 'tide'; G.gear.tavi.b = 'wi_grips'; G.gear.tavi.k = 'charm'; G.gear.tavi.r = 'ember'; G.gear.wick.k = 'mf_hood'; G.gear.wick.r = 'storm'; G.gear.lyra.k = 'ng_leaf';
      G.wear = { ds_striders: 1, cn_fourcrest: 1, wi_grips: 1, mf_hood: 2, ng_leaf: 1, charm: 2 };
      G.gil = 76543; G.secs = 123456; G.form = 4; G.team = ['kai', 'suri', 'vega']; G.glass = 'Metal';
      Object.assign(G.items, { potion: 9, elixir: 2, sparekey: 3 }); G.mats = { ds_glass: 4, ember: 6, wi_silk: 5, ng_bark: 2 };
      G.dragon = { stage: 3, fed: 60, wins: 12, food: { Fire: 9, Water: 4 }, skill: 88, badges: { test: true, bias: true, clean: true } };
      G.evo = { lyra: 1, ren: 1, suri: 1, vega: 1 }; G.sky = { skill: 55, badges: { grid: true, fuel: true } };
      ['from2', 'wi_arrive', 'wi_mended', 'wi_shard', 'mf_shard', 'gt_shard', 'gt_wick'].forEach(f => { G.flags[f] = true; });
      G = cleanState({ state: G }); G.node = G.town = homeTown(); Travel.heal(G); null`);
    const s3a = stT(3), p3a = packT(3), n3a = nums(3);
    check('Book Three: a party of seven with four evolved heroes, the glass and three Sunrise Shards is a sound save', s3a.party.length === 7 && same(s3a.evo, { lyra: 1, ren: 1, suri: 1, vega: 1 }) && s3a.glass === 'Metal' && T[3].run('dawnShards(G)') === 3 && p3a.shards === 3 && p3a.glass === 'Metal' && T[3].run('teamOf(G).length') === 3 && !(s3a.away || {}).heroes,
      s3a.party.map(m => m.id + ' ' + m.lvl).join(', '));

    /* Three -> One (never played there) */
    let r = await fly(3, 1); const s1 = stT(1), p1 = packT(1), n1 = nums(1);
    check('Three to One: all seven heroes stand in the party on the island, in their order; nobody and nothing waits aside', r === true && same(s1.party.map(m => m.id), IDS7) && HAS(s1.away) && s1.glass === 'Metal' && s1.shards === 3 && T[1].run('dawnShards(G)') === 3,
      String(r) + ' ' + s1.party.map(m => m.id + ' ' + m.lvl).join(', ') + '; away ' + JSON.stringify(s1.away || null));
    check('Three to One: the pack is equal, thing for thing (Sol, items, materials, weapons, armour, boots, kits, runes, levels, XP, the dragon, the glass, the shards, the Sky Charts)', same(heal(p1), heal(p3a)), same(heal(p1), heal(p3a)) ? p1.party.length + ' heroes, ' + p1.gil + ' Sol, ' + Object.keys(p1.wear).length + ' kinds of boots and kits, ' + Object.keys(p1.mats).length + ' materials, Spare Keys ' + p1.items.sparekey + ', dragon skill ' + p1.dragon.skill + ', Sky Charts ' + p1.sky.skill : diff(heal(p1), heal(p3a)));
    check('every hero has the same numbers, finishing move, weapon, armour, abilities and element in Book One as in Book Three (Tavi and Wick too)', IDS7.every(id => same(n1[id], n3a[id])), IDS7.map(id => id + ' HP ' + n1[id][0] + (same(n1[id], n3a[id]) ? '' : ' (Book Three: ' + JSON.stringify(n3a[id]) + ' here: ' + JSON.stringify(n1[id]) + ')')).join(', '));
    check('Book One: Tavi wears her boots, kit and rune, Wick its kit and rune; three fight, four wait in reserve; all are at full HP', same(s1.gear.tavi, s3a.gear.tavi) && same(s1.gear.wick, s3a.gear.wick) && same(s1.own.tavi, s3a.own.tavi) && T[1].run('teamOf(G).slice().sort().join()') === 'kai,suri,vega' && T[1].run('G.party.every(m => { const s = statsFor(G, m); return m.hp === s.hp && m.mp === s.mp; })'), JSON.stringify(s1.gear.tavi) + ' ' + JSON.stringify(s1.gear.wick));
    T[1].run('G.team = ["kai", "tavi", "wick"]; G.glass = "Water"; null');
    check('Book One: Tavi and Wick can be two of the three who fight; Wick\'s magic follows its glass (Water now); Tavi\'s hook reaches flying monsters', T[1].run('teamOf(G).slice().sort().join()') === 'kai,tavi,wick' && T[1].run('heroEls("wick", G.form).join()') === 'Water' && T[1].run('heroEls("tavi", G.form).join()') === 'Water' && T[1].run('HEROES.tavi.ranged') === true && T[1].run('cleanState({ state: JSON.parse(JSON.stringify(G)) }).team.join()') === 'kai,tavi,wick' && num(1, 'tavi')[8] === 'snare,downpour,twice' && num(1, 'wick')[8] === 'why,glow', num(1, 'tavi')[8] + ' / ' + num(1, 'wick')[8]);
    check('a save and a load in Book One change nothing', same(JSON.parse(T[1].run('JSON.stringify(Travel.packOf(cleanState({ state: JSON.parse(JSON.stringify(G)) })))')), packT(1)) && HAS(JSON.parse(T[1].run('JSON.stringify(cleanState({ state: JSON.parse(JSON.stringify(G)) }).away || null)'))));
    T[1].run('G.gil += 111; G.party[1].lvl += 1; G.items.potion += 2; G.party[5].xp += 40; G.flags.done = true; G.clears.coast = 2; null');
    const want = JSON.parse(JSON.stringify(p3a)); want.gil += 111; want.party[1].lvl += 1; want.items.potion += 2; want.party[5].xp += 40; want.team = ['kai', 'tavi', 'wick']; want.glass = 'Water';
    const world1 = stT(1);

    /* One -> Two (never played there) */
    r = await fly(1, 2); const s2 = stT(2), p2 = packT(2), n2 = nums(2);
    check('One to Two: the same seven, with what they earned on the island; nobody waits aside; Tavi and Wick still fight beside Kai', r === true && same(heal(p2), heal(want)) && same(s2.party.map(m => m.id), IDS7) && HAS(s2.away) && s2.flags.from1 === true && T[2].run('teamOf(G).slice().sort().join()') === 'kai,tavi,wick' && s2.glass === 'Water' && s2.shards === 3,
      same(heal(p2), heal(want)) ? String(r) + ', ' + p2.gil + ' Sol; away ' + JSON.stringify(s2.away || null) : diff(heal(p2), heal(want)));
    { const n1b = nums(1); check('every hero has the same numbers in Book Two as in Book One', IDS7.every(id => same(n2[id], n1b[id])), IDS7.map(id => id + ' HP ' + n2[id][0]).join(', ')); }
    T[2].run('G.gil += 222; G.wear.ds_scarf = 1; G.gear.ren.k = "ds_scarf"; G.dragon.skill = 91; G.party[6].xp += 77; null');
    want.gil += 222; want.wear.ds_scarf = 1; want.gear.ren.k = 'ds_scarf'; want.dragon.skill = 91; want.party[6].xp += 77;
    const world2 = stT(2);

    /* Two -> Three (its own save is there) */
    r = await fly(2, 3); const s3b = stT(3), p3b = packT(3), n3b = nums(3);
    check('round trip Three, One, Two, Three: the pack is the same, plus what was earned on the way', r === true && same(heal(p3b), heal(want)), same(heal(p3b), heal(want)) ? p3b.gil + ' Sol, Lyra Lv ' + p3b.party[1].lvl + ', potions ' + p3b.items.potion + ', dragon skill ' + p3b.dragon.skill + ', Ren wears ' + p3b.gear.ren.k + ', Tavi XP ' + p3b.party[5].xp + ', Wick XP ' + p3b.party[6].xp : String(r) + ' ' + diff(heal(p3b), heal(want)));
    check('Book Three: all seven stand in the party again, in their old order; the glass is Water now, the three shards, the four evolutions and the Sky Charts skill are held', same(s3b.party.map(m => m.id), IDS7) && same(s3b.gear.tavi, s3a.gear.tavi) && same(s3b.gear.wick, s3a.gear.wick) && !(s3b.away && s3b.away.heroes) && s3b.glass === 'Water' && T[3].run('dawnShards(G)') === 3 && same(s3b.evo, s3a.evo) && same(s3b.sky, s3a.sky) && same(s3b.team, ['kai', 'tavi', 'wick']),
      s3b.party.map(m => m.id + ' ' + m.lvl).join(', '));
    check('Book Three\'s own world is exactly as it was left', same(world3(s3b), world3(s3a)), same(world3(s3b), world3(s3a)) ? Object.keys(world3(s3b)).join(' ') : diff(world3(s3b), world3(s3a)));
    check('every hero has the same numbers in Book Three as before the voyage (Lyra gained a level, Ren a kit, Wick\'s glass is Water)', ['kai', 'suri', 'vega', 'tavi'].every(id => same(n3b[id], n3a[id])) && n3b.lyra[0] > n3a.lyra[0] && same(n3b.wick.slice(0, 9), n3a.wick.slice(0, 9)) && n3b.wick[9] === 'Water', IDS7.map(id => id + ' HP ' + n3b[id][0]).join(', '));
    check('every hero is at full HP and MP after the voyage, and the autosave from before is kept in "back"', T[3].run('G.party.every(m => { const s = statsFor(G, m); return m.hp === s.hp && m.mp === s.mp; })') && !!m3[KEY[3] + 'back'] && JSON.parse(m3[KEY[3] + 'back']).state.gil === 76543);
    check('the airship of Book Three flies back to both earlier books', same(T[3].run('JSON.stringify(Travel.ways().map(w => [w.n, !!w.shut]))'), JSON.stringify([[1, false], [2, false]])) && /Fly back to the Sunken Coast \(Book One\)/.test(T[3].run('Travel.buttons()')) && /Fly back to the Burning Desert \(Book Two\)/.test(T[3].run('Travel.buttons()')));

    /* EVOLVED TAVI AND WICK, with Rainhook and Morning Glass awake, and all five shards */
    T[3].run(`G.evo.tavi = 1; G.evo.wick = 1; ['tavi', 'wick'].forEach(id => { G.gear[id].w = 5; G.own[id].w = 5; });
      ['ta_open', 'ta_done', 'side_ta_bridge', 'wk_open', 'wk_done', 'wk_back', 'mr_shard', 'ng_shard'].forEach(f => { G.flags[f] = true; });
      G.chap = { ta: STORIES.ta.steps.length, wk: STORIES.wk.steps.length }; G = cleanState({ state: G }); Travel.heal(G); null`);
    const s3c = stT(3), n3c = nums(3), six = { lyra: 1, ren: 1, suri: 1, vega: 1, tavi: 1, wick: 1 };
    check('Book Three: Tavi the Raincaster and Wick the Lamplighter, with Rainhook and Morning Glass and five shards, are a sound save', same(s3c.evo, six) && n3c.tavi[5] === 'Long Cast' && n3c.wick[5] === 'Forty Whys' && n3c.tavi[6] === 'Rainhook' && n3c.wick[6] === 'Morning Glass' && n3c.tavi[0] > n3b.tavi[0] && T[3].run('dawnShards(G)') === 5,
      'Tavi HP ' + n3b.tavi[0] + ' to ' + n3c.tavi[0] + ', ' + n3c.tavi[5] + ', ' + n3c.tavi[6] + '; Wick HP ' + n3b.wick[0] + ' to ' + n3c.wick[0] + ', ' + n3c.wick[5] + ', ' + n3c.wick[6]);
    r = await fly(3, 1); const s1c = stT(1), n1c = nums(1);
    check('evolved Tavi and Wick, Three to One: both stand in the party evolved, with their relic weapons, the same numbers and finishing moves; all six evolutions and five shards are held; nothing waits aside', r === true && same(s1c.party.map(m => m.id), IDS7) && same(s1c.evo, six) && s1c.gear.tavi.w === 5 && s1c.gear.wick.w === 5 && s1c.shards === 5 && HAS(s1c.away) && IDS7.every(id => same(n1c[id], n3c[id])) && T[1].run('teamOf(G).slice().sort().join()') === 'kai,tavi,wick',
      String(r) + ' evo ' + JSON.stringify(s1c.evo) + '; ' + ['tavi', 'wick'].map(id => n1c[id][5] + ' / ' + n1c[id][6] + ' / HP ' + n1c[id][0] + (same(n1c[id], n3c[id]) ? '' : ' (Book Three: ' + JSON.stringify(n3c[id]) + ')')).join('; ') + '; away ' + JSON.stringify(s1c.away || null));
    check('Book One\'s own world is exactly as it was left', same(world3(s1c), world3(world1)), same(world3(s1c), world3(world1)) ? Object.keys(world3(s1c)).join(' ') : diff(world3(s1c), world3(world1)));
    check('Book One: the pictures of the evolved Tavi and Wick are the ones that are shown, in battle and standing', T[1].run('EVO.tavi.art + "," + EVO.wick.art + "," + ART.tavi_evo.file + "," + ART.wick_evo.file + "," + ART.tavi_evo_stand.file + "," + ART.wick_evo_stand.file') === 'tavi_evo,wick_evo,tavi_evo_b_cut,wick_evo_b_cut,tavi_evo_walk_cut,wick_evo_walk_cut' && T[1].run('evoWalk(G, "tavi") + "," + evoWalk(G, "wick")') === 'tavi_evo_walk,wick_evo_walk' && T[1].run('evoSpell(G, { hero: true, id: "wick", el: "Water" }, "Water")') === T[1].run('EVO_STEP.spell') && T[1].run('evoSpell(G, { hero: true, id: "wick", el: "Water" }, "Fire")') === 1);
    T[1].run('G.gil += 5; null');
    r = await fly(1, 2); const s2c = stT(2), n2c = nums(2);
    check('evolved Tavi and Wick, One to Two: the same there', r === true && same(s2c.party.map(m => m.id), IDS7) && same(s2c.evo, six) && s2c.gear.tavi.w === 5 && s2c.gear.tavi.b === 'wi_grips' && s2c.shards === 5 && HAS(s2c.away) && IDS7.every(id => same(n2c[id], n3c[id])), String(r) + ' evo ' + JSON.stringify(s2c.evo) + '; away ' + JSON.stringify(s2c.away || null));
    check('Book Two\'s own world is exactly as it was left', same(world3(s2c), world3(world2)), same(world3(s2c), world3(world2)) ? Object.keys(world3(s2c)).join(' ') : diff(world3(s2c), world3(world2)));
    r = await fly(2, 3); const s3d = stT(3), n3d = nums(3);
    check('evolved Tavi and Wick, back in Book Three: evolved, with the same numbers, finishing moves and relic weapons, and 5 Sol more', r === true && same(s3d.evo, six) && same(n3d, n3c) && same(s3d.party.map(m => m.id), IDS7) && !(s3d.away && s3d.away.heroes) && s3d.gear.tavi.w === 5 && s3d.gear.wick.w === 5 && s3d.gil === s3c.gil + 5, String(r) + ' evo ' + JSON.stringify(s3d.evo));
    check('evolved Tavi and Wick: Book Three\'s own world (the two stories told) is exactly as it was left', same(world3(s3d), world3(s3c)) && s3d.flags.ta_done && s3d.flags.wk_back && same(s3d.chap, s3c.chap), same(world3(s3d), world3(s3c)) ? 'flags ' + Object.keys(s3d.flags).length + ', chap ' + JSON.stringify(s3d.chap) : diff(world3(s3d), world3(s3c)));
    r = await fly(3, 2); const s2d = stT(2); r = r === true && await fly(2, 3); const s3e = stT(3);
    check('straight to Book Two and back: the same', r === true && same(s2d.party.map(m => m.id), IDS7) && same(s2d.evo, six) && same(s3e.evo, six) && same(nums(3), n3c) && s3e.party.length === 7, String(r) + ' ' + JSON.stringify(s3e.evo));

    /* a save as v1.1.1 of Book Two wrote it after a visit from Book Three: Tavi and Wick wait in away.heroes, the glass and the shards in away.more */
    {
      await fly(3, 2);
      const old = JSON.parse(T[2].run('JSON.stringify({ game: GAME_ID, v: 1, when: 5, state: G })')), s = old.state;
      const aside = ['tavi', 'wick'].map(id => Object.assign({}, s.party.find(m => m.id === id), { gear: s.gear[id], own: s.own[id] }));
      s.party = s.party.filter(m => m.id !== 'tavi' && m.id !== 'wick'); ['tavi', 'wick'].forEach(id => { delete s.gear[id]; delete s.own[id]; delete s.evo[id]; });
      s.team = ['kai', 'suri', 'vega']; s.away = { heroes: aside, more: { glass: s.glass, shards: s.shards } }; delete s.glass; delete s.shards; delete s.sky;
      const c = JSON.parse(T[2].run('JSON.stringify(cleanState(' + JSON.stringify(old) + '))')), was = stT(2), tv = id => c.party.find(m => m.id === id), tw = id => was.party.find(m => m.id === id);
      check('a save written by v1.1.1 of Book Two, in which Tavi and Wick waited aside: v1.2.0 puts both back into the party with level, XP and all they wear, and the glass and the shards into the game', !!c && c.party.length === 7 && tv('tavi').lvl === tw('tavi').lvl && tv('wick').xp === tw('wick').xp && same(c.gear.tavi, was.gear.tavi) && same(c.gear.wick, was.gear.wick) && same(c.own.wick, was.own.wick) && c.glass === was.glass && c.shards === 5 && !(c.away && (c.away.heroes || c.away.more)),
        c ? c.party.map(m => m.id + ' ' + m.lvl).join(', ') + '; away ' + JSON.stringify(c.away || null) : 'no game');
      const pk = JSON.parse(T[2].run('JSON.stringify(Travel.packOf(' + JSON.stringify(s) + '))'));
      check('the pack of that old save holds the seven heroes, the glass and the five shards', pk.party.length === 7 && pk.glass === was.glass && pk.shards === 5 && pk.gear.tavi.w === 5 && !('glass' in pk.more));
    }

    /* a hero and a thing that no book knows are still kept safe, in all three books, beside a party that holds Tavi and Wick */
    {
      await T[2].run('Store.set("auto", saveText())');
      const raw = JSON.parse(m3[KEY[2] + 'auto']), stranger = { id: 'zz_fisher', lvl: 44, xp: 321, hp: 900, mp: 200, od: 40, gear: { w: 3, a: 2, b: 'zz_boots', k: 'charm', r: 'tide' }, own: { w: 4, a: 2 } };
      { const m = Object.assign({}, stranger); delete m.gear; delete m.own; raw.state.party.push(m); raw.state.gear.zz_fisher = stranger.gear; raw.state.own.zz_fisher = stranger.own; }
      raw.state.items.moonpearl = 2; raw.state.gear.wick.b = 'zz_boots'; raw.state.wear.zz_boots = 2; raw.state.zz_count = 3;
      m3[KEY[2] + 'auto'] = JSON.stringify(raw); await T[2].run('loadFrom("auto")'); await wait(20);
      const kept = a => !!a && same(a.heroes, [stranger]) && same(a.items, { moonpearl: 2 }) && same(a.wear, { zz_boots: 2 }) && same(a.worn, { wick: { b: 'zz_boots' } }) && (a.more || {}).zz_count === 3;
      const a2 = stT(2).away; let ok = kept(a2) && stT(2).party.length === 7;
      r = await fly(2, 1); const a1 = stT(1).away; ok = ok && r === true && kept(a1) && stT(1).party.length === 7;
      r = await fly(1, 3); const a3 = stT(3).away; ok = ok && r === true && kept(a3) && stT(3).party.length === 7;
      r = await fly(3, 2); const a2b = stT(2).away, pk = packT(2); ok = ok && r === true && kept(a2b) && stT(2).party.length === 7;
      check('a hero no book knows, with a thing, a pair of boots on Wick and a loose value no book knows: kept untouched in away through Two, One, Three and back to Two, while Tavi and Wick stand in the party', ok && pk.party.length === 8 && pk.gear.wick.b === 'zz_boots' && pk.items.moonpearl === 2 && pk.more.zz_count === 3,
        'Book Two ' + JSON.stringify(a2).slice(0, 150) + ' | Book One ' + kept(a1) + ' | Book Three ' + kept(a3) + ' | Book Two again ' + kept(a2b) + ' | pack ' + pk.party.map(m => m.id).join(','));
    }

    /* a party of Book Two arrives in a Book Three that was never played */
    {
      const m4 = {}, V = { 2: load(2, m4), 3: load(3, m4) }; await wait(150);
      [2, 3].forEach(n => V[n].run('Travel.there = { 1: false, 2: true, 3: true }; null'));
      V[2].run(`G = newState(); ['lyra', 'ren', 'suri', 'vega'].forEach(id => addMember(id));
        G.party.forEach((m, i) => { m.lvl = 33 - i; m.xp = 200 + 17 * i; m.od = 20 * i; });
        Object.keys(HEROES).forEach(id => { G.gear[id].w = 4; G.gear[id].a = 4; G.own[id] = { w: 4, a: 4 }; });
        ['kai', 'lyra', 'ren', 'suri', 'vega'].forEach(id => { G.gear[id].w = 5; G.own[id].w = 5; });
        G.gear.kai.b = 'ic_springs'; G.gear.kai.k = 'cn_fourcrest'; G.gear.kai.r = 'tide'; G.gear.suri.k = 'jg_satchel'; G.gear.vega.b = 'jg_waders'; G.gear.vega.r = 'ember';
        G.wear = { ic_springs: 1, cn_fourcrest: 1, jg_satchel: 1, jg_waders: 1, ds_scarf: 2, travel: 1 };
        G.gil = 43210; G.secs = 54321; G.form = 4; G.team = ['kai', 'suri', 'vega'];
        Object.assign(G.items, { potion: 12, hipotion: 7, megapotion: 3, ether: 5, elixir: 2, revive: 4, tent: 1 }); G.mats = { ds_glass: 6, ds_coal: 3, ic_cog: 2, jg_pearl: 4, cn_sunstone: 5, cn_shard: 1, ember: 3 };
        G.dragon = { stage: 3, fed: 80, wins: 20, food: { Fire: 20, Earth: 7 }, skill: 100, badges: { test: true, fair: true, enough: true, bias: true, clue: true, clean: true } };
        G.evo = { lyra: 1, ren: 1, suri: 1, vega: 1 }; Object.keys(QUESTS).slice(0, 5).forEach(k => { G.q[k] = 'done'; });
        LANDS.forEach(l => { G.flags[l.sunFlag] = true; }); ['from1', 'done', 'su_open', 'su_done', 'vg_open', 'vg_done', 'vg_back'].forEach(f => { G.flags[f] = true; });
        G = cleanState({ state: G }); G.node = G.town = homeTown(); Travel.heal(G); null`);
      const v2 = JSON.parse(V[2].run('JSON.stringify(G)')), pv2 = JSON.parse(V[2].run('JSON.stringify(Travel.packOf(G))'));
      const numV = (n, id) => JSON.parse(V[n].run('JSON.stringify((() => { const m = G.party.find(x => x.id === "' + id + '"), s = statsFor(G, m); return [s.hp, s.mp, Math.round(s.atk), Math.round(s.mag), s.spd, m.hp, m.mp, evoOdName(G, m.id), GEAR[m.id].w[G.gear[m.id].w], skillsOf({ id: m.id, lvl: m.lvl, hero: true }).map(x => x.id).join()]; })())'));
      check('a party that has never been in Book Three has nothing in away', !v2.away, JSON.stringify(v2.away || null));
      await V[2].run('Travel.lead().then(() => Store.set("auto", saveText()))'); await V[3].run('Travel.scan()');
      const rv = await V[3].run('Travel.land(2).catch(e => "threw: " + e.message)'); await wait(40);
      const v3 = JSON.parse(V[3].run('JSON.stringify(G)')), pv3 = JSON.parse(V[3].run('JSON.stringify(Travel.packOf(G))')), strip = p => { p = heal(p); delete p.glass; delete p.shards; delete p.sky; return p; };     // Book Three gives every game a glass and the Sky Charts from the start
      check('Book Two cleared to a new Book Three: the party lands and the story of Book Three begins', rv === true && v3.flags.from2 === true && !v3.flags.done && !v3.flags.ds_sun && !(v3.away || {}).heroes && !(v3.away || {}).items, String(rv) + ' away ' + JSON.stringify(v3.away || null));
      check('Book Two to Book Three: the pack is equal, thing for thing (five heroes, four evolved, five relics, runes, boots, kits, materials, items, the dragon with skill 100 and six badges)', same(strip(pv3), strip(pv2)), same(strip(pv3), strip(pv2)) ? 'Kai Lv ' + pv3.party[0].lvl + ', ' + pv3.gil + ' Sol, ' + Object.keys(pv3.wear).length + ' kinds of boots and kits, ' + Object.keys(pv3.mats).length + ' materials, dragon skill ' + pv3.dragon.skill + ', ' + Object.keys(pv3.dragon.badges).length + ' badges' : diff(strip(pv3), strip(pv2)));
      check('every hero has the same numbers, finishing move, relic weapon and abilities in Book Three as in Book Two', v2.party.every(m => same(numV(2, m.id), numV(3, m.id))), v2.party.map(m => m.id + ' HP ' + numV(3, m.id)[0] + ' ' + numV(3, m.id)[7] + ' / ' + numV(3, m.id)[8]).join('; '));
    }
  }

  console.log(results.join('\n')); console.log(failed ? '\n' + failed + ' CHECK(S) FAILED' : '\nAll ' + results.length + ' checks passed.');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log(results.join('\n')); console.log('THE TEST STOPPED: ' + (e && e.stack || e)); process.exit(1); });
