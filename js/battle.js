/* Eclipse Saga - battle engine: turn order, commands, fiend behaviour, effects and the battle screen */

let B = null;            // the running battle: { foes, bg, state, boss, canRun, onWin, onLose, onRun, noReward }
let BS = null;           // the game state the battle reads and writes (party, form, items, gil)
let units = [], bench = [], active = null, target = null, busy = false, menuState = 'root', ended = false, chosen = '', auto = false;
let battleSnap = '', battleTok = 0, novaActive = false;
let fx = [], pops = [], shakeEnd = 0, darkEnd = 0, flashEnd = 0, flashCol = '#fff';

const HERO_SLOTS = { 1: [[330, 320]], 2: [[215, 328], [345, 314]], 3: [[105, 292], [222, 326], [345, 316]] };
const FOE_SLOTS = { 1: [[730, 340]], 2: [[610, 318], [800, 348]], 3: [[540, 302], [672, 352], [800, 314]] };

/* run something later, but only if this same battle is still on */
function later(ms, fn) { const k = battleTok; setTimeout(() => { if (k === battleTok && mode === 'battle') fn(); }, ms); }

const U = id => units.find(u => u.id === id);
const heroes = () => units.filter(u => u.hero);
const foes = () => units.filter(u => !u.hero && !u.ally);
const alive = a => a.filter(u => u.hp > 0);
const artKey = u => (!u.hero ? u.tid : u.id !== 'kai' ? evoArt(BS, u.id) : BS.form >= 4 && artPic('kai_final') ? 'kai_final' : u.awake > 0 && artPic('kai_awake') ? 'kai_awake' : 'kai');
const A = u => ART[artKey(u)];
const topY = u => u.y - A(u).h;
const unitEls = u => heroEls(u.id, BS.form);
const defEl = u => (u.id === 'kai' && BS.form === 4 ? null : u.el);
const speed = u => u.spd * (u.awake > 0 ? 2 : 1) * speedMod(u);
function mult(att, def) { if (!att || !def) return 1; if (BEATS[att] === def) return 1.5; if (BEATS[def] === att) return 0.5; return 1; }
const tagOf = m => (m > 1 ? 'WEAK!' : m < 1 ? 'RESIST' : '');
function order(n) {
  const a = alive(units).map(u => ({ u, t: u.next })), out = [];
  while (out.length < n && a.length) { a.sort((p, q) => p.t - q.t); out.push(a[0].u); a[0].t += 100 / speed(a[0].u); }
  return out;
}
function phys(a, t) {
  if (t.armoured && !HEROES[a.id].pierce) return [0.5, 'ARMOUR'];
  if (t.flying && !HEROES[a.id].ranged) return [0.5, 'FLYING'];
  return [1, ''];
}
const power = u => (u.awake > 0 ? 1.6 : 1) * rnd(0.92, 1.08);
const spellCost = u => TIERS[spellTier(u.lvl)].mp;
const teamPower = team => team.reduce((n, h) => n + (h.atk + h.mag) / 2, 0);
const hint = s => { $('hint').textContent = s; };
function showBanner(who, label) { const b = $('banner'); b.innerHTML = '<span style="color:#fff">' + esc(who.toUpperCase()) + '</span> &#9654; ' + esc(label); b.style.display = 'block'; }
/* a number or a word that rises and fades. It is kept where it can be read: inside the stage, under the buttons (top left) and the
   banner (top), left of the list of turns, and under any other one that was just shown at the same spot, so that twelve hits
   in a row can all be read. half: half its width, near enough. */
function pop(text, x, y, color, size) {
  size = size || 20; const t0 = now(), half = String(text).length * size * 0.33;
  x = Math.max(half + 4, Math.min(x, 874 - half)); y = Math.max(y, (x - half < 150 ? 118 : 82) + 38 + size * 0.8);   // it rises 38 px while it is shown
  for (let n = 0; n < 8 && pops.some(q => t0 - q.t0 < 900 && Math.abs(q.x - x) < half + q.half && Math.abs(q.y - (t0 - q.t0) / 1300 * 38 - y) < (size + q.size) * 0.45); n++) y += 22;
  pops.push({ text, x, y, color, size, half, t0 });
}
function flash(col, ms) { flashCol = col; flashEnd = now() + ms; }
function addFx(o) { fx.push(o); sound(o.type, o); if (o.type === 'strike' && o.big && o.el) play('el_' + o.el, 0.7); }
function gainKi(u) { if (u.hero && u.hp > 0) u.ki = Math.min(3, u.ki + 1); }
function addOd(u, n) { if (u.hero && u.hp > 0) u.od = Math.min(100, u.od + n); }

/* ---------- the team and the reserve ---------- */
/* Up to three heroes fight. The others wait in reserve: a hero can change places with one of them on their own turn,
   and when a hero falls, a reserve hero steps in by themselves. */
const TEAM_MAX = 3;
/* Book Three: in the Garden of Jars Vega walks ahead alone. Until he is found he is away: he does not fight or wait in reserve. */
const heroAway = (state, id) => id === 'vega' && !!state.flags && !!state.flags.ng_cloak && !state.flags.ng_vega;
function teamOf(state) {
  const solo = stTeam(state); if (solo) return solo;                    // a hero's own story: that hero fights alone
  const have = state.party.map(m => m.id).filter(id => !stOut(state, id) && !heroAway(state, id)), t = (state.team || []).filter((id, i, a) => have.includes(id) && a.indexOf(id) === i).slice(0, TEAM_MAX);
  have.forEach(id => { if (t.length < TEAM_MAX && !t.includes(id)) t.push(id); });
  const place = id => (id === 'ren' ? 0 : id === 'lyra' ? 1 : id === 'kai' ? 3 : 2);      // where each stands: Kai in front
  return t.sort((p, q) => place(p) - place(q));
}
function swapUnits(out, inn, wait, quiet) {
  inn.x = out.x; inn.y = out.y; inn.guard = false; inn.hitT = inn.vanT = -9999; inn.dash = null; inn.next = (active ? active.next : 0) + wait;
  units[units.indexOf(out)] = inn; bench[bench.indexOf(inn)] = out; out.st = {}; out.awake = 0; out.guard = false;
  if (!quiet) { addFx({ type: 'charge', u: inn, color: '#9adfff', t0: now(), dur: 700 }); pop(inn.name.toUpperCase() + ' STEPS IN', inn.x, topY(inn) - 12, '#9adfff', 20); }
}

/* ---------- Book Three: the sixth element, Dawn ---------- */
/* Dawn is the light the five elements make together. Each time a hero uses an element that is not lit yet (an attack
   counts as the hero's own element, a spell as its own), one of the five Dawn lights comes on. With all five lit, any
   hero may use DAWN STRIKE: steady damage that takes no notice of element (it beats nothing and loses to nothing),
   breaks a shell and opens a jar, and is the only thing that hurts a Noon Shade in full. Then the lights go out.
   It opens with the first Sunrise Shard, and each further shard makes the strike stronger. */
const DAWN = { color: '#fff1b8', power: 3.4, step: 0.15 };
const dawnOn = () => dawnShards(BS) > 0 || !!B.dawnOpen;
const dawnFull = () => dawnOn() && B.dawn.length >= 5;
const jarred = el => !!B.jar && B.jar.el === el;                        // the Keeper has locked this element in a jar
function dawnUse(el) {
  if (!ALL.includes(el)) return; B.used[el] = (B.used[el] || 0) + 1;
  if (!dawnOn() || B.dawn.includes(el) || B.dawn.length >= 5) return;
  B.dawn.push(el); if (B.dawn.length === 5) { pop('THE DAWN LIGHT IS FULL', 480, 150, DAWN.color, 24); sound('awaken'); }
}
function doDawn() {
  if (busy || !dawnFull()) return; const a = active, t = target, n = Math.max(1, dawnShards(BS));
  const total = (a.atk + a.mag) / 2 * DAWN.power * (1 + DAWN.step * (n - 1)) * power(a);
  B.dawn = []; start(a.name + ' strikes with DAWN, the light the five make together.', 'DAWN STRIKE', 'DAWN STRIKE on ' + t.name);
  sound('awaken'); darkEnd = now() + 2100; pop('DAWN', 480, 110, DAWN.color, 36); addFx({ type: 'charge', u: a, color: DAWN.color, t0: now(), dur: 800 });
  later(550, () => addFx({ type: 'megabeam', x1: a.x + 40, y1: a.y - A(a).h * 0.6, x2: t.x, y2: t.y - A(t).h * 0.5, w: 30, color: DAWN.color, t0: now(), dur: 1000 }));
  later(950, () => {
    if (B.jar) { B.jar = null; pop('THE JAR OPENS', t.x, topY(t) - 62, DAWN.color, 18); }
    ['shell', 'defUp', 'protect'].forEach(s => { if (t.st && t.st[s]) { delete t.st[s]; pop('GUARD BROKEN', t.x, topY(t) - 44, DAWN.color, 16); } });
    addFx({ type: 'blast', x: t.x, y: t.y, r: 130, color: DAWN.color, t0: now(), dur: 1000 }); flash('#fff', 260); hit(t, total, 'DAWN', DAWN.color, 'dawn');
  });
  later(1300, () => addOd(a, 14)); later(2000, endTurn);
}
/* Wick changes the colour of its glass: one click, once in each of its turns, and the turn is not used up */
function doGlass(el, quiet) {
  const a = active; if (busy || !a || a.id !== 'wick' || a.glassed || !ALL.includes(el)) return;
  a.el = el; BS.glass = el; a.glassed = true; menuState = 'root';
  pop(el.toUpperCase() + ' GLASS', a.x, topY(a) - 12, EL[el], 20); addFx({ type: 'charge', u: a, color: EL[el], t0: now(), dur: 500 });
  if (!quiet) { hint('Wick\'s glass turns the colour of ' + el + '. Its magic is ' + el + ' now. Pick an action.'); render(); }
}

/* ---------- Book Three: the Keeper's last fight, and the rule the player chooses ---------- */
/* The Keeper cannot be beaten by strength alone: its HP never falls below a floor (a third of the whole) until the
   player has given it a better rule. When the floor is reached the fight stops and the Keeper asks three things, one
   after another (NG_RULE in js/b3/land5.js). A right answer cracks its shell and brings the next question. A wrong one
   shows what that choice would do, the Keeper's reply and Wick's hint, and the fight goes on: the question comes again
   after the Keeper's next turn. The third question offers four rules. "Share the light so that it lasts." ends the
   fight: every hero strikes with Dawn together, the shell opens, and nothing is destroyed. */
