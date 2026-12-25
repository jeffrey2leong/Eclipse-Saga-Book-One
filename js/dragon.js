/* Eclipse Saga: the dragon companion.
   An egg is found in the Heartwood. It hatches after a few fights, grows when it is fed materials, and takes its
   element from what it is fed most. From the day it hatches a hero can SUMMON it in battle: it fights beside the
   party for three turns of its own with a breath attack, then flies off. Once per battle.
   G.dragon is null until the egg is found, then { stage, fed, wins, food }: stage 0 egg, 1 hatchling, 2 young, 3 great. */
const DRAGON = {
  names: ['Dragon egg', 'Hatchling', 'Young dragon', 'Great dragon'], art: ['egg', 'dragon1', 'dragon2', 'dragon3'],
  hatchWins: 5, grow: [0, 0, 6, 18], breath: [0, 0.8, 1.4, 2.2], turns: 3, ki: 2,
  food: { ember: ['Fire', 1], scale: ['Fire', 2], shell: ['Water', 1], thorn: ['Wood', 1], branch: ['Wood', 2], core: ['Earth', 1], plate: ['Metal', 2], feather: ['Metal', 2], steel: ['Metal', 4], essence: ['', 3], sun: ['', 6] },
  lines: ['Under the roots behind the chest lay something that was not treasure: an egg, warm to the touch, its shell swirled with five colours.',
    'Lyra wrapped it in her cloak. Whatever it was, it was alive, and it was coming with them.',
    'That night the egg cracked. A small pearl-white dragon looked up at Kai, sneezed a single spark, and fell asleep on his boots.',
    'It will grow if it is fed, and what it eats will decide what it becomes.',
    'The dragon had grown. It no longer fitted on anyone\'s lap, and it had opinions.',
    'It spread its wings for the first time, and the whole camp went quiet. A great dragon stood where the hatchling had slept.']
};
Object.assign(ART, { egg: { file: 'egg_cut', h: 90, face: [0.5, 0.42, 0.62] }, dragon1: { file: 'dragon1_cut', h: 92, face: [0.3, 0.26, 0.42], hover: true },
  dragon2: { file: 'dragon2_cut', h: 132, face: [0.16, 0.2, 0.3], hover: true }, dragon3: { file: 'dragon3_cut', h: 172, face: [0.33, 0.2, 0.26], hover: true } });

const dragonLine = n => ({ w: '', t: DRAGON.lines[n], v: 'dragon_' + n });
/* What the dragon has learned on the ship in Books Two and Three (it comes here with a party that travels), 0 to 100. In battle its breath is stronger by
   half a per cent for each point (skill 100 = half as strong again), and from skill 40 it stays one more turn. */
const dragonSkill = d => (d ? Math.max(0, Math.min(100, Math.round(Number(d.skill) || 0))) : 0);
const dragonBreath = d => DRAGON.breath[d.stage] * (1 + dragonSkill(d) / 200);
const dragonTurns = d => DRAGON.turns + (dragonSkill(d) >= 40 ? 1 : 0);
function dragonEl(d) { let best = 'Water', top = 0; Object.keys(d.food || {}).forEach(e => { if (d.food[e] > top) { top = d.food[e]; best = e; } }); return best; }
/* the egg is found (called from the Heartwood dungeon chest); returns the lines to add to that scene */
function dragonFind() { if (G.dragon) return []; G.dragon = { stage: 0, fed: 0, wins: 0, food: {} }; return [Object.assign(dragonLine(0), { snd: 'save', cast: [{ k: 'egg', x: 480, y: 440, h: 170, from: 'fade' }], cam: [480, 330, 1.3, 2200] }), dragonLine(1)]; }
const dragonHatchDue = () => !!G && !!G.dragon && G.dragon.stage === 0 && G.dragon.wins >= DRAGON.hatchWins;
/* the hatching scene, then on to wherever the party was going */
function dragonHatch(then) {
  G.dragon.stage = 1; autosave();
  playLines([Object.assign(dragonLine(2), { fx: ['flash', 'glow'], snd: 'evolve', cast: [{ k: 'dragon1', x: 480, y: 440, h: 230, from: 'fade' }], cam: [480, 330, 1.3, 2400] }), dragonLine(3),
    { w: '', t: 'The dragon has hatched. Feed it materials from the Party screen to make it grow. In battle, SUMMON calls it to fight for three turns.' }], NODES[G.node].bg || 'forest', then);
}
function feedDragon(k) {
  const d = G.dragon, f = DRAGON.food[k]; if (!d || d.stage < 1 || !f || !(G.mats[k] > 0)) return;
  G.mats[k]--; d.fed += f[1]; if (f[0]) d.food[f[0]] = (d.food[f[0]] || 0) + f[1];
  const next = d.stage < 3 && d.fed >= DRAGON.grow[d.stage + 1];
  sound('heal'); autosave();
  if (!next) { showParty(); return; }
  d.stage++; autosave(); closeModal();
  playLines([Object.assign(dragonLine(d.stage === 2 ? 4 : 5), { fx: ['flash', 'glow'], snd: 'evolve', cast: [{ k: DRAGON.art[d.stage], x: 480, y: 450, h: d.stage === 2 ? 280 : 330, from: 'fade' }], cam: [480, 300, 1.2, 2400] }),
    { w: '', t: 'It is now a ' + DRAGON.names[d.stage] + ' of ' + dragonEl(d) + '. Its breath is much stronger.' }], screenBg === 'map' ? 'forest' : screenBg, () => { if (mode === 'story') showMap(); });
}
/* the dragon's part of the Party screen */
function dragonPartyHtml() {
  const d = G.dragon; if (!d) return '';
  const el = dragonEl(d), key = DRAGON.art[d.stage], foods = Object.keys(DRAGON.food).filter(k => G.mats[k] > 0);
  let info = d.stage === 0 ? 'Warm, and getting warmer. It will hatch after ' + Math.max(0, DRAGON.hatchWins - d.wins) + ' more fights won.'
    : 'Element: <b style="color:' + EL[el] + '">' + el + '</b> &nbsp; Breath power: ' + Math.round(dragonBreath(d) * 100) + '% of a spell &nbsp; Stays ' + dragonTurns(d) + ' turns<br>' +
      '<b>Dragon skill: ' + dragonSkill(d) + ' of 100</b> ' + bar(dragonSkill(d), 100, '#ffe14a') + ' The captain of the ship can teach it, in the lands of Book Two: skill makes its breath stronger' + (dragonSkill(d) >= 40 ? '.' : ', and from skill 40 it stays one more turn.') + '<br>' +
      (d.stage < 3 ? 'Growth ' + d.fed + ' of ' + DRAGON.grow[d.stage + 1] + ' to the next stage.' : 'Fully grown.') + ' What it eats most decides its element.';
  let h = '</table><h3>The dragon</h3><table class="list"><tr><td><div class="face" style="' + faceStyle(key, 72, 72) + '"></div></td><td><b>' + DRAGON.names[d.stage] + '</b><br><small>' + info + '</small></td></tr>';
  if (d.stage >= 1) h += '<tr class="sub"><td></td><td class="feed"><small>Feed it: </small>' + (foods.length ? foods.map(k => '<button class="inline" onclick="feedDragon(\'' + k + '\')">' + MATS[k] + ' x' + G.mats[k] + (DRAGON.food[k][0] ? ' <span style="color:' + EL[DRAGON.food[k][0]] + '">&#9679;</span>' : '') + '</button>').join('') : '<small>no materials to feed it. Monsters drop them.</small>') + '</td></tr>';
  return h;
}