let ruleSeq = 0, ruleLines = [], ruleAt = 0, ruleThen = null;
let ruleAuto = null;                                                   // for the test tools (local only): (step, question) => which answer AUTO picks (0 is the right one)
let ruleHold = false;                                                  // a trick's question on AUTO BATTLE: the box waits for the child, and is spoken, as with AUTO off
const ruleKeeper = () => foes().find(f => f.tpl.rule);
const ruleFloor = t => Math.floor(t.max * (t.tpl.rule.at - t.tpl.rule.crack * (B.ruleStep || 0)));
function ruleBox(html) { const r = $('rule'); r.innerHTML = html; r.style.display = html ? 'block' : 'none'; }
/* spoken: rule_<step>_0 is the question, _1 to _3 the right answer, then three lines for each wrong answer (tools/export_lines.js); no file name stops the voice */
function ruleVoice(file) { if (typeof voicePlay === 'function') voicePlay(null, 0, auto && !ruleHold ? null : file); }
function rulePage() {
  const l = ruleLines[ruleAt], k = ++ruleSeq;
  ruleBox((l.w ? '<b>' + esc(l.w) + '</b>' : '') + '<p' + (l.w ? '' : ' class="tale"') + '>' + esc(l.t) + '</p><button class="go" onclick="ruleNext()">Go on &#9654;</button>');
  ruleVoice(l.v);
  if (auto && !ruleHold) later(500, () => { if (k === ruleSeq) ruleNext(); });
}
function ruleSay(lines, then) { ruleLines = lines; ruleAt = 0; ruleThen = then; rulePage(); }
function ruleNext() { ruleSeq++; if (++ruleAt < ruleLines.length) return rulePage(); ruleBox(''); ruleVoice(null); const t = ruleThen; ruleThen = null; if (t) t(); }
function ruleAsk() {
  const k = ruleKeeper(), s = NG_RULE.steps[B.ruleStep || 0], seq = ++ruleSeq; busy = true; B.ruleOpen = true; k.charging = 0; $('banner').style.display = 'none';
  const order = s.a.map((x, i) => i).sort(() => Math.random() - 0.5);
  hint(s.rule ? 'Choose a better rule for the Keeper. Click the rule you think is best.' : 'The fight stops. The Keeper asks. Click the answer you think is right.'); render();
  ruleBox('<b>' + (s.rule ? 'The Keeper asks for a better rule' : 'The Keeper asks') + '</b><p>' + esc(s.q) + '</p>' + order.map(n => '<button onclick="rulePick(' + n + ')">' + esc(s.a[n]) + '</button>').join(''));
  ruleVoice('rule_' + (B.ruleStep || 0) + '_0');
  if (auto) later(900, () => { if (seq === ruleSeq) rulePick(TEST_LOCAL && typeof ruleAuto === 'function' ? ruleAuto(B.ruleStep || 0, s) : 0); });
}
function rulePick(n) {
  if (!B.ruleOpen || ended) return; B.ruleOpen = false; ruleSeq++;
  const step = B.ruleStep || 0, p = ngRulePick(step, n), k = ruleKeeper(); sound(p.right ? 'save' : 'click');
  p.lines.forEach((l, i) => { l.v = 'rule_' + step + '_' + ((p.right ? 1 : 4 + 3 * (n - 1)) + i); });
  if (!p.right) return ruleSay(p.lines, () => { B.ruleWait = true; busy = false; hint('The fight goes on. The Keeper will ask again.'); nextTurn(); });
  if (!p.last) return ruleSay(p.lines, () => { B.ruleStep = step + 1; k.hp = Math.min(k.hp, ruleFloor(k)); k.hitT = now(); flash(DAWN.color, 300); pop('THE SHELL CRACKS', k.x, topY(k) - 30, DAWN.color, 22); sound('evolve'); renderStatus(); ruleAsk(); });
  if (BS.flags) BS.flags.ng_rule = true; B.ruleOver = true; B.ruleDue = false;
  ruleSay(p.lines.concat(typeof SCENES !== 'undefined' && SCENES.ng_ruleChosen ? SCENES.ng_ruleChosen.lines.map((l, i) => ({ w: l.w, t: l.t, v: 'ng_ruleChosen_' + i })) : []), typeof gaAllTogether === 'function' ? gaAllTogether : firstLight);   // ALL TOGETHER (js/b3/stories3_chapters.js): every hero's finishing move in turn, ending in First Light
}
/* First Light: every hero strikes once with Dawn, all together. The Keeper's shell opens. */
function firstLight() {
  const k = ruleKeeper(), team = alive(heroes()), M = { x: 455, y: 232 }; busy = true;
  hint('FIRST LIGHT: every hero, in front and in reserve, strikes with Dawn, all together.'); showBanner('The party', 'FIRST LIGHT'); darkEnd = now() + 3300; pop('FIRST LIGHT', 480, 110, DAWN.color, 38); sound('od');
  team.forEach(h => addFx({ type: 'charge', u: h, color: DAWN.color, t0: now(), dur: 800 }));
  later(450, () => team.forEach((h, i) => addFx({ type: 'beam', x1: h.x + 30, y1: h.y - A(h).h * 0.62, x2: M.x, y2: M.y, color: Object.values(EL)[i % 5], t0: now(), dur: 950 })));
  later(1300, () => { addFx({ type: 'megabeam', x1: M.x, y1: M.y, x2: k.x, y2: k.y - A(k).h * 0.5, w: 62, color: DAWN.color, t0: now(), dur: 1750 }); flash('#fff', 220); });
  later(1950, () => { flash('#fff', 400); addFx({ type: 'blast', x: k.x, y: k.y, r: 170, color: DAWN.color, t0: now(), dur: 1300 }); k.hp = 0; k.hitT = now(); k.charging = 0; pop('THE SHELL OPENS', k.x, topY(k) - 30, DAWN.color, 24); renderStatus(); });
  later(3400, () => finishBattle('win'));
}
/* the Keeper, part 2: the shade of one of the five lords rises from its jar and strikes one hero */
function lordStrike(e, list, say) {
  const L = e.tpl.lords.list, s = L[(B.lordN || 0) % L.length], h = tauntTarget(list) || pickOne(list), m = mult(s.el, defEl(h)); B.lordN = (B.lordN || 0) + 1;
  say(s.name, s.name.toUpperCase() + ' strikes ' + h.name); hint('The ' + s.name + ' rises from its jar and strikes ' + h.name + ' with ' + s.el + '.'); darkEnd = now() + 1300;
  addFx({ type: 'storm', x: h.x, color: s.color, t0: now(), dur: 1100 });
  later(550, () => { addFx({ type: 'strike', x: h.x, y: h.y, color: s.color, big: true, el: s.el, t0: now(), dur: 700 }); hit(h, s.power * rnd(0.9, 1.1) * m, h.guard ? 'GUARD' : tagOf(m), s.color, 'magic'); gainKi(h); });
  later(1400, endTurn);
}
/* a fallen hero is replaced by the first reserve hero still standing */
function callReserve(quiet) {
  heroes().filter(h => h.hp <= 0).forEach(h => { const r = bench.find(b => b.hp > 0); if (r) swapUnits(h, r, quiet ? 100 / r.spd * rnd(0.9, 1.1) : 50 / r.spd, quiet); });
}
/* changing places is free: the hero who comes in acts straight away */
function doSwap(id) {
  const r = bench.find(b => b.id === id), a = active; if (busy || ended || !r || r.hp <= 0 || !a || !a.hero) return;
  swapUnits(a, r, 0); active = r; menuState = 'root'; sound('guard');
  hint(a.name + ' steps back. ' + r.name + ' steps in and acts now.'); render();
}

/* ---------- start and finish ---------- */
function startBattle(cfg) {
  B = cfg; BS = cfg.state; battleSnap = JSON.stringify(BS); battleTok++;
  Object.assign(B, { dawn: [], used: {}, jar: null, ruleStep: 0, ruleDue: false, ruleWait: false, ruleOpen: false, ruleOver: false, lordN: 0, spareUsed: false, summoned: false, result: null }); ruleSeq++; ruleBox(''); ruleHold = false;
  const ids = teamOf(BS), ps = ids.map(id => BS.party.find(m => m.id === id)), hs = HERO_SLOTS[ps.length];
  const mk = (m, x, y) => {
    const st = statsFor(BS, m), d = HEROES[m.id];
    return { id: m.id, name: d.name, hero: true, el: m.id === 'wick' ? glassOf(BS) : d.el, lvl: m.lvl, ref: m, hp: Math.max(0, Math.min(m.hp, st.hp)), max: st.hp,
      mp: Math.min(m.mp, st.mp), maxmp: st.mp, atk: st.atk, mag: st.mag, spd: st.spd, armour: st.guard, rune: (BS.gear && BS.gear[m.id] || {}).r, ki: 1, od: m.od || 0, awake: 0, guard: false, x, y };
  };
  units = ps.map((m, i) => mk(m, hs[i][0], hs[i][1]));
  bench = BS.party.filter(m => !ids.includes(m.id) && !stOut(BS, m.id) && !heroAway(BS, m.id)).map(m => mk(m, 0, 0));       // the reserve: heroes waiting off the field
  const fs = FOE_SLOTS[cfg.foes.length], count = {}, seen = {};
  cfg.foes.forEach(t => { count[t] = (count[t] || 0) + 1; });
  cfg.foes.forEach((tid, i) => {
    const e = ENEMIES[tid]; seen[tid] = (seen[tid] || 0) + 1;
    units.push({ id: tid + '#' + i, tid, name: e.name + (count[tid] > 1 ? ' ' + 'ABC'[seen[tid] - 1] : ''), el: e.el === 'random' ? pickOne(ALL) : e.el,
      hp: e.hp, max: e.hp, atk: e.atk, spd: e.spd, armoured: !!e.armoured, flying: !!e.flying, tpl: e, charging: 0, turns: 0, phase: 1, x: fs[i][0], y: fs[i][1] });
  });
  if (cfg.ally) units.push(stAllyUnit(cfg.ally));                      // the companion of a hero's own story
  units.concat(bench).forEach(u => { u.next = 100 / u.spd * rnd(0.9, 1.1); u.hitT = -9999; u.vanT = -9999; u.dash = null; u.st = {}; });
  active = null; callReserve(true);
  target = foes()[0]; ended = false; busy = false; fx = []; pops = []; novaActive = false; chosen = '';
  shakeEnd = darkEnd = flashEnd = 0;
  pic(BACKGROUNDS[cfg.bg]);
  $('over').style.display = 'none'; $('chartBox').style.display = 'none';
  $('run').style.display = cfg.canRun ? '' : 'none';
  setMode('battle'); music(true);
  nextTurn();
}
function nextTurn() {
  if (!ended && !alive(foes()).length) return finishBattle('win');   // the last monster fell to a hit that landed late (a slow machine): the fight is won
  if (B.ruleDue && !B.ruleWait && !B.ruleOver && !ended && ruleKeeper()) return ruleAsk();   // the Keeper stops the fight and asks
  active = order(1)[0]; menuState = 'root'; chosen = ''; $('banner').style.display = 'none';
  if (target.hp <= 0) target = alive(foes())[0] || target;
  if (statusTurn(active)) return;                                    // poison and regen act; a sleeper misses the turn
  if (active.ally) { busy = true; hint(active.name + ' strikes!'); later(450, active.act || dragonAct); render(); return; }   // the summoned dragon, or a companion with a turn of its own
  if (active.hero) {
    active.guard = false; busy = false; active.glassed = false;
    if (foes().some(f => f.tpl.finalBlow && f.hp === 1)) gainKi(active);
    if (auto) later(450, autoAct);
    hint(active.name + '\'s turn. Click a command. Click an enemy to change target.');
  } else { busy = true; hint(active.name + ' moves!'); later(700, enemyAct); }
  render();
}
function endTurn(w) {
  if (active.awake > 0) active.awake--;
  tickStatuses(active);
  if (B.ruleWait && !active.hero && !active.ally) B.ruleWait = false;   // the Keeper has had its turn: it asks again
  active.next += 100 / speed(active) * (typeof w === 'number' ? w : 1);
  if (!alive(foes()).length) return finishBattle('win');
  callReserve();
  if (!alive(heroes()).length) return finishBattle('lose');
  nextTurn();
}
function restoreSnapshot() { const o = JSON.parse(battleSnap); Object.keys(BS).forEach(k => delete BS[k]); Object.assign(BS, o); }
function keepHeroState() { heroes().concat(bench).forEach(u => { u.ref.hp = Math.max(0, Math.round(u.hp)); u.ref.mp = Math.round(u.mp); u.ref.od = Math.round(u.od); }); }
function grantXp(state, xp) {
  const ups = [];
  state.party.forEach(m => {
    if (stNoXp(state, m.id)) return;                                   // in a hero's own story only that hero gains XP
    m.xp += xp;
    while (m.lvl < MAX_LEVEL && m.xp >= xpNeed(m.lvl)) {
      m.xp -= xpNeed(m.lvl);
      const before = statsFor(state, m); m.lvl++;
      const st = statsFor(state, m);
      if (m.hp > 0) m.hp += st.hp - before.hp; m.mp += st.mp - before.mp;
      ups.push(HEROES[m.id].name + ' reached level ' + m.lvl + (TIERS.some(t => t.lvl === m.lvl && t.lvl > 1) ? ' and learned stronger magic' : ''));
    }
  });
  return ups;
}
function finishBattle(result) {
  ended = true; busy = true; $('banner').style.display = 'none'; render();
  const o = $('over'); let h;
  if (result === 'win') {
    keepHeroState(); if (BS.dragon && BS.dragon.stage === 0 && !B.noReward) BS.dragon.wins++;
    const xp = B.noReward ? 0 : foes().reduce((n, f) => n + f.tpl.xp, 0), gil = B.noReward ? 0 : foes().reduce((n, f) => n + f.tpl.gil, 0);
    BS.gil = (BS.gil || 0) + gil;
    const found = {};
    if (!B.noReward && BS.mats) foes().forEach(f => { const d = f.tpl.drop; if (d && Math.random() < d[1]) found[d[0]] = (found[d[0]] || 0) + d[2]; });
    Object.keys(found).forEach(k => { BS.mats[k] = Math.min(99, (BS.mats[k] || 0) + found[k]); });
    const loot = Object.keys(found).map(k => MATS[k] + ' x' + found[k]).join(', ');
    const ups = grantXp(BS, xp);
    sound('victory'); hint('Victory!');
    h = '<b>VICTORY!</b>' + (B.noReward ? '' : '<div class="small">+' + xp + ' XP &nbsp; +' + gil + ' Sol</div>') + (loot ? '<div class="small weak">Found: ' + loot + '</div>' : '') +
      ups.map(u => '<div class="small gold">' + esc(u) + '</div>').join('') + '<button onclick="leaveBattle(\'win\')">Continue</button>';
    B.result = { xp, gil, ups, found };
  } else if (result === 'run') {
    keepHeroState(); hint('The party got away.');
    h = '<b>Got away</b><div class="small">No reward.</div><button onclick="leaveBattle(\'run\')">Continue</button>';
  } else {
    sound('defeat'); hint('The party fell.');
    if (B.fall) { keepHeroState(); h = '<b>DEFEAT</b><div class="small">' + B.fall() + '</div><button onclick="leaveBattle(\'lose\')">Continue</button>'; }
    else { restoreSnapshot(); h = '<b>DEFEAT</b><div class="small">This was a practice fight, so nothing is lost.</div><button onclick="startBattle(B)">Try again</button><button onclick="leaveBattle(\'lose\')">Leave</button>'; }
  }
  o.innerHTML = h; o.style.display = 'block';
}
function leaveBattle(result) {
  battleTok++; music(false); $('over').style.display = 'none';
  const b = B, fn = result === 'win' ? b.onWin : result === 'run' ? (b.onRun || b.onLose) : b.onLose;
  if (fn) fn(b.result || {});
}
function doRun() { if (busy || ended || !B.canRun) return; finishBattle('run'); }

/* ---------- damage ---------- */
function hit(t, amount, tag, color, kind) {
  amount *= dmgMod(active, t, kind);
  if (t.st && t.st.sleep && amount > 0) { delete t.st.sleep; pop('WOKE UP', t.x, topY(t) - 34, '#bcd0ff', 16); }
  if (t.hero) amount *= t.armour * (t.guard ? 0.5 : 1);
  if (!t.hero && t.tpl.dawnOnly && kind !== 'dawn') amount *= t.tpl.dawnOnly;      // a Noon Shade: only Dawn hurts it in full
  amount = Math.round(amount);
  if (!t.hero && t.tpl.rule && !B.ruleOver && t.hp - amount <= ruleFloor(t)) {       // the Keeper: strength alone cannot finish it
    amount = Math.max(0, t.hp - ruleFloor(t));
    if (!B.ruleDue) { B.ruleDue = true; pop('IT WILL NOT FALL TO STRENGTH', t.x, topY(t) - 46, DAWN.color, 18); }
  }
  if (!t.hero && t.tpl.finalBlow && !novaActive && t.hp - amount <= 0) {
    amount = t.hp - 1;
    if (t.hp > 1) { pop('IT WILL NOT FALL!', t.x, topY(t) - 46, '#fff', 18); hint('Only the SUPER KILL, all five elements at once, can finish the Eclipse Lord.'); }
  }
  t.hp = Math.max(0, t.hp - amount); t.hitT = now(); shakeEnd = now() + 160;
  if (t.hero) addOd(t, amount / (t.max / 110));
  pop('-' + amount, t.x + rnd(-45, 45), topY(t) + rnd(0, 50), color || '#fff', 26);
  if (tag) pop(tag, t.x, topY(t) - 22, tag === 'WEAK!' ? '#7dff9a' : tag === 'DAWN' ? DAWN.color : '#ff9a8a', 20);
  if (t.hp <= 0) { pop(!t.hero && t.tpl.mend ? 'IT STOPS' : 'K.O.', t.x, t.y - 70, '#ffd24a', 20); t.charging = 0; }
  const p2 = !t.hero && t.tpl.phase2;
  if (p2 && t.phase === 1 && t.hp > 0 && t.hp / t.max <= p2.at) {
    t.phase = 2; if (p2.el) t.el = p2.el; if (p2.atk) t.atk *= p2.atk; if (p2.spd) t.spd *= p2.spd;
    pop(p2.pop || 'IT GROWS STRONGER!', t.x, topY(t) - 60, p2.flash || '#ff8a5a', 20); flash(p2.flash || '#ff5a3a', 400); sound('awaken'); hint(p2.msg);
  }
  const p3 = !t.hero && t.tpl.phase3;                                 // a Shadow Lord may change once more near the end
  if (p3 && t.phase === 2 && t.hp > 0 && t.hp / t.max <= p3.at) {
    t.phase = 3; if (p3.el) t.el = p3.el; if (p3.atk) t.atk *= p3.atk; if (p3.spd) t.spd *= p3.spd;
    pop('IT CHANGES AGAIN!', t.x, topY(t) - 60, '#ff8a5a', 20); flash(p3.el ? EL[p3.el] : '#ff5a3a', 400); sound('awaken'); hint(p3.msg);
  }
  renderStatus();
}
function start(msg, cmd, label) { busy = true; chosen = cmd || ''; hint(msg); showBanner(active.name, label || msg); render(); }

/* ---------- hero commands ---------- */
function doAttack() {
  if (busy) return; const a = active, t = target, [pm, ptag] = phys(a, t), twice = hasSt(a, 'twice') ? 2 : 1, total = a.atk * 1.3 * power(a) * pm * twice, n = a.id === 'kai' ? 5 : 3;
  if (twice > 1) { delete a.st.twice; pop('CHECKED TWICE: DOUBLE HIT', a.x, topY(a) - 12, '#9adfff', 18); }
  dawnUse(a.el);
  start(a.name + ' attacks ' + t.name + '.', 'ATTACK', 'RUSH ATTACK on ' + t.name);
  a.dash = { t0: now(), dur: 1500, tx: t.x - 150 };
  if (t.tpl.vanish && Math.random() < t.tpl.vanish) {
    later(320, () => { t.vanT = now(); pop('VANISH!', t.x, topY(t) - 10, '#d6b0ff', 22); });
    later(1650, endTurn); return;
  }
  for (let i = 0; i < n; i++) later(300 + i * 170, () => {
    const last = i === n - 1;
    addFx({ type: 'cut', x: t.x, y: t.y - A(t).h * 0.5, ang: [-0.9, 0.7, -0.25, 1.25, -1.57][i], big: last, t0: now(), dur: 300 });
    hit(t, total * (last ? 0.4 : 0.6 / (n - 1)), last ? ptag : '', '', 'phys'); if (last) { flash('#fff', 150); runeHit(a, t); }
  });
  later(1300, () => { gainKi(a); addOd(a, 14); }); later(1650, endTurn);
}
function doMagic(el) {
  const a = active, tier = spellTier(a.lvl), cost = TIERS[tier].mp;
  if (busy || a.mp < cost || hasSt(a, 'silence') || jarred(el)) return;
  dawnUse(el);
  const t = target, m = mult(el, t.el), total = TIERS[tier].pow * (a.mag / 100) * power(a) * m * evoSpell(BS, a, el), col = EL[el], name = SPELLS[el][tier], n = 4 + tier;
  a.mp -= cost; start(a.name + ' casts ' + name + ' (' + el + ').', 'MAGIC', 'MAGIC: ' + name.toUpperCase() + ' (' + el + ')');
  darkEnd = now() + 1900 + n * 230; addFx({ type: 'charge', u: a, color: col, t0: now(), dur: 900 });
  later(450, () => addFx({ type: 'storm', x: t.x, color: col, t0: now(), dur: 1000 + n * 230 }));
  for (let i = 0; i < n; i++) later(900 + i * 230, () => {
    const last = i === n - 1;
    addFx({ type: 'strike', x: t.x + (last ? 0 : rnd(-50, 50)), y: t.y + (last ? 0 : rnd(-10, 10)), color: col, big: last || tier === 2, el: last ? el : '', t0: now(), dur: last ? 700 : 430 });
    hit(t, total * (last ? 0.4 : 0.6 / (n - 1)), last ? tagOf(m) : '', col, 'magic'); flash(last ? '#fff' : col, last ? 220 : 80);
  });
  later(1100 + n * 230, () => addOd(a, 14)); later(1400 + n * 230, endTurn);
}
function doKiBlast() {
  if (busy || active.ki < 1) return; const a = active, t = target, total = a.atk * 2.1 * power(a); dawnUse(a.el);
  a.ki--; start(a.name + ' fires a SPIRIT BURST volley at ' + t.name + '.', 'SPIRIT BURST', 'SPIRIT BURST volley');
  addFx({ type: 'charge', u: a, color: '#ffe14a', t0: now(), dur: 450 });
  for (let i = 0; i < 6; i++) later(380 + i * 110, () => {
    addFx({ type: 'kiball', x1: a.x + 40, y1: a.y - A(a).h * 0.6, x2: t.x + rnd(-30, 30), y2: t.y - A(t).h * 0.5 + rnd(-30, 30), color: '#ffe14a', t0: now(), dur: 240 });
    later(240, () => { hit(t, total / 6, '', '#ffe14a'); addFx({ type: 'blast', x: t.x + rnd(-30, 30), y: t.y - A(t).h * 0.4, r: 36, color: '#ffe14a', t0: now(), dur: 300 }); });
  });
  later(1400, () => addOd(a, 10)); later(1600, () => endTurn(0.75));
}
function doGuard() {
  if (busy) return; const a = active; a.guard = true; gainKi(a); addOd(a, 18);
  start(a.name + ' guards and powers up: half damage until the next turn, +1 KI.', 'GUARD', 'GUARD and power up');
  addFx({ type: 'charge', u: a, color: '#ffe14a', t0: now(), dur: 800 }); pop('GUARD', a.x, topY(a) - 10, '#ffe14a', 22); sound('guard');
  later(850, () => endTurn(0.6));
}
/* the one place a fallen hero is brought back in battle, whatever did it */
function reviveUnit(t, share) { t.hp = Math.max(1, Math.round(t.max * share)); t.guard = false; t.next = active.next + 100 / t.spd; }
const raiseCost = a => Math.round(a.maxmp * RAISE.cost);
function itemTarget(key) {
  const it = ITEMS[key], up = alive(heroes());
  if (it.tent) return null;
  if (it.cure) return up.filter(h => it.cure.some(s => hasSt(h, s))).sort((p, q) => badSt(q).length - badSt(p).length)[0] || (it.jar && B.jar ? up[0] : undefined);
  if (it.revive) return heroes().find(h => h.hp <= 0);
  if (it.ki) return up.filter(h => h.ki < 3).sort((p, q) => p.ki - q.ki)[0];
  if (it.all) return up.some(h => h.hp < h.max) ? up[0] : null;
  if (it.full) return up.filter(h => h.hp < h.max || h.mp < h.maxmp).sort((p, q) => (p.hp / p.max + p.mp / p.maxmp) - (q.hp / q.max + q.mp / q.maxmp))[0];
  if (it.mp) return up.filter(h => h.mp < h.maxmp).sort((p, q) => p.mp / p.maxmp - q.mp / q.maxmp)[0];
  return up.filter(h => h.hp < h.max).sort((p, q) => p.hp / p.max - q.hp / q.max)[0];
}
function useItem(key) {
  const it = ITEMS[key], t = itemTarget(key);
  if (busy || !(BS.items[key] > 0) || !t) return;
  const a = active, who = it.all ? 'the party' : t.name, col = it.mp || it.ki ? '#8fd0ff' : '#7dff9a'; BS.items[key]--;
  const glow = u => addFx({ type: 'charge', u, color: it.ki ? '#ffe14a' : it.mp ? '#4aa8ff' : '#7dff9a', t0: now(), dur: 800 });
  if (it.cure) { it.cure.forEach(s => { delete t.st[s]; }); pop('CURED', t.x, topY(t) + 10, col, 24); glow(t); if (it.jar && B.jar) { B.jar = null; pop('THE JAR OPENS', 480, 150, DAWN.color, 20); } }
  else if (it.revive) { reviveUnit(t, it.revive); pop('REVIVED', t.x, topY(t) + 10, col, 26); glow(t); }
  else if (it.ki) { t.ki = 3; pop('KI FULL', t.x, topY(t) + 10, '#ffe14a', 26); glow(t); }
  else if (it.all) alive(heroes()).forEach(h => { h.hp = Math.min(h.max, h.hp + it.hp); pop('+' + it.hp, h.x, topY(h) + 10, col, 24); glow(h); });
  else if (it.full) { t.hp = t.max; t.mp = t.maxmp; pop('FULLY RESTORED', t.x, topY(t) + 10, col, 22); glow(t); }
  else if (it.mp) { t.mp = Math.min(t.maxmp, t.mp + it.mp); pop('+' + it.mp + ' MP', t.x, topY(t) + 10, col, 26); glow(t); }
  else { t.hp = Math.min(t.max, t.hp + it.hp); pop('+' + it.hp, t.x, topY(t) + 10, col, 26); glow(t); }
  start(a.name + ' uses ' + it.name + ' on ' + who + '.', 'ITEM', 'ITEM: ' + it.name + ' on ' + who); sound('heal'); renderStatus();
  later(850, () => endTurn(0.6));
}
function doCure() {
  const a = active; if (busy || a.mp < 12 || !HEROES[a.id].cure) return;
  const t = alive(heroes()).sort((p, q) => p.hp / p.max - q.hp / q.max)[0], amount = Math.round(a.mag * 2);
  a.mp -= 12; t.hp = Math.min(t.max, t.hp + amount); start(a.name + ' casts Cure on ' + t.name + '.', 'MAGIC', 'MAGIC: CURE on ' + t.name); sound('heal');
  addFx({ type: 'charge', u: t, color: '#7dff9a', t0: now(), dur: 800 }); pop('+' + amount, t.x, topY(t) + 10, '#7dff9a', 26); renderStatus();
  later(900, endTurn);
}
const canRaise = a => !!HEROES[a.id].raise && a.lvl >= HEROES[a.id].raise;
function doRaise() {
  const a = active, t = heroes().find(h => h.hp <= 0); if (busy || !canRaise(a) || a.mp < raiseCost(a) || !t) return;
  a.mp -= raiseCost(a); reviveUnit(t, RAISE.hp);
  start(a.name + ' casts Rekindle on ' + t.name + '.', 'MAGIC', 'MAGIC: REKINDLE on ' + t.name); sound('heal');
  addFx({ type: 'charge', u: t, color: '#ffe14a', t0: now(), dur: 900 }); pop('REVIVED', t.x, topY(t) + 10, '#ffe14a', 26); renderStatus();
  later(1000, endTurn);
}
function doOverdrive() {
  if (busy || active.od < 100) return; const a = active, t = target, name = evoOdName(BS, a.id); a.od = 0;
  start('FINISHER: ' + a.name + ' unleashes ' + name + '!', 'FINISHER', 'FINISHER: ' + name.toUpperCase()); sound('od'); darkEnd = now() + 2400; pop(name.toUpperCase(), 480, 110, '#ffe14a', 34);
  addFx({ type: 'charge', u: a, color: '#ffe14a', t0: now(), dur: 600 });
  const evoMs = evoOverdrive(a, t); if (evoMs) { later(evoMs > 1 ? evoMs : 2500, endTurn); return; }   // the finishing move of an evolved hero (the hero stories): it says how long it takes
  if (a.id === 'kai') {
    const total = a.atk * 7.5 * power(a); a.dash = { t0: now() + 400, dur: 1900, tx: t.x - 150 };
    for (let i = 0; i < 9; i++) later(700 + i * 140, () => {
      const last = i === 8;
      addFx({ type: 'cut', x: t.x + rnd(-20, 20), y: t.y - A(t).h * 0.5 + rnd(-25, 25), ang: rnd(-1.6, 1.6), big: last || i % 3 === 2, t0: now(), dur: 300 });
      hit(t, total * (last ? 0.28 : 0.09), ''); if (last) { flash('#fff', 260); addFx({ type: 'blast', x: t.x, y: t.y, r: 120, color: '#58c8ff', t0: now(), dur: 900 }); }
    });
  } else if (a.id === 'lyra') {
    alive(foes()).forEach(f => {
      const m = mult('Fire', f.el), total = a.mag * 2.6 * power(a) * m; addFx({ type: 'storm', x: f.x, color: '#ff5a3a', t0: now() + 300, dur: 1900 });
      for (let i = 0; i < 5; i++) later(700 + i * 220, () => {
        const last = i === 4;
        addFx({ type: 'strike', x: f.x + rnd(-50, 50), y: f.y + rnd(-8, 8), color: '#ff5a3a', big: last, t0: now(), dur: last ? 700 : 430 });
        hit(f, total * (last ? 0.4 : 0.15), last ? tagOf(m) : '', '#ff8a5a'); flash(last ? '#fff' : '#ff5a3a', last ? 220 : 70);
      });
    });
  } else {
    const total = (HEROES[a.id].glass ? a.mag * 1.3 : a.atk) * 6.5 * power(a); a.dash = { t0: now() + 400, dur: 1700, tx: t.x - 140 };   // Wick's Lantern Burst is a flash of magic
    later(1000, () => {
      addFx({ type: 'strike', x: t.x, y: t.y, color: '#ffd24a', big: true, t0: now(), dur: 700 }); addFx({ type: 'blast', x: t.x, y: t.y, r: 140, color: '#ffd24a', t0: now(), dur: 1000 });
      flash('#fff', 300); hit(t, total, 'PIERCE', '#ffd24a'); t.next += 100 / speed(t) * 0.6; pop('TURN DELAYED', t.x, topY(t) - 44, '#bfe9ff', 16);
    });
  }
  later(2500, endTurn);
}
const canAwaken = () => active.id === 'kai' && BS.form >= 3 && active.ki >= 2 && active.awake === 0;
function doAwaken() {
  if (busy || !canAwaken()) return; const k = active; k.ki -= 2; k.awake = 3; flash('#ffe14a', 450);
  pop('AWAKEN!', k.x, topY(k) - 20, '#ffe14a', 26); showBanner('Kai', 'AWAKEN: golden aura, speed x2, damage x1.6'); sound('awaken');
  hint('Kai awakens: speed x2 and damage x1.6 for 3 turns. Now pick an action.'); render();
}
const chainTeam = () => alive(heroes()).filter(h => h.ki >= 2);
const canNova = () => BS.form === 4 && alive(heroes()).length >= 2 && alive(heroes()).every(h => h.ki === 3);
const heroColor = h => (h.id === 'kai' ? '#3aa0ff' : h.id === 'lyra' ? '#ff5a3a' : '#ffd24a');
function doChain() {
  const team = chainTeam(); if (busy || team.length < 2) return;
  const kai = team.find(h => h.id === 'kai'), big = team.length === 3, solar = big && kai && kai.awake > 0;
  const dmg = teamPower(team) * (solar ? 3.4 : big ? 2.4 : 1.9), name = solar ? 'SUN FLASH' : big ? 'ECLIPSE FLARE' : 'TWIN FLARE';
  const col = solar ? '#ffd24a' : '#58c8ff', M = { x: 455, y: 232 };
  team.forEach(h => { h.ki -= 2; }); start('CHAIN: ' + team.map(h => h.name).join(' + ') + ' fire ' + name + '!', 'CHAIN', 'CHAIN BEAM: ' + name + ' (' + team.length + ' heroes)');
  darkEnd = now() + 3300; team.forEach(h => addFx({ type: 'charge', u: h, color: heroColor(h), t0: now(), dur: 800 }));
  later(450, () => team.forEach(h => addFx({ type: 'beam', x1: h.x + 30, y1: h.y - A(h).h * 0.62, x2: M.x, y2: M.y, color: heroColor(h), t0: now(), dur: 950 })));
  later(1300, () => { addFx({ type: 'megabeam', x1: M.x, y1: M.y, x2: 1010, y2: M.y + 45, w: big ? 62 : 44, color: col, t0: now(), dur: 1750 }); pop(name, 480, 110, '#fff', 34); flash('#fff', 220); });
  later(1600, () => alive(foes()).forEach(f => addFx({ type: 'blast', x: f.x, y: f.y, r: big ? 135 : 105, color: col, t0: now(), dur: 1300 })));
  later(1950, () => { flash('#fff', 300); alive(foes()).forEach(f => hit(f, dmg * rnd(0.95, 1.05), '')); });
  later(3350, endTurn);
}
function doNova() {
  if (busy || !canNova()) return; const team = alive(heroes()), dmg = teamPower(team) * 5;
  team.forEach(h => { h.ki = 0; }); start('SUPER KILL: Five-Element Nova!', 'SUPER KILL', 'SUPER KILL: FIVE-ELEMENT NOVA');
  darkEnd = now() + 3600; team.forEach(h => addFx({ type: 'charge', u: h, color: '#fff', t0: now(), dur: 1700 }));
  addFx({ type: 'sphere', t0: now(), dur: 2300 });
  later(900, () => pop('FIVE-ELEMENT NOVA', 480, 105, '#fff', 36));
  Object.values(EL).forEach((c, i) => later(1900 + i * 110, () => {
    alive(foes()).forEach(f => { if (i === 0) addFx({ type: 'storm', x: f.x, color: '#fff', t0: now(), dur: 1500 }); addFx({ type: 'strike', x: f.x + rnd(-40, 40), y: f.y + rnd(-8, 8), color: c, big: i === 4, t0: now(), dur: 520 }); });
    flash(c, 90);
  }));
  later(2200, () => {
    addFx({ type: 'nova', t0: now(), dur: 1500 }); flash('#fff', 450); novaActive = true;
    alive(foes()).forEach(f => { addFx({ type: 'blast', x: f.x, y: f.y, r: 170, color: '#fff', t0: now(), dur: 1300 }); hit(f, dmg * rnd(0.97, 1.03), 'WEAK!'); });
    novaActive = false;
  });
  later(3700, endTurn);
}