/* ---------- in battle ---------- */
const dragonOut = () => units.find(u => u.ally && !u.act);       // not the companion of a hero's own story, who acts by themselves (u.act)
const canSummon = a => !!BS.dragon && BS.dragon.stage >= 1 && !B.summoned && a.ki >= DRAGON.ki && !dragonOut();
function doSummon() {
  const a = active; if (busy || !canSummon(a)) return;
  const d = BS.dragon, el = dragonEl(d), key = DRAGON.art[d.stage];
  a.ki -= DRAGON.ki; B.summoned = true;
  const u = { id: 'dragon', tid: key, name: DRAGON.names[d.stage], hero: false, ally: true, el, hp: 1, max: 1, atk: 0, spd: 11, tpl: {}, charging: 0, turns: 0, phase: 1, left: dragonTurns(d),
    x: 196, y: 236, st: {}, hitT: -9999, vanT: -9999, dash: null, guard: false, awake: 0 };
  u.next = a.next + 1; units.push(u);
  start(a.name + ' calls the dragon! It fights for ' + u.left + ' turns.', 'SUMMON', 'SUMMON: ' + u.name.toUpperCase());
  flash(EL[el], 300); sound('awaken'); pop('SUMMON', u.x, 110, EL[el], 30); addFx({ type: 'charge', u, color: EL[el], t0: now(), dur: 900 });
  later(1000, () => endTurn(0.6));
}
function dragonAct() {
  const d = active, fl = alive(foes()); if (ended) return; if (!fl.length) return finishBattle('win');
  const lead = units.find(u => u.id === 'kai') || heroes()[0], t = fl.slice().sort((p, q) => mult(d.el, q.el) - mult(d.el, p.el) || q.hp - p.hp)[0], m = mult(d.el, t.el);
  const total = TIERS[spellTier(lead.lvl)].pow * (lead.mag / 100) * dragonBreath(BS.dragon) * rnd(0.94, 1.06) * m, col = EL[d.el];
  d.left--; B.breath = Math.round(total);                             // the last breath, for the test tools
  chosen = d.el + ' BREATH on ' + t.name; showBanner(d.name, d.el.toUpperCase() + ' BREATH on ' + t.name); hint('The dragon breathes ' + d.el + ' on ' + t.name + '.'); renderMenu();
  darkEnd = now() + 1500; addFx({ type: 'megabeam', x1: d.x + 40, y1: d.y - A(d).h * 0.6, x2: t.x, y2: t.y - A(t).h * 0.5, w: 16 + BS.dragon.stage * 8, color: col, t0: now(), dur: 1100 });
  [0, 1, 2].forEach(i => later(420 + i * 220, () => { addFx({ type: 'blast', x: t.x + rnd(-30, 30), y: t.y - A(t).h * 0.4, r: 40 + BS.dragon.stage * 14, color: col, t0: now(), dur: 500 }); hit(t, total / 3, i === 2 ? tagOf(m) : '', col, 'magic'); }));
  later(1500, () => {
    if (d.left <= 0) { pop('The dragon flies off', d.x, 120, col, 20); units = units.filter(u => u !== d); }
    endTurn();
  });
}