/* ---------- fiend behaviour ---------- */
function enemyAct() {
  if (ended) return; const e = active, t = e.tpl; let list = alive(heroes()); e.turns++; enemyBuff(e);
  if (typeof tkTurn === 'function' && tkTurn(e)) return;               // a trick (js/b3/tricks.js): the monster uses this turn to ask a question in the middle of the fight
  const say = (cmd, label) => { chosen = cmd; showBanner(e.name, label); renderMenu(); };
  /* Book Three. The Keeper, part 1: it locks the element the heroes have used most in a jar, so that magic of it cannot be cast. */
  if (B.jar && --B.jar.left <= 0) { B.jar = null; pop('THE JAR OPENS', e.x, topY(e) - 62, DAWN.color, 16); }
  if (t.jars && e.phase === 1 && e.turns % t.jars.every === 0 && !B.jar && !B.ruleDue) {
    const el = ALL.slice().sort((p, q) => (B.used[q] || 0) - (B.used[p] || 0))[0]; B.jar = { el, left: t.jars.turns + 1 }; B.used = {};
    pop(el.toUpperCase() + ' LIGHT LOCKED IN A JAR', 480, 150, EL[el], 20); sound('guard');
  }
  /* the Starless Whale swallows the three in front for a while: those in reserve must fight */
  if (t.swallow && e.turns % t.swallow.every === 0 && bench.some(b => b.hp > 0)) {
    heroes().filter(h => h.hp > 0).forEach(h => { const r = bench.find(b => b.hp > 0 && !b.justOut); if (r) { swapUnits(h, r, 60 / r.spd, true); h.justOut = true; } });
    bench.forEach(b => { b.justOut = false; }); list = alive(heroes()); pop('SWALLOWED! THE RESERVE STEPS IN', 480, 150, '#9a9aff', 20); sound('storm'); renderStatus();
  }
  if (t.lords && e.phase === 2 && e.turns % t.lords.every === 0 && e.charging === 0 && list.length) return lordStrike(e, list, say);
  if (t.shift && e.turns % t.shift === 0) {
    e.el = pickOne(ALL.filter(x => x !== e.el)); pop('ELEMENT SHIFT: ' + e.el.toUpperCase(), e.x, topY(e) - 50, EL[e.el], 20); sound('evolve'); flash(EL[e.el], 250);
  }
  if (e.charging > 0) {
    e.charging--;
    if (e.charging === 0) return fireSpecial(e, list, say);
    hint(e.name + ' is still gathering power for ' + t.special.name + '. GUARD now!'); say('CHARGING', 'still CHARGING ' + t.special.name);
    addFx({ type: 'charge', u: e, color: t.special.color, t0: now(), dur: 1000 }); later(1100, () => endTurn(0.7)); return;
  }
  if (t.special && !B.ruleDue && Math.random() < t.special.chance) {
    e.charging = t.special.turns || 1;
    hint(e.name + ' is charging ' + t.special.name + '! GUARD on your next turns to halve it.' + (t.special.struggle ? ' Save KI to push it back.' : ''));
    say('CHARGING', 'CHARGING ' + t.special.name);
    addFx({ type: 'charge', u: e, color: t.special.color, t0: now(), dur: 1000 }); pop('CHARGING!', e.x, topY(e) - 40, t.special.color, 22); later(1100, () => endTurn(0.7)); return;
  }
  const h = tauntTarget(list) || pickOne(list), m = evoWeak(BS, h, mult(e.el, defEl(h))), total = e.atk * rnd(0.85, 1.15) * m;
  e.dash = { t0: now(), dur: 1100, tx: h.x + 150 }; say('ATTACK on ' + h.name, 'ATTACK on ' + h.name); hint(e.name + ' attacks ' + h.name + '.');
  if (h.id === 'kai' && h.awake > 0 && Math.random() < 0.4) { later(280, () => { h.vanT = now(); pop('VANISH!', h.x, topY(h) - 10, '#ffe14a', 22); }); later(1250, endTurn); return; }
  [0, 1, 2].forEach(i => later(280 + i * 150, () => {
    addFx({ type: 'cut', x: h.x, y: h.y - A(h).h * 0.5, ang: -0.9 + i * 0.25, big: false, red: true, t0: now(), dur: 280 });
    hit(h, total / 3, i === 2 ? (h.guard ? 'GUARD' : tagOf(m)) : '', '#ff8a7a', 'phys');
  }));
  later(800, () => { gainKi(h); enemyInflict(e, h); }); later(1250, endTurn);
}
function fireSpecial(e, list, say) {
  const sp = e.tpl.special, sx = e.x - A(e).h * 0.35, sy = e.y - A(e).h * 0.6, ki = list.reduce((n, h) => n + h.ki, 0);
  darkEnd = now() + 2600; pop(sp.name.toUpperCase(), 480, 110, sp.color, 32);
  if (sp.struggle && ki >= 3) {
    const win = ki >= 5, M = { x: 455, y: 232 };
    hint(win ? 'LIGHT CLASH! The party has more KI and pushes the beam back!' : 'LIGHT CLASH! The party pushes back, but ' + e.name + ' has the edge.');
    say(sp.name, sp.name.toUpperCase() + ': LIGHT CLASH');
    list.forEach(h => { addFx({ type: 'beam', x1: h.x + 30, y1: h.y - A(h).h * 0.62, x2: M.x, y2: M.y, color: heroColor(h), t0: now(), dur: 700 }); });
    later(500, () => addFx({ type: 'clash', x1: M.x, y1: M.y, x2: sx, y2: sy, colA: '#58c8ff', colB: sp.color, to: win ? 0.97 : 0.12, t0: now(), dur: 2300 }));
    later(2500, () => {
      flash('#fff', 350);
      if (win) { addFx({ type: 'blast', x: e.x, y: e.y, r: 150, color: '#58c8ff', t0: now(), dur: 1100 }); hit(e, teamPower(list) * 3, 'PUSHED BACK!', '#bfe9ff'); }
      else list.forEach(h => { const m = evoWeak(BS, h, mult(e.el, defEl(h))); addFx({ type: 'blast', x: h.x, y: h.y, r: 70, color: sp.color, t0: now(), dur: 800 }); hit(h, sp.power * (1 - ki * 0.14) * m, tagOf(m), '#ff8a7a', 'magic'); });
      list.forEach(h => { h.ki = 0; }); renderStatus();
    });
    later(3900, endTurn); return;
  }
  hint(e.name + ' unleashes ' + sp.name + ' on the whole party!'); say(sp.name, sp.name.toUpperCase() + ' (hits everyone)');
  addFx({ type: 'megabeam', x1: sx, y1: sy, x2: -60, y2: e.y - 70, w: 46, color: sp.color, t0: now(), dur: 1400 });
  later(500, () => list.forEach(h => {
    const m = evoWeak(BS, h, mult(e.el, defEl(h))); addFx({ type: 'blast', x: h.x, y: h.y, r: 70, color: sp.color, t0: now(), dur: 800 });
    hit(h, sp.power * rnd(0.9, 1.1) * m, h.guard ? 'GUARD' : tagOf(m), '#ff8a7a', 'magic'); gainKi(h);
  }));
  later(1700, endTurn);
}

/* ---------- auto battle ---------- */
function toggleAuto() {
  auto = !auto; const b = $('auto'); b.textContent = 'AUTO BATTLE: ' + (auto ? 'ON' : 'OFF'); b.classList.toggle('on', auto);
  if (auto && mode === 'battle' && !busy && active && active.hero) autoAct();
}
function autoAct() {
  if (!auto || busy || ended || !active.hero) return;
  const a = active, fl = alive(foes()), hs = alive(heroes()), it = BS.items, frac = h => h.hp / h.max;
  if (!fl.length) return finishBattle('win');                         // nothing left to fight (see nextTurn)
  const low = hs.slice().sort((p, q) => frac(p) - frac(q))[0];
  if (heroes().some(h => h.hp <= 0) && canRaise(a) && a.mp >= raiseCost(a)) return doRaise();
  if (heroes().some(h => h.hp <= 0) && it.revive > 0) return useItem('revive');
  if (frac(low) < 0.55 && HEROES[a.id].cure && a.mp >= 12 && !hasSt(a, 'silence')) return doCure();
  if (hs.some(h => hasSt(h, 'sleep') || hasSt(h, 'silence')) && it.remedy > 0 && !skillsOf(a).some(s => s.id === 'cleanse' && skillOk(a, s))) return useItem('remedy');
  if (hs.some(h => hasSt(h, 'poison') && frac(h) < 0.6) && it.antidote > 0) return useItem('antidote');
  if (it.megapotion > 0 && hs.filter(h => frac(h) < 0.5).length >= 2) return useItem('megapotion');
  if (it.elixir > 0 && B.boss && frac(low) < 0.3 && low.mp / low.maxmp < 0.4) return useItem('elixir');
  if (frac(low) < 0.45) { if (it.hipotion > 0 && low.max - low.hp > 350) return useItem('hipotion'); if (it.potion > 0) return useItem('potion'); if (it.hipotion > 0) return useItem('hipotion'); }
  if (fl.some(f => f.charging > 0 && !f.tpl.special.struggle) && !a.guard && frac(a) < 0.8) return doGuard();
  if (a.od >= 100 && B.story && typeof STORIES !== 'undefined' && STORIES[B.story] && STORIES[B.story].ret && B.foes === STORIES[B.story].ret.foes && a.id === STORIES[B.story].hero) { target = fl.slice().sort((p, q) => q.hp - p.hp)[0]; return doOverdrive(); }   // a hero is back from their own story with the gauge full: the new finishing move is the first thing they do
  if (dawnFull()) { target = fl.find(f => f.tpl.dawnOnly) || fl.slice().sort((p, q) => q.hp - p.hp)[0]; return doDawn(); }   // the Dawn light is full: strike
  if (a.id === 'wick' && !a.glassed) { const want = weakTo(fl.slice().sort((p, q) => q.hp - p.hp)[0].el); if (want && want !== a.el && !jarred(want)) doGlass(want, true); }   // Wick turns its glass to what the monster is weak to
  if (canNova()) return doNova();
  if (canSummon(a) && (B.boss || fl.some(f => f.max >= 4000)) && !(BS.form === 4 && fl.some(f => f.tpl.finalBlow && f.hp <= f.max * 0.3))) return doSummon();
  if (autoSkill(a, fl, hs, BS.form === 4 && fl.some(f => f.tpl.finalBlow && f.hp <= f.max * 0.3) || fl.some(f => f.charging > 0 && f.tpl.special.struggle))) return;
  if (a.od >= 100) { target = fl.slice().sort((p, q) => q.hp - p.hp)[0]; return doOverdrive(); }
  const saving = BS.form === 4 && fl.some(f => f.tpl.finalBlow && f.hp <= f.max * 0.3) || fl.some(f => f.charging > 0 && f.tpl.special.struggle);
  if (!saving && canAwaken()) doAwaken();
  if (!saving && hs.length >= 2 && hs.every(h => h.ki === 3)) return doChain();
  const best = el => fl.slice().sort((p, q) => mult(el, q.el) - mult(el, p.el) || p.hp - q.hp)[0];
  let pick = null, pm = 0, fresh = false;                              // between two equal elements, the one that lights a new Dawn light
  unitEls(a).filter(el => !jarred(el)).forEach(el => { const t = best(el), m = mult(el, t.el), f = dawnOn() && !B.dawn.includes(el); if (m > pm || (m === pm && f && !fresh)) { pm = m; pick = [el, t]; fresh = f; } });
  const tgt = fl.slice().sort((p, q) => phys(a, q)[0] - phys(a, p)[0] || p.hp - q.hp)[0], cost = spellCost(a);
  if (a.mp < cost && a.maxmp >= 100 && it.hiether > 0) return useItem('hiether');
  if (a.mp < cost && a.maxmp >= 100 && it.ether > 0) return useItem('ether');
  if (saving && a.ki < 3) { if (phys(a, tgt)[0] >= 1) { target = tgt; return doAttack(); } return doGuard(); }
  if (!saving && a.ki === 3 && !hs.every(h => h.ki >= 2)) { target = fl.slice().sort((p, q) => p.hp - q.hp)[0]; return doKiBlast(); }
  const mute = hasSt(a, 'silence');
  if (!mute && a.mp >= cost && pm > 1) { target = pick[1]; return doMagic(pick[0]); }
  target = tgt;
  if (phys(a, tgt)[0] < 1) { if (!mute && a.mp >= cost && pm >= 1) { target = pick[1]; return doMagic(pick[0]); } if (a.ki >= 1 && !saving) return doKiBlast(); }
  return doAttack();
}

/* ---------- battle screen text ---------- */
function setTarget(id) { const t = U(id); if (t && t.hp > 0 && !ended && !t.ally) { target = t; render(); } }
function back() { if (!busy) { menuState = 'root'; renderMenu(); } }
function openMenu(m) { if (!busy) { menuState = m; renderMenu(); } }
function toggleChart() { const c = $('chartBox'); c.style.display = c.style.display === 'block' ? 'none' : 'block'; }
function render() { renderMenu(); renderStatus(); renderStack(); }
function row(label, fn, ok, note) { return '<div class="row' + (ok ? '' : ' off') + '"' + (ok ? ' onclick="' + fn + '"' : '') + '>' + label + (note ? '<small>' + note + '</small>' : '') + '</div>'; }
function renderMenu() {
  const m = $('menu'); if (!active) return;
  if (!active.hero) { m.innerHTML = '<h4>' + (active.ally ? 'Ally: ' : 'Enemy turn: ') + esc(active.name) + '</h4><div class="row lock pick">' + esc(chosen || '...') + '</div>'; return; }
  const a = active;
  let h = '<h4>' + a.name + ' &middot; Level ' + a.lvl + (a.id === 'kai' ? '<small>' + FORMS[BS.form].name + '</small>' : '') + '</h4>';
  if (menuState === 'magic' && !busy) {
    const tier = spellTier(a.lvl), cost = TIERS[tier].mp, mute = hasSt(a, 'silence');
    if (mute) h += '<div class="row off">SILENCED<small>no magic</small></div>';
    unitEls(a).forEach(el => {
      const mm = mult(el, target.el), tg = tagOf(mm);
      h += row('<span class="dot" style="background:' + EL[el] + '"></span>' + SPELLS[el][tier], 'doMagic(\'' + el + '\')', a.mp >= cost && !mute && !jarred(el), jarred(el) ? 'locked in a jar' : cost + ' MP' + (tg ? ' <span class="' + (mm > 1 ? 'weak' : 'resist') + '">' + tg + '</span>' : ''));
    });
    if (HEROES[a.id].cure) h += row('<span class="dot" style="background:#7dff9a"></span>Cure', 'doCure()', a.mp >= 12 && !mute, '12 MP, heals ' + Math.round(a.mag * 2));
    if (canRaise(a)) h += row('<span class="dot" style="background:#ffe14a"></span>Rekindle', 'doRaise()', a.mp >= raiseCost(a) && heroes().some(x => x.hp <= 0), raiseCost(a) + ' MP, revives at half HP');
    h += row('Back', 'back()', true, 'or right-click');
  } else if (menuState === 'skill' && !busy) {
    skillsOf(a).forEach(s => { h += row(s.name, 'doSkill(\'' + s.id + '\')', skillOk(a, s), (s.ki ? s.ki + ' KI' : s.mp + ' MP') + ', ' + s.note); });
    h += row('Back', 'back()', true, 'or right-click');
  } else if (menuState === 'swap' && !busy) {
    bench.forEach(b => { h += row(esc(b.name) + ' &middot; Lv ' + b.lvl, 'doSwap(\'' + b.id + '\')', b.hp > 0, b.hp > 0 ? 'HP ' + Math.round(b.hp) + ' / ' + b.max : 'fallen'); });
    h += row('Back', 'back()', true, 'or right-click');
  } else if (menuState === 'glass' && !busy) {
    ALL.forEach(el => { h += row('<span class="dot" style="background:' + EL[el] + '"></span>' + el + ' glass', 'doGlass(\'' + el + '\')', el !== a.el, el === a.el ? 'the colour now' : 'beats ' + BEATS[el]); });
    h += row('Back', 'back()', true, 'or right-click');
  } else if (menuState === 'item' && !busy) {
    Object.keys(ITEMS).forEach(k => { if (BS.items[k] > 0 && !ITEMS[k].tent) h += row(ITEMS[k].name, 'useItem(\'' + k + '\')', !!itemTarget(k), 'x' + BS.items[k]); });
    h += row('Back', 'back()', true, 'or right-click');
  } else {
    const pt = phys(a, target)[1], team = chainTeam(), items = Object.keys(ITEMS).reduce((n, k) => n + (BS.items[k] || 0), 0);
    if (dawnOn()) h += row('<b style="color:' + DAWN.color + '">DAWN STRIKE</b>', 'doDawn()', dawnFull(), dawnFull() ? 'ready!' : B.dawn.length + ' of 5 lights');
    h += row('ATTACK', 'doAttack()', true, '+1 KI' + (pt ? ' <span class="resist">' + pt + ' half</span>' : ''));
    h += row('SPIRIT BURST', 'doKiBlast()', a.ki >= 1, '1 KI, ranged');
    h += row('MAGIC', 'openMenu(\'magic\')', true, a.id === 'wick' ? a.el : unitEls(a).length + ' element' + (unitEls(a).length > 1 ? 's' : ''));
    if (a.id === 'wick') h += row('GLASS', 'openMenu(\'glass\')', !a.glassed, a.glassed ? 'changed this turn' : 'change its element');
    if (skillsOf(a).length) h += row('ABILITY', 'openMenu(\'skill\')', true, skillsOf(a).length + ' learned');
    h += row('GUARD', 'doGuard()', true, 'half damage, +1 KI');
    h += row('ITEM', 'openMenu(\'item\')', items > 0, items + ' in the bag');
    if (bench.length) h += row('SWAP', 'openMenu(\'swap\')', bench.some(b => b.hp > 0), alive(bench).length + ' in reserve');
    if (heroes().length > 1) h += row('CHAIN', 'doChain()', team.length >= 2, team.length >= 2 ? team.length + ' heroes, 2 KI each' : 'needs 2 heroes with 2 KI');
    h += row('FINISHER', 'doOverdrive()', a.od >= 100, a.od >= 100 ? evoOdName(BS, a.id) : 'gauge ' + Math.floor(a.od) + '%');
    if (BS.dragon && BS.dragon.stage >= 1 && !stTeam(BS)) h += row('SUMMON', 'doSummon()', canSummon(a), B.summoned ? (dragonOut() ? 'fighting: ' + dragonOut().left + ' turns' : 'used') : '2 KI, ' + dragonTurns(BS.dragon) + ' turns');
    if (a.id === 'kai' && BS.form >= 3) h += row('AWAKEN', 'doAwaken()', canAwaken(), a.awake ? 'active: ' + a.awake + ' turns' : '2 KI');
    if (a.id === 'kai' && BS.form >= 4) h += row('SUPER KILL', 'doNova()', canNova(), 'everyone needs 3 KI');
  }
  m.innerHTML = h;
  const rows = m.querySelectorAll('.row').length; m.classList.toggle('tight', rows === 10); m.classList.toggle('tighter', rows >= 11); m.classList.toggle('tightest', rows >= 13);   // long lists use smaller rows so nothing leaves the box (11 rows in the size of 10 stood 6 px out of it)
  if (busy) m.querySelectorAll('.row').forEach(r => { r.removeAttribute('onclick'); r.classList.remove('off'); r.classList.add('lock'); if (chosen && r.textContent.startsWith(chosen)) r.classList.add('pick'); });
}
function renderStatus() {
  let h = '<table>';
  heroes().slice().reverse().forEach(u => {
    h += '<tr class="' + (u.hp <= 0 ? 'ko' : '') + '"><td class="' + (u === active ? 'act' : '') + '">' + u.name + '</td><td>' + dots(unitEls(u)) + '</td><td>HP ' + bar(u.hp, u.max, '#4be06a') + ' ' + Math.round(u.hp) +
      '</td><td>MP ' + bar(u.mp, u.maxmp, '#4aa8ff') + ' ' + Math.round(u.mp) + '</td><td>KI ' + [0, 1, 2].map(i => '<span class="orb' + (i < u.ki ? ' on' : '') + '"></span>').join('') +
      '</td><td>FIN <span class="bar od"><i style="width:' + u.od + '%;background:' + (u.od >= 100 ? '#ffe14a' : '#c98a2a') + '"></i></span>' + (u.guard ? ' <b class="gold">G</b>' : '') + '</td></tr>' + (statusTags(u) ? '<tr class="stt"><td></td><td colspan="5">' + statusTags(u) + '</td></tr>' : '');
  });
  if (bench.length) h += '<tr class="stt"><td colspan="6">Reserve: ' + bench.map(b => esc(b.name) + ' ' + (b.hp > 0 ? Math.round(b.hp) : '<span class="resist">fallen</span>')).join(' &middot; ') + '</td></tr>';
  const mate = units.find(u => u.ally && u.act); if (mate) h += '<tr class="stt"><td colspan="6"><span class="tag good">' + esc(mate.name.toUpperCase()) + '</span> fights beside you, acts alone and cannot be hurt</td></tr>';
  if (dawnOn()) h += '<tr class="stt"><td colspan="6"><b style="color:' + DAWN.color + '">DAWN LIGHT</b> ' + ALL.map(e => '<span class="dot" title="' + e + '" style="background:' + (B.dawn.includes(e) ? EL[e] : 'transparent') + '"></span>').join('') +
    (dawnFull() ? ' <b class="gold">FULL: use DAWN STRIKE</b>' : ' ' + B.dawn.length + ' of 5: use different elements') + '</td></tr>';
  const dr = dragonOut(); if (dr) h += '<tr class="stt"><td colspan="6"><span class="tag good">' + esc(dr.name.toUpperCase()) + '</span> fights beside you: ' + dr.left + ' turn' + (dr.left === 1 ? '' : 's') + ' left</td></tr>';
  $('party').innerHTML = h + '</table>';
  h = '<table>';
  foes().forEach(u => {
    const tags = (u.armoured ? ' <span class="tag">ARMOURED</span>' : '') + (u.flying ? ' <span class="tag">FLYING</span>' : '') + (u.charging > 0 ? ' <span class="tag hot">CHARGING</span>' : '') + (statusTags(u) ? ' ' + statusTags(u) : '') +
      (B.jar && u.tpl.jars ? ' <span class="tag hot">' + B.jar.el.toUpperCase() + ' IN A JAR</span>' : '');
    h += '<tr class="' + (u === target ? 'sel' : '') + (u.hp <= 0 ? ' ko' : '') + '" onclick="setTarget(\'' + u.id + '\')"><td><div class="fname"><span class="dot" style="background:' + EL[u.el] + '"></span>' + esc(u.name) + tags +
      '</div><div class="fhp">' + bar(u.hp, u.max, '#e0564b') + '<span>' + Math.round(u.hp) + ' / ' + u.max + '</span></div></td></tr>';
  });
  const t = target;
  if (t && t.hp > 0) h += '</table><div class="note"><b>' + esc(t.name) + '</b>: ' + (t.el === 'None' ? 'no element at all. Only a <span class="weak">DAWN STRIKE</span> hurts it in full.' : 'weak to <span class="weak">' + weakTo(t.el) + '</span>, resists ' + BEATS[t.el] + '.') +
    (t.armoured ? '<br>ARMOURED: use Ren\'s spear, magic or ki.' : '') + (t.flying ? '<br>FLYING: use magic' + (BS.party.some(m => m.id === 'suri') ? ', Suri\'s bow' : '') + (BS.party.some(m => m.id === 'tavi') ? ', Tavi\'s hook' : '') + ' or SPIRIT BURST.' : '') + '</div>';
  else h += '</table>';
  $('foes').innerHTML = h;
}
function renderStack() {
  $('stack').innerHTML = order(6).map((u, i) => '<div class="card' + (u.hero ? '' : ' foe') + (i === 0 ? ' first' : '') + (u.awake > 0 ? ' gold' : '') + '" style="' + faceStyle(artKey(u), 62, i === 0 ? 56 : 46) + '">' +
    (i === 0 ? '<b>NEXT</b>' : '') + '<span>' + esc(u.name.replace(/^(Ember|Reef|Thorn|Stone|Iron|Storm|Eclipse|Armoured|Forest|Sand|Glassback|Mirage|Cinder|Brazier|Lord of|The|Clockwork|Lockjaw|Furnace|Whisper|False|Strangler|Lantern|Canyon|Sunbaked|Cracked|Grandfather|Squall|Thunder|Tally|Cloud|Bog|Reed|Rust|Peat|Icicle|Frost|Pine|Glass|Shear|Brine|Mirror|Glare|Mirage|Copy|Sure-Voice|Hedge|Root|Noon|Jar|Shade of the|Shade of|Starless|Topiary|Brass|Seed|Silver) /, '').replace(/^(Drowned|Hollow|Sunless|Clockwork) /, '')) + '</span></div>').join('');
}

/* ---------- drawing ---------- */
const tintC = document.createElement('canvas'), tctx = tintC.getContext('2d');
function tinted(img, color, a) {
  tintC.width = img.width; tintC.height = img.height; tctx.globalCompositeOperation = 'source-over'; tctx.globalAlpha = 1; tctx.drawImage(img, 0, 0);
  tctx.globalCompositeOperation = 'source-atop'; tctx.globalAlpha = a; tctx.fillStyle = color; tctx.fillRect(0, 0, img.width, img.height); return tintC;
}
function bolt(x1, y1, x2, y2, w, depth, col) {
  const n = 9, pts = []; ctx.beginPath(); ctx.moveTo(x1, y1);
  for (let i = 1; i < n; i++) { const k = i / n, px = x1 + (x2 - x1) * k + rnd(-24, 24), py = y1 + (y2 - y1) * k + rnd(-7, 7); pts.push([px, py]); ctx.lineTo(px, py); }
  ctx.lineTo(x2, y2); ctx.lineJoin = 'round';
  ctx.strokeStyle = col; ctx.lineWidth = w * 2.6; ctx.shadowColor = col; ctx.shadowBlur = 30; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = w; ctx.stroke();
  if (depth > 0) { const b = pts[2 + Math.floor(Math.random() * 4)]; bolt(b[0], b[1], b[0] + rnd(-90, 90), b[1] + 70 + rnd(0, 60), w * 0.5, depth - 1, col); }
}
/* lightning that is thin and far at the top and thick and near where it lands */
function bolt3d(x1, y1, x2, y2, w, col, depth) {
  const n = 12, pts = [[x1, y1]];
  for (let i = 1; i <= n; i++) { const k = i / n, j = i === n ? 0 : 6 + 34 * k; pts.push([x1 + (x2 - x1) * k + rnd(-j, j), y1 + (y2 - y1) * k]); }
  for (let pass = 0; pass < 2; pass++) for (let i = 1; i < pts.length; i++) {
    const k = i / n; ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = pass ? '#fff' : col; ctx.lineWidth = (0.6 + k * k * w) * (pass ? 1 : 2.8); ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = pass ? 0 : 8 + 30 * k; ctx.stroke();
  }
  if (depth > 0) for (let b = 0; b < 2; b++) { const i = 3 + Math.floor(Math.random() * 6), k = i / n, p = pts[i]; bolt3d(p[0], p[1], p[0] + rnd(-150, 150) * k, p[1] + (40 + rnd(0, 90)) * k, w * 0.35 * k, col, depth - 1); }
}
/* a move made on the spot (a finishing move): u.pose = { t0, dur, every, lift }. The answer is 0 when there is none, and otherwise
   the number of the swing: a new swing starts every `every` ms, and the 3D layer plays the model's attack move again for each. */
function actOf(u, t) { const p = u.pose; if (!p || t < p.t0) return 0; if (t >= p.t0 + p.dur) { u.pose = null; return 0; } return 1 + Math.floor((t - p.t0) / (p.every || p.dur)); }
function pos(u, t) {
  let x = u.x, y = u.y, lean = 0, moving = false; const dir = u.hero ? 1 : -1;
  if (u.dash) {
    const p = (t - u.dash.t0) / u.dash.dur;
    if (p >= 1) u.dash = null;
    else {
      const go = ease(p / 0.14), ret = ease((p - 0.8) / 0.2); x = u.x + (u.dash.tx - u.x) * (go - ret); moving = true;
      if (p > 0.16 && p < 0.8) { x += Math.sin(p * 60) * 12; lean = 0.08 * Math.sin(p * 45) * dir; } else lean = dir * 0.1 * (go - ret) * (p < 0.2 ? 1 : -1);
    }
  }
  if (actOf(u, t)) { const every = u.pose.every || u.pose.dur, c = ((t - u.pose.t0) % every) / every; lean -= dir * 0.07 * Math.sin(c * Math.PI * 2); y -= (u.pose.lift || 0) * Math.sin((t - u.pose.t0) / u.pose.dur * Math.PI); }   // leans back and then into each swing, and may rise a little
  if (t - u.hitT < 200) x += Math.sin(t / 13) * 6;
  if (t - u.vanT < 500) x -= dir * 95 * Math.sin((t - u.vanT) / 500 * Math.PI);
  if (A(u).hover) y += Math.sin(t / 380 + u.x) * 6 - 14;
  return { x, y, lean, moving };
}
function sprite(u, t) {
  const a = A(u), img = artPic(artKey(u)), { x, y, lean, moving } = pos(u, t), dead = u.hp <= 0, in3d = !!in3D && in3D.has(u);   // in3d: the 3D layer draws this fighter
  ctx.save(); ctx.globalAlpha = dead ? 0.3 : 1;
  if (!in3d) { ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(x, u.y + 2, a.h * (u.hero ? 0.3 : 0.42), 9, 0, 0, 7); ctx.fill(); }
  if (!img && in3d) { ctx.restore(); return sprite3dMarks(u, t, x, y, a); }
  if (!img) {
    ctx.fillStyle = u.hero || u.ally ? '#3a58c8' : '#5a1f1f'; ctx.beginPath(); ctx.ellipse(x, y - a.h / 2, a.h * 0.25, a.h / 2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '10px Verdana'; ctx.textAlign = 'center'; ctx.fillText(u.name, x, y - a.h / 2); ctx.restore(); return;
  }
  const S = a.h / img.height, w = img.width * S, form = BS.form;
  if (u.id === 'kai' && !dead && (u.awake > 0 || form > 0)) {
    const gold = u.awake > 0, col = gold ? '#ffe14a' : form === 4 ? 'hsl(' + (t / 6 % 360) + ',100%,65%)' : EL[FORMS[form].els[form === 3 ? 0 : form]], strong = gold || form === 4;
    for (let i = 0; i < (strong ? 26 : 12); i++) {
      const s = 0.6 + (i * 37 % 10) / 10, q = ((t / 900 * s + i * 0.37) % 1), fx2 = x + Math.sin(i * 2.4) * w * 0.45 * (1 - q * 0.5);
      ctx.fillStyle = col; ctx.globalAlpha = (strong ? 0.5 : 0.3) * (1 - q); ctx.beginPath(); ctx.moveTo(fx2 - 7, y - q * a.h * 1.15); ctx.lineTo(fx2 + 7, y - q * a.h * 1.15); ctx.lineTo(fx2 + Math.sin(t / 200 + i) * 4, y - q * a.h * 1.15 - 40); ctx.fill();
    }
    ctx.globalAlpha = 1; if (!in3d) { ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = (strong ? 26 : 14) + Math.sin(t / 120) * 6; ctx.drawImage(img, x - w / 2, y - a.h, w, a.h); ctx.restore(); }
    if (strong && Math.floor(t / 90) % 3 === 0) bolt(x + rnd(-30, 30), y - a.h, x + rnd(-40, 40), y - rnd(10, 60), 1.4, 0, gold ? '#ffe14a' : '#fff');
  }
  if (!in3d && t - u.vanT < 500) { ctx.globalAlpha = 0.35; ctx.drawImage(img, u.x - w / 2, u.y - a.h, w, a.h); ctx.globalAlpha = 0.2; ctx.drawImage(img, (u.x + x) / 2 - w / 2, u.y - a.h, w, a.h); ctx.globalAlpha = 1; }
  if (u.guard && !dead) { ctx.save(); ctx.strokeStyle = 'rgba(255,225,74,.8)'; ctx.shadowColor = '#ffe14a'; ctx.shadowBlur = 16; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - a.h * 0.5, w * 0.42, a.h * 0.56, 0, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(255,225,74,.12)'; ctx.fill(); ctx.restore(); }
  if (!in3d && u.charging > 0 && !dead) { ctx.save(); ctx.shadowColor = u.tpl.special.color; ctx.shadowBlur = 30 + Math.sin(t / 80) * 14; ctx.drawImage(img, x - w / 2, y - a.h, w, a.h); ctx.restore(); }
  let src = img; if (!in3d && !u.hero && u.tpl.tint) src = tintedOnce(img, u.tid, u.tpl.tint);     // a hunt fiend wears its own colour
  if (!in3d && t - u.hitT < 140) src = tinted(src, u.hero ? '#ff2020' : '#ffffff', 0.6);
  const br = 1 + (moving || dead ? 0 : 0.012 * Math.sin(t / 650 + u.x)), step = 6;
  ctx.save(); if (u.ally) { ctx.translate(2 * x, 0); ctx.scale(-1, 1); }                  // an ally faces the fiends
  for (let sy = 0; !in3d && sy < img.height; sy += step) {
    const k = 1 - sy / img.height, sway = (moving || dead || !u.hero ? 0 : Math.sin(t / 520 + k * 3 + u.x) * 1.6 * k * k) + lean * k * a.h;
    ctx.drawImage(src, 0, sy, img.width, step, x - w / 2 + sway, y - (img.height - sy) * S * br, w, step * S * br + 0.7);
  }
  ctx.restore();
  sprite3dMarks(u, t, x, y, a);
  ctx.restore();
}
/* the element badge and the target arrow above a fiend */
function sprite3dMarks(u, t, x, y, a) {
  const dead = u.hp <= 0;
  if (!u.hero && !dead && !u.ally) {
    const bx = x, by = Math.max(96, y - a.h - 14); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 11, 0, 7); ctx.fill(); ctx.fillStyle = EL[u.el]; ctx.beginPath(); ctx.arc(bx, by, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.font = 'bold 8px Verdana'; ctx.textAlign = 'center'; ctx.fillText(u.el, bx, by + 3);
    if (u === target && !ended) { const b = Math.sin(t / 150) * 4; ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.moveTo(bx - 9, by + 30 + b); ctx.lineTo(bx + 9, by + 30 + b); ctx.lineTo(bx, by + 17 + b); ctx.fill(); }
  }
}
function battleScene(t) {
  if (in3D) { ctx.clearRect(-12, -12, 984, 564); return; }               // the 3D layer underneath shows the battlefield
  const bg = pic(BACKGROUNDS[B.bg]);
  if (bg) drawCover(bg, 0);
  else { const g = ctx.createLinearGradient(0, 0, 0, 230); g.addColorStop(0, '#3b8fe0'); g.addColorStop(1, '#c4e8ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 230); ctx.fillStyle = '#cdbf9c'; ctx.fillRect(0, 230, 960, 310); }
  if (t < darkEnd) { ctx.fillStyle = 'rgba(6,8,40,' + (0.6 * Math.min(1, (darkEnd - t) / 300)) + ')'; ctx.fillRect(0, 0, 960, 540); }
}
function megaShape(len, w0, w1, s) { ctx.beginPath(); ctx.moveTo(0, -w0 * s); ctx.lineTo(len, -w1 * s); ctx.arc(len, 0, w1 * s, -Math.PI / 2, Math.PI / 2); ctx.lineTo(0, w0 * s); ctx.arc(0, 0, w0 * s, Math.PI / 2, -Math.PI / 2); ctx.closePath(); }
function drawMega(t, x1, y1, x2, y2, wide, color, grow, fade) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), len = L * grow, pulse = 1 + Math.sin(t / 35) * 0.08;
  ctx.save(); ctx.translate(x1, y1); ctx.rotate(Math.atan2(dy, dx));
  const w0 = wide * 0.45 * fade * pulse, w1 = wide * (0.45 + 0.55 * grow) * fade * pulse;
  ctx.shadowColor = color; ctx.shadowBlur = 60; ctx.fillStyle = color; ctx.globalAlpha = 0.45 * fade; megaShape(len, w0, w1, 1.5); ctx.fill(); ctx.globalAlpha = fade; megaShape(len, w0, w1, 1); ctx.fill();
  ctx.shadowBlur = 0; const cg = ctx.createLinearGradient(0, -w1, 0, w1); cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(0.5, '#fff'); cg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = cg; megaShape(len, w0, w1, 0.85); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
  for (let k = 0; k < 7; k++) { const q = ((t / 260 + k / 7) % 1), w = (w0 + (w1 - w0) * q) * 1.3; ctx.beginPath(); ctx.ellipse(q * len, 0, w * 0.22, w, 0, 0, 7); ctx.stroke(); }
  ctx.strokeStyle = color; ctx.shadowColor = '#fff'; ctx.shadowBlur = 10;
  for (let s = 0; s < 2; s++) { ctx.beginPath(); for (let x = 0; x <= len; x += 12) { const w = (w0 + (w1 - w0) * x / L) * 1.4, y = Math.sin(x / 38 - t / 60 + s * Math.PI) * w; if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
  ctx.shadowColor = color; ctx.shadowBlur = 50; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, w0 * 1.5 + 4, 0, 7); ctx.fill();
  ctx.restore();
}
function drawFx(t) {
  fx = fx.filter(f => t - f.t0 < f.dur);
  fx.forEach(f => {
    const p = (t - f.t0) / f.dur; if (p < 0) return; ctx.save();
    if (f.type === 'cut') {
      const L = f.big ? 300 : 190, c = f.red ? '#ff5a3a' : '#58c8ff'; ctx.translate(f.x, f.y); ctx.rotate(f.ang); ctx.globalAlpha = 1 - p; ctx.shadowColor = c; ctx.shadowBlur = 26;
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse((p - 0.5) * 60, 0, L * Math.min(1, p * 4 + 0.25), (f.big ? 24 : 14) * (1 - p), 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse((p - 0.5) * 60, 0, L * Math.min(1, p * 4 + 0.25), (f.big ? 10 : 6) * (1 - p), 0, 0, 7); ctx.fill();
    } else if (f.type === 'charge') {
      const u = f.u, a = A(u), hx = u.x + (u.hero ? 25 : -25), hy = u.y - a.h * 0.62;
      ctx.save(); ctx.translate(u.x, u.y); ctx.scale(1, 0.28); ctx.rotate(t / 300); ctx.strokeStyle = f.color; ctx.globalAlpha = Math.sin(p * Math.PI); ctx.lineWidth = 4; ctx.shadowColor = f.color; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(0, 0, 80, 0, 7); ctx.stroke(); ctx.beginPath(); for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3 * 2; ctx.lineTo(Math.cos(an) * 80, Math.sin(an) * 80); } ctx.closePath(); ctx.stroke(); ctx.restore();
      for (let i = 0; i < 14; i++) { const r = (1 - ((t / 400 + i / 14) % 1)) * 110, an = i * 2.4 + t / 900; ctx.fillStyle = f.color; ctx.globalAlpha = 1 - r / 110; ctx.beginPath(); ctx.arc(hx + Math.cos(an) * r, hy + Math.sin(an) * r * 0.8, 2 + p * 3, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.shadowColor = f.color; ctx.shadowBlur = 30; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, 5 + p * 13 + Math.sin(t / 40) * 2, 0, 7); ctx.fill();
      for (let i = 0; i < 2; i++) { const an = rnd(0, 7), r = 40 + rnd(0, 50) * p; bolt(hx, hy, hx + Math.cos(an) * r, hy + Math.sin(an) * r, 1.3, 0, f.color); }
    } else if (f.type === 'kiball') {
      const x = f.x1 + (f.x2 - f.x1) * p, y = f.y1 + (f.y2 - f.y1) * p; ctx.shadowColor = f.color; ctx.shadowBlur = 24; ctx.strokeStyle = f.color; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - (f.x2 - f.x1) * 0.12, y - (f.y2 - f.y1) * 0.12); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
    } else if (f.type === 'sphere') {
      const g1 = Math.min(1, p / 0.6), fly = ease((p - 0.68) / 0.27), sx = 330 + (720 - 330) * fly, sy = 74 + (250 - 74) * fly, R = (12 + 78 * g1) * (1 + fly * 0.35), col = 'hsl(' + (t / 4 % 360) + ',100%,65%)';
      if (!f.rs) f.rs = Array.from({ length: 60 }, Math.random);
      if (p < 0.68) for (let i = 0; i < 30; i++) { const q = 1 - ((t / 600 + f.rs[i]) % 1), an = f.rs[i + 30] * 7, d = q * 420; ctx.fillStyle = Object.values(EL)[i % 5]; ctx.globalAlpha = 1 - q; ctx.beginPath(); ctx.arc(sx + Math.cos(an) * d, sy + Math.sin(an) * d * 0.7 + q * 160, 3 + 3 * (1 - q), 0, 7); ctx.fill(); }
      ctx.globalAlpha = p > 0.95 ? (1 - p) / 0.05 : 1; const g = ctx.createRadialGradient(sx - R * 0.25, sy - R * 0.25, 2, sx, sy, R); g.addColorStop(0, '#fff'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(255,255,255,.15)');
      ctx.shadowColor = col; ctx.shadowBlur = 70; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, R * (1 + Math.sin(t / 40) * 0.03), 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(sx, sy, R * 1.25, R * 0.3, t / 300 + k * 1.05, 0, 7); ctx.stroke(); }
      if (Math.random() < 0.6) bolt(sx, sy, sx + rnd(-R * 2, R * 2), sy + rnd(-R, R * 2), 1.5, 0, col); if (p > 0.68) shakeEnd = t + 60;
    } else if (f.type === 'storm') {
      const a = Math.sin(Math.min(1, p * 4) * Math.PI / 2) * (p > 0.85 ? (1 - p) / 0.15 : 1); ctx.globalAlpha = a;
      for (let i = 0; i < 7; i++) {
        const an = t / 500 + i * 0.9, rx = 190 - i * 20, cx = f.x - 30 + Math.cos(an) * 14, cy = 100 + i * 3 + Math.sin(an) * 4, g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
        g.addColorStop(0, i > 4 ? '#fff' : f.color); g.addColorStop(0.3, 'rgba(20,20,50,.85)'); g.addColorStop(1, 'rgba(10,10,30,0)');
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.3); ctx.translate(-cx, -cy); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rx, 0, 7); ctx.fill(); ctx.restore();
      }
      if (Math.random() < 0.35) bolt(f.x - 30 + rnd(-130, 130), 94, f.x - 30 + rnd(-130, 130), 106 + rnd(0, 25), 1.2, 0, f.color);
    } else if (f.type === 'strike') {
      const sx = f.x - 30, sy = 98, big = f.big, R = big ? 150 : 95, a = 1 - p * p;
      ctx.globalAlpha = a; let g = ctx.createLinearGradient(0, f.y, 0, f.y - 280); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(f.x - R * 0.35, f.y); ctx.lineTo(f.x + R * 0.35, f.y); ctx.lineTo(f.x + R * 0.1, f.y - 280); ctx.lineTo(f.x - R * 0.1, f.y - 280); ctx.fill();
      if (p < 0.75) { bolt3d(sx + rnd(-8, 8), sy, f.x, f.y, big ? 10 : 6.5, f.color, big ? 2 : 1); if (big) { bolt3d(sx - 40, sy, f.x - 55, f.y + 6, 5, f.color, 1); bolt3d(sx + 50, sy, f.x + 60, f.y - 4, 5, f.color, 1); } }
      ctx.shadowColor = f.color; ctx.shadowBlur = 30;
      for (let r = 0; r < 2; r++) { const q = Math.min(1, p * 1.3 - r * 0.25); if (q > 0) { ctx.globalAlpha = (1 - q) * 0.9; ctx.strokeStyle = r ? f.color : '#fff'; ctx.lineWidth = (big ? 10 : 6) * (1 - q) + 1; ctx.beginPath(); ctx.ellipse(f.x, f.y, R * (0.3 + q * 1.3), R * (0.3 + q * 1.3) * 0.3, 0, 0, 7); ctx.stroke(); } }
      ctx.globalAlpha = a * 0.9; g = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, R); g.addColorStop(0, '#fff'); g.addColorStop(0.4, f.color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 0.32); ctx.translate(-f.x, -f.y); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, R, 0, 7); ctx.fill(); ctx.restore();
      if (!f.rs) f.rs = Array.from({ length: 36 }, Math.random); ctx.shadowBlur = 8; ctx.fillStyle = '#fff';
      for (let i = 0; i < 18; i++) { const qx = f.x + (f.rs[i] - 0.5) * 2 * R * 1.6 * p, qy = f.y - (60 + f.rs[i + 18] * 220) * p + 280 * p * p; ctx.globalAlpha = 1 - p; ctx.fillRect(qx, qy, 3, 3 + 6 * (1 - p)); }
    } else if (f.type === 'megabeam') {
      shakeEnd = t + 60; drawMega(t, f.x1, f.y1, f.x2, f.y2, f.w, f.color, Math.min(1, p / 0.12), p > 0.85 ? (1 - p) / 0.15 : 1);
    } else if (f.type === 'clash') {
      /* two beams meet; the meeting point slides towards the loser */
      shakeEnd = t + 60; const k = p < 0.25 ? 0.5 : 0.5 + (f.to - 0.5) * ease((p - 0.25) / 0.6) + Math.sin(t / 45) * 0.02 * (1 - p), fade = p > 0.9 ? (1 - p) / 0.1 : 1;
      const mx = f.x1 + (f.x2 - f.x1) * k, my = f.y1 + (f.y2 - f.y1) * k;
      drawMega(t, f.x1, f.y1, mx, my, 54, f.colA, Math.min(1, p / 0.08), fade); drawMega(t, f.x2, f.y2, mx, my, 54, f.colB, Math.min(1, p / 0.08), fade);
      ctx.globalAlpha = fade; ctx.shadowColor = '#fff'; ctx.shadowBlur = 60; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx, my, 44 + Math.sin(t / 25) * 10, 0, 7); ctx.fill();
      for (let i = 0; i < 4; i++) bolt(mx, my, mx + rnd(-160, 160), my + rnd(-110, 110), 2, 0, i % 2 ? f.colA : f.colB);
    } else if (f.type === 'blast') {
      const R = f.r * (0.25 + 0.75 * Math.min(1, p * 2.5)), a = p < 0.6 ? 1 : (1 - p) / 0.4; ctx.globalAlpha = a;
      const g = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, R); g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#fff'); g.addColorStop(0.75, f.color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, R, Math.PI, 0); ctx.ellipse(f.x, f.y, R, R * 0.3, 0, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = f.color; ctx.shadowColor = f.color; ctx.shadowBlur = 30;
      for (let r = 0; r < 3; r++) { const q = Math.min(1, p * 1.4 - r * 0.2); if (q > 0) { ctx.globalAlpha = 1 - q; ctx.lineWidth = 12 * (1 - q) + 1; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * (0.4 + q * 1.8), f.r * (0.4 + q * 1.8) * 0.3, 0, 0, 7); ctx.stroke(); } }
      if (!f.rs) f.rs = Array.from({ length: 12 }, Math.random); ctx.globalAlpha = a * 0.7; ctx.fillStyle = '#fff';
      for (let i = 0; i < 12; i++) { const an = -Math.PI * f.rs[i], l = R * (1.2 + f.rs[(i + 5) % 12]); ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(an - 0.03) * l, f.y + Math.sin(an - 0.03) * l); ctx.lineTo(f.x + Math.cos(an + 0.03) * l, f.y + Math.sin(an + 0.03) * l); ctx.fill(); }
    } else if (f.type === 'beam') {
      const g = Math.min(1, p * 3), x2 = f.x1 + (f.x2 - f.x1) * g, y2 = f.y1 + (f.y2 - f.y1) * g, w = 10 + Math.sin(p * Math.PI) * 22; ctx.globalAlpha = p > 0.8 ? (1 - p) / 0.2 : 1; ctx.lineCap = 'round';
      ctx.strokeStyle = f.color; ctx.shadowColor = f.color; ctx.shadowBlur = 40; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = w * 0.4; ctx.stroke(); if (g >= 1) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x2, f.y2, 30 + Math.sin(t / 30) * 12, 0, 7); ctx.fill(); }
    } else if (f.type === 'nova') {
      Object.values(EL).forEach((c, i) => { const r = Math.max(0, p * 800 - i * 55); ctx.globalAlpha = Math.max(0, 1 - p); ctx.strokeStyle = c; ctx.lineWidth = 20; ctx.shadowColor = c; ctx.shadowBlur = 36; ctx.beginPath(); ctx.arc(720, 290, r, 0, 7); ctx.stroke(); });
    } else if (f.type === 'rays') {
      /* a lamp that sweeps a wide beam of light across the field, as a lighthouse does (f.x, f.y: the lamp) */
      const a = Math.sin(Math.min(1, p * 5) * Math.PI / 2) * (p > 0.85 ? (1 - p) / 0.15 : 1), ang = -0.85 + 1.4 * (0.5 - 0.5 * Math.cos(p * Math.PI * 2 * (f.turns || 2)));
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 2; k++) {
        const an = k ? ang + Math.PI : ang, L = k ? 260 : 1000, wide = 0.13, g = ctx.createLinearGradient(f.x, f.y, f.x + Math.cos(an) * L, f.y + Math.sin(an) * L);
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.25, f.color); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = a * (k ? 0.35 : 0.6); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(an - wide) * L, f.y + Math.sin(an - wide) * L); ctx.lineTo(f.x + Math.cos(an + wide) * L, f.y + Math.sin(an + wide) * L); ctx.fill();
      }
      ctx.globalAlpha = a; ctx.shadowColor = f.color; ctx.shadowBlur = 40; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x, f.y, 10 + Math.sin(t / 45) * 3, 0, 7); ctx.fill();
      ctx.strokeStyle = f.color; ctx.lineWidth = 2; for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + t / 500, r2 = 34 + Math.sin(t / 90 + i) * 8; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(an) * 16, f.y + Math.sin(an) * 16); ctx.lineTo(f.x + Math.cos(an) * r2, f.y + Math.sin(an) * r2); ctx.stroke(); }
    } else if (f.type === 'arrow') {
      /* one arrow in flight from (x1, y1) to (x2, y2): a shaft with a head and feathers, and a streak of light behind it */
      const dx = f.x2 - f.x1, dy = f.y2 - f.y1, s = f.s || 1; ctx.translate(f.x1 + dx * p, f.y1 + dy * p); ctx.rotate(Math.atan2(dy, dx)); ctx.scale(s, s); ctx.lineCap = 'round';
      const tail = ctx.createLinearGradient(-150, 0, 0, 0); tail.addColorStop(0, 'rgba(255,255,255,0)'); tail.addColorStop(1, f.color);
      ctx.strokeStyle = tail; ctx.lineWidth = 5; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(-150, 0); ctx.lineTo(-30, 0); ctx.stroke();
      ctx.globalAlpha = 1; ctx.shadowColor = f.color; ctx.shadowBlur = 12; ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -6); ctx.lineTo(-6, 6); ctx.fill();
      ctx.strokeStyle = f.color; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(-54, -6); ctx.moveTo(-44, 0); ctx.lineTo(-54, 6); ctx.moveTo(-38, 0); ctx.lineTo(-48, -6); ctx.moveTo(-38, 0); ctx.lineTo(-48, 6); ctx.stroke();
    } else if (f.type === 'lance') {
      /* one long thrust of light along a line, with a point: it shoots out, holds and fades */
      const dx = f.x2 - f.x1, dy = f.y2 - f.y1, L = Math.hypot(dx, dy) * ease(p / 0.16), fade = p > 0.55 ? (1 - p) / 0.45 : 1, w = (f.w || 13) * fade, tip = Math.min(L, 70); ctx.translate(f.x1, f.y1); ctx.rotate(Math.atan2(dy, dx));
      const shape = k => { ctx.beginPath(); ctx.moveTo(0, -w * k * 0.5); ctx.lineTo(L - tip, -w * k); ctx.lineTo(L, 0); ctx.lineTo(L - tip, w * k); ctx.lineTo(0, w * k * 0.5); ctx.closePath(); };
      ctx.globalAlpha = fade; ctx.shadowColor = f.color; ctx.shadowBlur = 36; ctx.fillStyle = f.color; shape(1.7); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; shape(0.8); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { const yy = (i - 2) * 16, x0 = L * (0.15 + 0.12 * i) - 120 * p; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + 90, yy); ctx.stroke(); }
    } else if (f.type === 'shield') {
      /* a shield of light that stands in front of a fighter for a moment (f.u) */
      const u = f.u, a = A(u), s = a.h * 0.3 * (0.6 + 0.4 * ease(p / 0.2)), al = Math.sin(Math.min(1, p * 4) * Math.PI / 2) * (p > 0.7 ? (1 - p) / 0.3 : 1); ctx.translate(u.x + (u.hero ? 34 : -34), u.y - a.h * 0.5);
      const path = () => { ctx.beginPath(); ctx.moveTo(-s * 0.75, -s); ctx.lineTo(s * 0.75, -s); ctx.lineTo(s * 0.75, s * 0.15); ctx.quadraticCurveTo(s * 0.7, s * 0.85, 0, s * 1.2); ctx.quadraticCurveTo(-s * 0.7, s * 0.85, -s * 0.75, s * 0.15); ctx.closePath(); };
      const g = ctx.createLinearGradient(-s, -s, s, s); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.5, f.color); g.addColorStop(1, 'rgba(255,255,255,.35)');
      ctx.shadowColor = f.color; ctx.shadowBlur = 30; ctx.fillStyle = g; ctx.globalAlpha = al * 0.36; path(); ctx.fill(); ctx.globalAlpha = al; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; path(); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -s * 0.7); ctx.lineTo(0, s * 0.8); ctx.moveTo(-s * 0.5, -s * 0.25); ctx.lineTo(s * 0.5, -s * 0.25); ctx.stroke();
    } else if (f.type === 'pillar') {
      /* a soft column of light on one spot of the ground, with sparks that rise in it (a healing light) */
      const a = Math.sin(p * Math.PI), wd = f.w || 46, g = ctx.createLinearGradient(0, f.y, 0, f.y - 300); g.addColorStop(0, f.color); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.55; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(f.x - wd, f.y); ctx.lineTo(f.x + wd, f.y); ctx.lineTo(f.x + wd * 0.7, f.y - 300); ctx.lineTo(f.x - wd * 0.7, f.y - 300); ctx.fill();
      ctx.globalAlpha = a * 0.8; ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.shadowColor = f.color; ctx.shadowBlur = 16; ctx.beginPath(); ctx.ellipse(f.x, f.y, wd * 1.3, wd * 0.36, 0, 0, 7); ctx.stroke();
      if (!f.rs) f.rs = Array.from({ length: 28 }, Math.random); ctx.fillStyle = '#fff';
      for (let i = 0; i < 14; i++) { const q = (p * 1.6 + f.rs[i]) % 1; ctx.globalAlpha = a * (1 - q); ctx.beginPath(); ctx.arc(f.x + (f.rs[i + 14] - 0.5) * 2 * wd, f.y - q * 250, 2.5, 0, 7); ctx.fill(); }
    } else if (f.type === 'cast') {
      /* a fishing line cast from (x1, y1) to (x2, y2): it flies out in a high arc with the hook at its end, pulls taut, and is drawn in (Tavi's Long Cast) */
      const fly = Math.min(1, p / 0.38), taut = p < 0.38 ? 0 : Math.min(1, (p - 0.38) / 0.12), fade = p > 0.82 ? (1 - p) / 0.18 : 1, dx = f.x2 - f.x1, dy = f.y2 - f.y1, k = ease(fly);
      const hx = f.x1 + dx * k, hy = f.y1 + dy * k - 150 * Math.sin(Math.PI * fly) * (1 - taut), cx = (f.x1 + hx) / 2, cy = (f.y1 + hy) / 2 - 120 * (1 - taut) + (taut >= 1 ? Math.sin(t / 22) * 4 * fade : 0);
      ctx.globalAlpha = fade; ctx.lineCap = 'round'; ctx.shadowColor = f.color; ctx.shadowBlur = 14; ctx.strokeStyle = f.color; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.quadraticCurveTo(cx, cy, hx, hy); ctx.stroke();
      ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.translate(hx, hy); ctx.rotate(Math.atan2(dy, dx) * k + 0.5); ctx.strokeStyle = '#fff'; ctx.shadowColor = f.color; ctx.shadowBlur = 16; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-16, -14); ctx.lineTo(0, 0); ctx.arc(-9, 6, 11, -0.6, 2.6); ctx.stroke();   // the hook
      if (taut > 0 && taut < 1) { ctx.globalAlpha = 1 - taut; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 10 + taut * 40, 0, 7); ctx.fill(); }
    } else if (f.type === 'rain') {
      /* rain falling on a stretch of the field (f.x: its middle, f.w: its width), with a pale rainbow standing over it */
      const a = Math.sin(Math.min(1, p * 4) * Math.PI / 2) * (p > 0.75 ? (1 - p) / 0.25 : 1), W = f.w || 300; if (!f.rs) f.rs = Array.from({ length: 96 }, Math.random);
      ctx.lineCap = 'round'; ctx.lineWidth = 5;
      ['#ff6a6a', '#ffb84a', '#ffe14a', '#7dff9a', '#58c8ff', '#b08cff'].forEach((c, i) => { ctx.globalAlpha = a * 0.3; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(f.x, 440, W * 0.6 - i * 5, Math.PI, Math.PI * 2); ctx.stroke(); });
      ctx.strokeStyle = f.color; ctx.lineWidth = 2.5; ctx.shadowColor = f.color; ctx.shadowBlur = 6;
      for (let i = 0; i < 48; i++) { const q = (p * 3 + f.rs[i]) % 1, x = f.x + (f.rs[i + 48] - 0.5) * W - q * 40, y = 70 + q * 400; ctx.globalAlpha = a * (0.35 + 0.65 * (1 - q)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 26); ctx.stroke(); }
    } else if (f.type === 'stars') {
      /* a burst of small star-shaped flames round a spot, like the flame of a lamp (f.n of them, out to f.r) (Wick's Forty Whys) */
      const n = f.n || 6, R = f.r || 60; if (!f.rs) f.rs = Array.from({ length: n * 2 }, Math.random); ctx.shadowColor = f.color; ctx.shadowBlur = 18;
      for (let i = 0; i < n; i++) {
        const an = f.rs[i] * 7, d = R * (0.2 + 0.8 * ease(p)) * (0.5 + f.rs[i + n]), s = (6 + 8 * f.rs[i + n]) * Math.sin(Math.min(1, p * 3) * Math.PI / 2) * (1 - p * 0.5);
        ctx.save(); ctx.translate(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d * 0.8); ctx.rotate(p * 3 + i); ctx.globalAlpha = 1 - p * p; ctx.fillStyle = i % 2 ? f.color : '#fff';
        ctx.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? s * 0.42 : s, a2 = j * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r); } ctx.closePath(); ctx.fill(); ctx.restore();
      }
    } else if (f.type === 'petals') {
      /* blossom: a flower of light opens on the spot, and petals fly out and fall (f.rise: they drift up, as around a hero who is healed) */
      const R = f.r || 150, n = f.n || 28, open = ease(p / 0.3); if (!f.rs) f.rs = Array.from({ length: n * 3 }, Math.random);
      ctx.globalAlpha = (1 - p) * 0.7; ctx.fillStyle = f.color; ctx.shadowColor = f.color; ctx.shadowBlur = 24;
      for (let i = 0; i < 6; i++) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(i * Math.PI / 3 + p * 0.8); ctx.beginPath(); ctx.ellipse(R * 0.3 * open, 0, R * 0.34 * open + 0.1, R * 0.14 * open + 0.1, 0, 0, 7); ctx.fill(); ctx.restore(); }
      ctx.shadowBlur = 6;
      for (let i = 0; i < n; i++) {
        const an = f.rs[i] * Math.PI * 2, d = R * (0.3 + 0.9 * f.rs[i + n]) * (1 - (1 - p) * (1 - p)), x = f.x + Math.cos(an) * d, y = f.y + Math.sin(an) * d * 0.6 + (f.rise ? -170 * p * f.rs[i + n * 2] : 150 * p * p * (0.4 + f.rs[i + n * 2]));
        ctx.save(); ctx.translate(x, y); ctx.rotate(an + p * 9 * (f.rs[i + n * 2] - 0.5)); ctx.globalAlpha = p < 0.7 ? 1 : (1 - p) / 0.3; ctx.fillStyle = i % 3 === 0 ? '#fff' : i % 3 === 1 ? '#ffb8dc' : f.color; ctx.beginPath(); ctx.ellipse(0, 0, 11, 5.5, 0, 0, 7); ctx.fill(); ctx.restore();
      }
    }
    ctx.restore();
  });
  if (t < flashEnd) { ctx.save(); ctx.globalAlpha = Math.min(0.7, (flashEnd - t) / 220); ctx.fillStyle = flashCol; ctx.fillRect(0, 0, 960, 540); ctx.restore(); }
  pops = pops.filter(q => t - q.t0 < 1300);
  pops.forEach(q => {
    const p = (t - q.t0) / 1300; ctx.save(); ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3; ctx.font = 'bold ' + q.size + 'px Verdana'; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.strokeText(q.text, q.x, q.y - p * 38); ctx.fillStyle = q.color; ctx.fillText(q.text, q.x, q.y - p * 38); ctx.restore();
  });
}
let in3D = null;                                                       // the fighters the 3D layer is drawing this frame, or null when it is off
function drawBattle(t) {
  const sx = t < shakeEnd ? rnd(-5, 5) : 0, sy = t < shakeEnd ? rnd(-5, 5) : 0, b3 = typeof Battle3D !== 'undefined' && Battle3D.ok ? Battle3D : null;
  if (b3 && b3.tok !== battleTok) b3.begin(BACKGROUNDS[B.bg], battleTok);
  in3D = b3 && b3.on ? b3.frame(units.map(u => { const p = pos(u, t), a = A(u);
    return { u, key: a.file.replace('_cut', ''), x: p.x, y: p.y, lean: p.lean, moving: p.moving, h: a.h, dead: u.hp <= 0, hit: t - u.hitT < 140, hero: u.hero, ally: !!u.ally, tint: !u.hero && u.tpl.tint, hover: !!a.hover, busy: busy && u === active && !u.hero,
      act: actOf(u, t), glow: u.charging > 0 ? u.tpl.special.color : u.shine && t < u.shine.end ? u.shine.color : null }; }), t < darkEnd ? Math.min(1, (darkEnd - t) / 300) : 0, sx, sy) : null;
  ctx.save(); ctx.translate(sx, sy);
  battleScene(t); [...units].sort((a, b) => a.y - b.y).forEach(u => sprite(u, t)); drawFx(t); ctx.restore();
}
function battleClick(x, y) {
  const f = alive(foes()).find(u => Math.abs(x - u.x) < A(u).h * 0.45 && y > topY(u) - 30 && y < u.y + 10);
  if (f) setTarget(f.id);
}
