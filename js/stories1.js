/* Eclipse Saga, Book One: THE HERO STORIES. Lyra's chapter and Ren's chapter, and the evolution of every hero but Kai.
   One classic script. It ADDS to the tables of the engine; it changes nothing that is already there.
   Load it after js/relics.js and before js/game.js (the same place as a land file of Book Two).
   Every id of this book's chapters starts with ly_ (Lyra) or rn_ (Ren).

   The engine functions here start with st (the stories) or evo (the evolutions). */
/* ==================================================================================================================
   PART A: THE HERO STORIES ENGINE. THIS PART IS THE SAME IN ALL THREE BOOKS (js/stories1.js, js/b2/stories2.js, js/b3/stories3.js).
   Change it in one book and copy it to the others, as with js/travel.js. Part B, below it, is this book's own chapters.

   What it does
     1  EVO        each hero other than Kai evolves ONCE, at the end of their own chapter: a new look, a stronger
                   version of their own element, and a new finishing move. G.evo = { lyra: 1, ... }.
     2  solo       a SWITCH chapter is played as that hero alone (G.solo = { id, hero }): the party is not touched,
                   only the list of who fights changes. A hero who has gone ahead and not come back yet is in G.gone.
     3  chapters   a chapter is a list of steps: scene, fight, ask (a question), choose, evolve. G.chap[id] is the step
                   it has reached. It is shown on its own screen (mode 'chapter'), with one big button for the next step.
     4  fights     the monsters of a chapter are sized to the heroes who fight them, when the fight starts, so the same
                   chapter is fair for a party of level 6 and of level 40. A lost fight costs nothing and makes the
                   next try a little easier.

   WHERE THE ENGINE CALLS THIS FILE (every call is a single line). Each is written so that
   the game works unchanged while this file is not loaded:  typeof stX === 'function' && stX(...)
     data.js      statsFor()            return evoStats(state, m.id, st)
     equip.js     sheet()               the same, round its heroStats() call
     battle.js    teamOf()              const solo = stTeam(state); if (solo) return solo;   and leave out stOut(state, id)
                  startBattle()         the reserve leaves out stOut(BS, m.id);  if (cfg.ally) units.push(stAllyUnit(cfg.ally))
                  nextTurn()            an ally with its own act():  later(450, active.act || dragonAct)
                  grantXp()             skip stNoXp(state, m.id)
                  artKey()              evoArt(BS, u.id) in place of HEROES[u.id].art || u.id;  dragonOut() leaves a companion out
                  doMagic(), firestorm  total *= evoSpell(BS, a, el)
                  enemyAct(), fireSpecial()   m = evoWeak(BS, h, m)
                  doOverdrive()         name = evoOdName(BS, a.id);  const evoMs = evoOverdrive(a, t); if (evoMs) { later(evoMs > 1 ? evoMs : 2500, endTurn); return; }
                  renderMenu()          the FINISHER row shows evoOdName(BS, a.id)
     game.js      FLAGS                 ST_FLAGS are added
                  newState()            evo: {}, chap: {}, lost: {}, gone: {}
                  cleanState()          stClean(s, out) straight after out = newState()
                  showMap(), showTown() if (stResume()) return;      (a save made in the middle of a hero story)
                  enterNode()           if (stEnter(id, go)) return;  (a hero leaves, a hero comes back)
                  showParty()           the rows are stPartyList(); each row adds evoPartyHtml(m); the note stPartyNote()
                  partySwap()           refuses a hero who is stOut(G, id)
                  drawWorld()           mode 'chapter' and 'card' draw the standing heroes too; art is evoArt(G, id)
                  drawWorld()           a place of a chapter (stPlaceOn()) is drawn by the 3D town layer;  autosave() and saveTo() do nothing while G.noSave (tools/storytour.js)
     regions.js   sideEnter()           if (s.kind === 'story') return stShow(s.story);
     townwalk.js  townTalk()            if (stAt(id, pid, other)) return;   showTown(): the buttons of stTownButtons(id)
                  walking(), townClick()   a place of a chapter is walked in like a town: stPlaceOn(), stPlaceClick(hit, x, y)
     town3d.js    enter()               cfg.lead: the model of the one who walks (the hero of a switch chapter), cfg.leadName
     quests.js    showQuests()          h += stQuestHtml()
     travel.js    PACK gets 'evo'; packOf, stateWith and mergePacks keep the higher number; ways() is empty while G.solo
     cutscene.js  showLine()            the close-up is evoFace(speaker, key); a picture named by art: or cast: goes through evoHave()
                  showTheatre()         SCENE_NEXT and SCENE_PIECES in both books; the scenes of the chapters under "Hero stories"
     battle3d.js, town3d.js             the models of the evolved heroes (<hero>_evo_b.glb, <hero>_evo_walk.glb; evoWalk())
     tools/playtest.js   mode 'chapter' or 'card': stAuto();   a pick in a story: stPick(texts)
   ================================================================================================================== */

/* ---------- A1. the evolutions ---------- */
/* The same rules for all six. Numbers: HP +8%, attack +10%, magic +10% (one of Kai's four form steps is HP +8%,
   attack and magic +12%); spells of the hero's own element x1.2; a hit by the element that beats theirs is x1.25, not
   x1.5; the finishing move is 15% stronger than the old one and does one more thing. */
const EVO_STEP = { hp: 1.08, atk: 1.1, mag: 1.1, spell: 1.2, weak: 1.25, od: 1.15 };
const EVO = {
  lyra: { title: 'Lightkeeper', art: 'lyra_evo', od: 'Lighthouse Blaze', chapter: 'ly', book: 1,
    odText: 'Fire on every monster, and its light heals each standing hero by 15% of their HP.',
    look: 'Her red robe holds the light of the great lamp: a white and gold keeper\'s mantle, and a small lantern on her staff.' },
  ren: { title: 'Roadguard', art: 'ren_evo', od: 'Oath Lance', chapter: 'rn', book: 1,
    odText: 'One great dive that goes through armour and delays the monster. Then the whole party has Protect for 2 turns.',
    look: 'The white mantle of the road guard over his blue armour, and a small pennant on his spear.' },
  suri: { title: 'Wayfinder', art: 'suri_evo', od: 'Twelve Home', chapter: 'su', book: 2,
    odText: 'Twelve arrows, one for every cart, shared among the monsters. Flying monsters take them in full.',
    look: 'The caravan master\'s long coat, and a disc of gold glass that throws a path of light.' },
  vega: { title: 'Bloom Knight', art: 'vega_evo', od: 'Dawn Bloom', chapter: 'vg', book: 2,
    odText: 'One great cut. Then blossom closes his wounds: Vega gets back 20% of his HP.',
    look: 'The same black armour, with thin lines of green and silver, white blossom on one shoulder and a mantle the colour of leaves.' },
  tavi: { title: 'Raincaster', art: 'tavi_evo', od: 'Long Cast', chapter: 'ta', book: 3,
    odText: 'One great cast that hooks the monster and delays it. Then the rain comes down: every monster is slowed for 2 turns.',
    look: 'A cloud-fisher\'s long coat of storm silk, white on sea-blue, over her quilted jacket, and her grandfather\'s rainbow ribbon tied to her kite-hook.' },
  wick: { title: 'Lamplighter', art: 'wick_evo', od: 'Forty Whys', chapter: 'wk', book: 3,
    odText: 'Forty small flashes in the colour of its glass, and the monster is delayed. Then it stops to think: its defence is down for 2 turns.',
    look: 'The same dented brass, polished till it shines, a new cap with a small brass leaf, and a tall steady flame in the shape of a star.' }
};
/* pictures: the evolved battle pose, art/<hero>_evo_b_cut.png (also the standing figure in scenes, the face on the Party screen
   and in close-ups). The 3D model made from it is models/<hero>_evo_b.glb. The face boxes are the hero's own. */
Object.assign(ART, {
  lyra_evo: { file: 'lyra_evo_b_cut', h: 208, face: [0.5, 0.32, 0.24] },
  ren_evo: { file: 'ren_evo_b_cut', h: 250, face: [0.5, 0.335, 0.2] },
  suri_evo: { file: 'suri_evo_b_cut', h: 192, face: [0.525, 0.17, 0.25] },
  vega_evo: { file: 'vega_evo_b_cut', h: 215, face: [0.505, 0.225, 0.18] },
  tavi_evo: { file: 'tavi_evo_b_cut', h: 188, face: [0.47, 0.36, 0.22] },
  wick_evo: { file: 'wick_evo_b_cut', h: 130, face: [0.42, 0.48, 0.52] },
  /* the standing pose, art/<hero>_evo_walk_cut.png: the face in close-ups and on the Party screen, the figure outside battle */
  lyra_evo_stand: { file: 'lyra_evo_walk_cut', h: 200, face: [0.505, 0.135, 0.26] },
  ren_evo_stand: { file: 'ren_evo_walk_cut', h: 205, face: [0.475, 0.12, 0.2] },
  suri_evo_stand: { file: 'suri_evo_walk_cut', h: 192, face: [0.49, 0.11, 0.3] },
  vega_evo_stand: { file: 'vega_evo_walk_cut', h: 208, face: [0.47, 0.075, 0.26] },
  tavi_evo_stand: { file: 'tavi_evo_walk_cut', h: 168, face: [0.43, 0.135, 0.3] },
  wick_evo_stand: { file: 'wick_evo_walk_cut', h: 120, face: [0.48, 0.45, 0.6] }
});
const evoOn = (state, id) => !!(state && state.evo && EVO[id] && state.evo[id] >= 1);
function evoStats(state, id, st) {
  if (!evoOn(state, id)) return st;
  return Object.assign({}, st, { hp: Math.round(st.hp * EVO_STEP.hp), atk: st.atk * EVO_STEP.atk, mag: st.mag * EVO_STEP.mag });
}
/* the own element of a hero: Wick's is the colour of its glass, whatever it is */
const evoOwnEl = (state, a) => (a.id === 'wick' ? a.el || glassOf(state) : HEROES[a.id].el);
/* a spell of the hero's own element */
const evoSpell = (state, a, el) => (a && a.hero && evoOn(state, a.id) && evoOwnEl(state, a) === el ? EVO_STEP.spell : 1);
/* a hit on a hero by the element that beats theirs */
const evoWeak = (state, h, m) => (m > 1 && h && h.hero && evoOn(state, h.id) ? EVO_STEP.weak : m);
const evoOdName = (state, id) => (evoOn(state, id) ? EVO[id].od : HEROES[id].od);
/* the picture of a hero: the evolved one when it is painted, the hero's own until then */
function evoArt(state, id) {
  const base = HEROES[id].art || id;
  return evoOn(state, id) && typeof artPic === 'function' && artPic(EVO[id].art) ? EVO[id].art : base;
}
/* the standing picture of an evolved hero (outside battle: the Party screen, the figures on a road or in a chapter); the
   battle pose until it is there, the hero's own until that is there */
function evoStand(state, id) { const k = evoArt(state, id); return k === (EVO[id] || {}).art && ART[k + '_stand'] && artPic(k + '_stand') ? k + '_stand' : k; }
/* the close-up of a picture named by a scene (art: { Lyra: 'lyra_evo' }): the standing pose when it is there */
function evoClose(key) { const k = evoHave(key); return k === key && ART[k + '_stand'] && artPic(k + '_stand') ? k + '_stand' : k; }
/* a picture of an evolved hero that is missing: the hero's own picture stands in (a scene's cast and close-ups) */
function evoHave(key) { const id = Object.keys(EVO).find(h => EVO[h].art === key); return id && !artPic(key) ? HEROES[id].art || id : key; }
/* the face of a speaker in any scene of any book: once evolved, and once the new picture is painted, a hero speaks with the new face */
function evoFace(w, key) {
  const id = Object.keys(EVO).find(h => HEROES[h] && HEROES[h].name === w);
  return id && typeof G !== 'undefined' && G && evoOn(G, id) && artPic(EVO[id].art) ? evoClose(EVO[id].art) : key;
}
/* the walking model of an evolved hero in a town: models/<hero>_evo_walk.glb (js/town3d.js uses the hero's own model until it is made).
   In battle the model of an evolved hero is models/<hero>_evo_b.glb (js/battle3d.js). */
const evoWalk = (state, id) => (evoOn(state, id) ? id + '_evo_walk' : '');
/* one more line under a hero's name on the Party screen */
function evoPartyHtml(m) {
  const e = EVO[m.id]; if (!e) return '';
  if (m.id === 'wick' && evoOn(G, 'wick')) { const el = glassOf(G); return '<br><small class="gold">Evolved: ' + e.title + '</small><br><small>' + el + ' magic +20% (the colour of its glass). ' + weakTo(el) + ' hurts less. Finishing move: ' + e.od + '</small>'; }
  return evoOn(G, m.id) ? '<br><small class="gold">Evolved: ' + e.title + '</small><br><small>' + HEROES[m.id].el + ' magic +20%. ' + weakTo(HEROES[m.id].el) + ' hurts less. Finishing move: ' + e.od + '</small>'
    : '<br><small>Has a story of their own, not finished yet.</small>';
}
/* the finishing move of an evolved hero. Called from doOverdrive() after its opening lines. The answer is how long the move
   takes in milliseconds (the turn ends then), or false when the hero has not evolved.
   Each move is a small show of its own. The hero's model moves: u.pose is a move made on the spot ({ t0, dur, every, lift }: a new
   swing every `every` ms), u.dash a run to the monster. The hero shines in the colour of the move (u.shine). And the effect fits
   the name: the fx types rays, arrow, lance, shield, pillar, petals, cast, rain and stars are drawn in js/battle.js. */
function evoOverdrive(a, t) {
  if (!evoOn(BS, a.id)) return false;
  const k = EVO_STEP.od, t0 = now(), h = A(a).h, shine = (u, color, ms) => { u.shine = { color, end: now() + ms }; };
  let ms = 3000;
  if (a.id === 'lyra') {                                               // Lighthouse Blaze: she lifts the lamp-staff and its beam sweeps the field and burns every monster; then its light heals the party
    const col = '#ffd27a', lamp = { x: a.x - 16, y: a.y - h - 4 };
    a.pose = { t0: t0 + 150, dur: 2550, every: 850, lift: 12 }; shine(a, col, 2800);
    addFx({ type: 'rays', x: lamp.x, y: lamp.y, color: '#ffe9a8', turns: 2, t0: t0 + 250, dur: 2000 });
    alive(foes()).forEach(f => {
      const m = mult('Fire', f.el), total = a.mag * 2.6 * k * power(a) * m, fy = f.y - A(f).h * 0.45;
      for (let i = 0; i < 5; i++) later(700 + i * 220, () => {
        const last = i === 4;
        if (i % 2 === 0) addFx({ type: 'beam', x1: lamp.x, y1: lamp.y, x2: f.x, y2: fy, color: col, t0: now(), dur: last ? 420 : 300 });
        addFx({ type: 'blast', x: f.x + (last ? 0 : rnd(-40, 40)), y: last ? f.y : fy + rnd(-30, 30), r: last ? 125 : 40, color: col, t0: now() + 60, dur: last ? 800 : 380 });
        hit(f, total * (last ? 0.4 : 0.15), last ? tagOf(m) : '', '#ffd28a'); flash(last ? '#fff' : col, last ? 220 : 70);
      });
    });
    later(2000, () => {
      sound('heal');
      alive(heroes()).forEach(u => { const n = Math.round(u.max * 0.15); u.hp = Math.min(u.max, u.hp + n); pop('+' + n, u.x, topY(u) + 10, '#7dff9a', 22); shine(u, '#fff0b8', 800); addFx({ type: 'pillar', x: u.x, y: u.y, color: '#ffe9a8', t0: now(), dur: 900 }); });
      renderStatus();
    });
  } else if (a.id === 'suri') {                                        // Twelve Home: three draws of the bow send twelve arrows up, and they come down as rain, one by one
    const total = a.atk * 6.5 * k * power(a), col = '#ffd24a', bow = { x: a.x + 44, y: a.y - h * 0.62 }; ms = 3350;
    a.pose = { t0: t0 + 200, dur: 2400, every: 800 }; shine(a, col, 2700);
    for (let v = 0; v < 3; v++) later(480 + v * 800, () => { sound('kiball'); for (let j = 0; j < 4; j++) addFx({ type: 'arrow', x1: bow.x, y1: bow.y, x2: bow.x + 150 + j * 46 + v * 20, y2: -60, s: 1.4, color: col, t0: now() + j * 45, dur: 300 }); });
    for (let i = 0; i < 12; i++) later(770 + i * 145, () => {
      const list = alive(foes()); if (!list.length) return; const f = list[i % list.length], last = i === 11, x = f.x + rnd(-26, 26), y = f.y - A(f).h * rnd(0.3, 0.55);
      addFx({ type: 'arrow', x1: x - 170 - rnd(0, 40), y1: -50, x2: x, y2: y, s: 1.9, color: col, t0: now(), dur: 280 });
      later(280, () => {
        const g = f.hp > 0 ? f : alive(foes())[0]; if (!g) return;      // the monster fell while the arrow was in the air: it goes to the next one
        addFx({ type: 'blast', x: g === f ? x : g.x, y: last ? g.y : g === f ? y : g.y - A(g).h * 0.4, r: last ? 70 : 26, color: col, t0: now(), dur: last ? 500 : 280 });
        hit(g, total / 12, last ? 'TWELVE!' : '', col); if (last) flash('#fff', 260);
      });
    });
  } else if (a.id === 'vega') {                                        // Dawn Bloom: one run and one great cut that opens in blossom; then the blossom closes his wounds
    const total = a.atk * 6.5 * k * power(a), col = '#8fe89a', ty = t.y - A(t).h * 0.5; ms = 3100;
    shine(a, col, 900); later(350, () => { a.dash = { t0: now(), dur: 1500, tx: t.x - 140 }; });
    later(780, () => {
      addFx({ type: 'cut', x: t.x, y: ty, ang: -0.9, big: true, t0: now(), dur: 340 }); addFx({ type: 'blast', x: t.x, y: t.y, r: 140, color: col, t0: now(), dur: 1000 });
      addFx({ type: 'petals', x: t.x, y: ty, r: 170, n: 34, color: col, t0: now(), dur: 1300 });
      flash('#fff', 300); hit(t, total, 'BLOOM', col);
    });
    later(1900, () => {
      const n = Math.round(a.max * 0.2); if (a.hp <= 0) return;
      a.hp = Math.min(a.max, a.hp + n); pop('+' + n, a.x, topY(a) + 10, '#7dff9a', 24); sound('heal'); a.pose = { t0: now(), dur: 750, every: 750 }; shine(a, col, 1000);
      addFx({ type: 'pillar', x: a.x, y: a.y, color: col, t0: now(), dur: 1000 }); addFx({ type: 'petals', x: a.x, y: a.y - h * 0.45, r: 90, n: 22, rise: true, color: col, t0: now(), dur: 1100 }); renderStatus();
    });
  } else if (a.id === 'tavi') {                                        // Long Cast: the hook flies the whole way, hooks the monster and pulls; then the rain it pulled down slows every monster
    const total = a.atk * 6.5 * k * power(a), col = '#58c8ff', ty = t.y - A(t).h * 0.5, hand = { x: a.x + 40, y: a.y - h * 0.85 }; ms = 3200;
    a.pose = { t0: t0 + 150, dur: 900, every: 450, lift: 10 }; shine(a, col, 1300);
    later(600, () => { addFx({ type: 'cast', x1: hand.x, y1: hand.y, x2: t.x, y2: ty, color: col, t0: now(), dur: 1250 }); sound('cut', { big: true }); });   // the line flies out in a high arc, the hook lands, the line pulls taut
    later(1150, () => {
      addFx({ type: 'blast', x: t.x, y: t.y, r: 130, color: col, t0: now(), dur: 900 }); flash('#fff', 280);
      hit(t, total, 'HOOKED', col); t.next += 100 / speed(t) * 0.6; pop('TURN DELAYED', t.x, topY(t) - 44, '#bfe9ff', 16);
    });
    later(1950, () => {
      sound('heal'); pop('RAIN', 480, 150, col, 24);
      { const fs = alive(foes()); if (fs.length) addFx({ type: 'rain', x: fs.reduce((n, f) => n + f.x, 0) / fs.length, w: 360, color: col, t0: now(), dur: 1250 }); }   // the rain the cast pulled down, and a rainbow over it
      alive(foes()).forEach(f => { addStatus(f, 'slow', 2); });
      renderStatus();
    });
  } else if (a.id === 'wick') {                                        // Forty Whys: the lamp flashes again and again in the colour of its glass; then the monster stops to think
    const col = EL[a.el] || '#ffd24a', total = a.mag * 1.3 * 6.5 * k * power(a), ty = t.y - A(t).h * 0.5; ms = 3300;
    a.pose = { t0: t0 + 150, dur: 2200, every: 550, lift: 8 }; shine(a, col, 2500);
    addFx({ type: 'rays', x: a.x + 6, y: a.y - h * 0.55, color: col, turns: 1, t0: t0 + 250, dur: 2000 });   // the lamp's own light sweeps the field once, in the colour of its glass
    for (let i = 0; i < 8; i++) later(500 + i * 200, () => {
      const last = i === 7;
      addFx({ type: 'blast', x: t.x + (last ? 0 : rnd(-60, 60)), y: last ? t.y : ty + rnd(-50, 50), r: last ? 125 : 32, color: col, t0: now(), dur: last ? 800 : 320 });
      addFx({ type: 'stars', x: t.x + rnd(-50, 50), y: ty + rnd(-40, 40), n: last ? 12 : 4, r: last ? 150 : 60, color: col, t0: now(), dur: last ? 900 : 480 });   // small star-shaped flames: four at each of seven flashes and twelve at the last, forty in all
      if (i % 2 === 0) pop('WHY?', t.x + rnd(-70, 70), topY(t) + rnd(0, 60), col, 18);
      hit(t, total * (last ? 0.3 : 0.1), last ? 'FORTY WHYS' : '', col); if (last) flash('#fff', 260);
    });
    later(2350, () => {
      if (t.hp > 0) { addStatus(t, 'defDown', 2); t.next += 100 / speed(t) * 0.6; pop('IT STOPS TO THINK', t.x, topY(t) - 44, '#ffe9a8', 16); }
      renderStatus();
    });
  } else {                                                             // Ren, Oath Lance: one run and one thrust that goes through the monster; then he raises the spear, and a shield of light stands before every hero
    const total = a.atk * 6.5 * k * power(a), col = '#e8f0ff', ty = t.y - A(t).h * 0.5;
    shine(a, '#9adfff', 900); later(350, () => { a.dash = { t0: now(), dur: 1500, tx: t.x - 150 }; });
    later(780, () => {
      addFx({ type: 'lance', x1: t.x - 120, y1: ty, x2: Math.min(1010, t.x + 300), y2: ty, color: col, t0: now(), dur: 620 }); sound('cut', { big: true });
      addFx({ type: 'blast', x: t.x, y: t.y, r: 140, color: col, t0: now() + 60, dur: 1000 });
      flash('#fff', 300); hit(t, total, 'PIERCE', col); t.next += 100 / speed(t) * 0.6; pop('TURN DELAYED', t.x, topY(t) - 44, '#bfe9ff', 16);
    });
    later(1900, () => {
      sound('guard'); a.pose = { t0: now(), dur: 750, every: 750 };
      alive(heroes()).forEach(u => { addStatus(u, 'protect', 2, u !== a); shine(u, '#9adfff', 1000); addFx({ type: 'shield', u, color: '#9adfff', t0: now(), dur: 1000 }); });
      renderStatus();
    });
  }
  darkEnd = t0 + ms - 100;
  return ms;
}

/* ---------- A2. who fights: a hero alone, a hero who is away, a companion ---------- */
const stTeam = state => (state && state.solo && HEROES[state.solo.hero] && state.party.some(m => m.id === state.solo.hero) ? [state.solo.hero] : null);
/* true for a hero who takes no part in fights now: everyone but the hero of a solo story; or a hero who has gone ahead */
const stOut = (state, id) => !!state && (state.solo ? id !== state.solo.hero : !!(state.gone && state.gone[id]));
/* in a solo story only its hero gains XP (a hero who is away keeps pace with the party, so comes back at its level) */
const stNoXp = (state, id) => !!(state && state.solo && id !== state.solo.hero);
/* a companion of a solo story: stands beside the hero, cannot be hurt, and acts by itself (like the summoned dragon) */
function stAllyUnit(spec) {
  return { id: spec.key, tid: spec.art, name: spec.name, hero: false, ally: true, el: spec.el, hp: 1, max: 1, atk: 0, spd: spec.spd || 10, tpl: {}, charging: 0, turns: 0, phase: 1,
    x: spec.x || 196, y: spec.y || 318, st: {}, hitT: -9999, vanT: -9999, dash: null, guard: false, awake: 0, spec, act: stAllyAct };
}
function stAllyAct() {
  const c = active, list = alive(foes()); if (ended) return; if (!list.length) return finishBattle('win');
  const s = c.spec, hero = alive(heroes())[0]; c.turns++;
  if (hero && s.heal && c.turns % (s.every || 3) === 0 && hero.hp < hero.max * 0.8) {
    const n = Math.round(hero.max * s.heal); hero.hp = Math.min(hero.max, hero.hp + n);
    chosen = s.moves[1]; showBanner(c.name, s.moves[1]); hint(c.name + ' ' + s.moves[1] + '.'); renderMenu(); sound('heal');
    pop('+' + n, hero.x, topY(hero) + 10, '#7dff9a', 24); addFx({ type: 'charge', u: hero, color: '#7dff9a', t0: now(), dur: 700 }); renderStatus();
    return later(1000, () => endTurn());
  }
  const t = list.slice().sort((p, q) => p.hp - q.hp)[0], total = (hero ? hero.atk : 100) * 1.3 * s.hit * rnd(0.92, 1.08);
  chosen = s.moves[0]; showBanner(c.name, s.moves[0]); hint(c.name + ' ' + s.moves[0] + '.'); renderMenu();
  addFx({ type: 'kiball', x1: c.x + 40, y1: c.y - A(c).h * 0.6, x2: t.x, y2: t.y - A(t).h * 0.5, color: '#ffe9a8', t0: now(), dur: 260 });
  later(280, () => { addFx({ type: 'blast', x: t.x, y: t.y - A(t).h * 0.4, r: 34, color: '#ffe9a8', t0: now(), dur: 300 }); hit(t, total, '', '#ffe9a8'); });
  later(1100, () => endTurn());
}

/* ---------- A3. chapters ---------- */
const STORIES = {};                    // the chapters of this book, by id ('ly', 'rn', 'su', 'vg')
const ST_Q = {};                       // their questions, by key:  { q, a: [right, wrong, wrong, wrong], why }
const ST_QUIZ = [];                    // the same questions as a list (the robot playtest finds the right answer here)
const ST_FLAGS = [];                   // story flags kept in a save
const ST_VOICED = true;              // set to true when tools/voice_batch.py has spoken the lines (<scene>_<line>.ogg)
let stNow = '', stCardThen = null, stWalk = null; const stSeen = {};
/* the voice file of a line that is not in a scene (see tools/export_lines.js): <chapter>_offer_0 the townsperson's offer,
   <question>_q_0 the question and _1 its lesson, <question>_a_<n> answer n, <chapter>_choose_0 the question of a choice */
const stV = file => (ST_VOICED ? { v: file } : {});
/* a scene of a chapter watched from the title screen (Story scenes) is spoken too: js/cutscene.js asks this */
const stVoicedScene = id => ST_VOICED && !!SCENES[id] && !SCENES[id].from && Object.keys(STORIES).some(k => id.indexOf(k + '_') === 0);
/* a chapter may have other words for a game that is already past the place where the hero would come back (startSceneLate ...) */
const stLate = (ch, k) => (ch.ret && ch.ret.late && ch.ret.late() && ch[k + 'Late']) || ch[k];
function stAdd(ch) {
  STORIES[ch.id] = ch;
  [ch.id + '_open', ch.id + '_done'].concat(ch.mode === 'switch' ? [ch.id + '_back'] : [], ch.spot ? ['side_' + ch.spot] : []).forEach(f => { if (!ST_FLAGS.includes(f)) ST_FLAGS.push(f); });
  Object.keys(ch.questions || {}).forEach(k => { ST_Q[k] = ch.questions[k]; ST_QUIZ.push(ch.questions[k]); });
  if (typeof FLAGS !== 'undefined') ST_FLAGS.forEach(f => { if (!FLAGS.includes(f)) FLAGS.push(f); });     // when game.js is loaded first
}
/* the save fields of the hero stories, made if they are not there (an older save) */
function stState(g) { g = g || G; ['evo', 'chap', 'lost', 'gone'].forEach(k => { if (!g[k] || typeof g[k] !== 'object') g[k] = {}; }); return g; }
/* cleanState: the fields are rebuilt one value at a time, like the rest of a save */
function stClean(s, out) {
  const n = (v, hi) => Math.max(0, Math.min(hi, Math.round(Number(v) || 0))), ids = Array.isArray(s.party) ? s.party.map(m => m && m.id) : [];
  out.evo = {}; out.chap = {}; out.lost = {}; out.gone = {};
  Object.keys(EVO).forEach(id => { if (s.evo && n(s.evo[id], 9) >= 1) out.evo[id] = 1; });
  Object.keys(STORIES).forEach(id => { const c = n(s.chap && s.chap[id], STORIES[id].steps.length), l = n(s.lost && s.lost[id], 9); if (c) out.chap[id] = c; if (l) out.lost[id] = l; });
  Object.keys(HEROES).forEach(id => { if (id !== 'kai' && s.gone && s.gone[id] && ids.includes(id)) out.gone[id] = true; });
  const so = s.solo; if (so && typeof so === 'object' && STORIES[so.id] && STORIES[so.id].hero === so.hero && ids.includes(so.hero) && s.flags && s.flags[so.id + '_open'] && !s.flags[so.id + '_done']) out.solo = { id: so.id, hero: so.hero };
  return out;
}
const stHas = id => !!G && G.party.some(m => m.id === id) && !stOut(G, id);
const stName = id => HEROES[id].name;
const stLvl = () => teamOf(G).reduce((n, id) => Math.max(n, G.party.find(m => m.id === id).lvl), 1);
/* the lines of a scene as they are played now: a line with has: 'ren' is said only when Ren is with the party */
function stLines(id) {
  const sc = SCENES[id], src = sc.from && SCENES[sc.from];           // from: a scene that is another one with a few lines changed: the lines that are the same share its voice files
  return sc.lines.map((l, i) => Object.assign(ST_VOICED ? { v: (src && src.lines[i] && src.lines[i].t === l.t ? sc.from : id) + '_' + i } : {}, l)).filter(l => !l.has || stHas(l.has));
}
function stPlay(id, then) { playLines(stLines(id), SCENES[id].bg, then); }
/* a title card: "Meanwhile, Ren...", "Back with Kai" */
function stCard(title, text, bg, then) {
  stPlaceNow = null; setMode('card'); if (bg) screenBg = bg; closeModal(); stCardThen = then; sound('save');
  $('screen').innerHTML = '<div class="win" style="left:180px;top:170px;width:600px;padding:22px 24px;text-align:center;border-color:#ffe14a"><h2 style="font-size:30px;margin:0 0 12px">' + esc(title) + '</h2>' +
    '<p style="font-size:17px;line-height:1.45">' + esc(text) + '</p><p><button id="stCardBtn" class="inline primary" onclick="stCardGo()">Go on</button></p></div>';
}
function stCardGo() { const then = stCardThen; stCardThen = null; sound('click'); if (then) then(); }

/* --- starting a chapter --- */
const stCanStart = ch => !G.flags[ch.id + '_open'] && !G.solo && G.party.some(m => m.id === ch.hero) && !stOut(G, ch.hero) && !!ch.opens();
/* a townsperson who starts a chapter (townTalk asks this before the person's usual role). other = what the person does otherwise */
function stAt(town, pid, other) {
  if (!G) return false; stState();
  const ch = Object.keys(STORIES).map(k => STORIES[k]).find(c => c.start && c.start.town === town && c.start.person === pid && stCanStart(c)); if (!ch) return false;
  const person = TOWN_WALK[town].people.find(p => p.id === pid);
  townSay(town, [Object.assign(stV(ch.id + '_offer_0'), { w: person.speaker, t: ch.start.offer, pick: [{ t: ch.start.yes, go: () => stBegin(ch.id) }, { t: 'Not now', go: other }] })], null, person);
  return true;
}
/* the same, for a town shown as a menu: buttons for panel() */
function stTownButtons(town) {
  if (!G) return []; stState();
  return Object.keys(STORIES).map(k => STORIES[k]).filter(c => c.start && c.start.town === town && stCanStart(c)).map(c => [esc(c.start.button), 'stBegin(\'' + c.id + '\')']);
}
function stBegin(id) {
  const ch = STORIES[id]; stState(); if (!ch || !stCanStart(ch)) return;
  if (typeof Town3D !== 'undefined' && Town3D.ok && Town3D.leave) Town3D.leave();
  stPlay(stLate(ch, 'startScene'), () => {
    G.flags[id + '_open'] = true; G.chap[id] = 0;
    if (ch.mode !== 'switch') { autosave(); showMap(); toast('New story: ' + ch.name + '. Look for ' + SIDE[ch.spot].name + ' on the map.'); return; }
    G.solo = { id, hero: ch.hero }; const m = G.party.find(p => p.id === ch.hero), st = statsFor(G, m); m.hp = st.hp; m.mp = st.mp; autosave();
    stCard('Meanwhile, ' + stName(ch.hero) + '...', 'For a while you play as ' + stName(ch.hero) + '. ' + stLate(ch, 'meanwhile') + ' Everything the party has is safe, and the game comes back to Kai when this story is told.', ch.bg, () => stShow(id));
  });
}
/* a place is being entered: does a hero leave here, or come back here?  true = this file has taken over; go() enters the place */
function stEnter(place, go) {
  if (!G) return false; stState(); if (G.solo && stResume()) return true;
  const list = Object.keys(STORIES).map(k => STORIES[k]);
  const back = list.find(c => c.ret && G.flags[c.id + '_done'] && !G.flags[c.id + '_back'] && (c.ret.now() || c.ret.at(place)));
  if (back) { stReturn(back.id, go); return true; }
  const off = list.find(c => c.leaveAt && c.leaveAt(place) && stCanStart(c) && G.party.filter(m => m.id !== c.hero && !stOut(G, m.id)).length >= 3);
  if (off) { stBegin(off.id); return true; }
  return false;
}
/* a game is shown again (loaded, or the page opened): go back into a hero story that was not finished */
function stResume() {
  if (!G) return false; stState();
  if (G.solo && !(STORIES[G.solo.id] && G.flags[G.solo.id + '_open'] && !G.flags[G.solo.id + '_done'])) delete G.solo;      // not a story that is being told: back to Kai
  if (G.solo) { stShow(G.solo.id); return true; }
  const back = Object.keys(STORIES).map(k => STORIES[k]).find(c => c.ret && G.flags[c.id + '_done'] && !G.flags[c.id + '_back'] && c.ret.now());
  if (back) { stReturn(back.id, showMap); return true; }
  return false;
}

/* --- the chapter screen --- */
function stBar(ch) {
  return '<div class="win topbar"><b>' + esc(stName(ch.hero)) + '\'s story</b><span>' + esc(ch.name) + '</span><span class="gold">' + G.gil + ' Sol</span>' +
    '<span class="right"><button class="inline" onclick="showParty()">Party</button><button class="inline" onclick="showSaves()">Save</button><button class="inline sndBtn" onclick="setSound(!soundOn)">SOUND: ' + (soundOn ? 'ON' : 'OFF') + '</button><button class="inline" onclick="showHelp()">Help</button><button class="inline" onclick="toTitle()">Title</button></span></div>';
}
function stShow(id) {
  const ch = STORIES[id]; stState(); if (!ch || !G.flags[id + '_open']) return showMap();
  if (G.flags[id + '_done']) { showMap(); toast('This story is told. ' + stName(ch.hero) + ' is ' + (evoOn(G, ch.hero) ? 'the ' + EVO[ch.hero].title + ' now.' : 'back.')); return; }
  const i = G.chap[id] || 0, step = ch.steps[i]; if (!step) return stFinish(id);
  if (ch.mode !== 'switch' && !teamOf(G).includes(ch.hero) && stHas(ch.hero)) { const t = teamOf(G), out = t.find(k => k !== 'kai') || t[0]; G.team = t.map(k => (k === out ? ch.hero : k)); }   // it is this hero's own story: they fight in it
  stNow = id; setMode('chapter'); screenBg = step.bg || ch.bg; closeModal(); autosave();
  if (stWalkable(ch, step)) return stShowPlace(ch, i, step);            // a place to walk in: click the thing or the person of this part
  const walk = !!(ch.places && step.place && ch.places[step.place] && step.at) && !!window.Town3D && Town3D.ok; stPlaceNow = null;
  const solo = ch.mode === 'switch', lost = G.lost[id] || 0;
  const sub = '<b>Next:</b> ' + esc(step.goal) + '<br><small>Part ' + (i + 1) + ' of ' + ch.steps.length + '.' + (solo ? ' You are playing as ' + esc(stName(ch.hero)) + '. Kai and the others are waiting.' : G.party.length > 3 ? ' ' + esc(stName(ch.hero)) + ' fights in this story.' : '') +
    (step.kind === 'fight' && lost ? ' The monsters are a little weaker after a lost fight.' : '') + '</small>';
  $('screen').innerHTML = stBar(ch) + panel(ch.name, sub, [[esc(step.label), 'stGo()', 'primary'], ['Rest by the fire (free)', 'stRest()'], ['Party and items', 'showParty()'], ['Save', 'showSaves()'],
    walk ? ['Walk around', 'stShow(stNow)'] : null, solo ? null : ['Back to the map', 'showMap()']]);
}
function stRest() { fullHeal(); sound('heal'); autosave(); toast('A rest by the fire. HP and MP restored.'); }
function stNext(id) { stState(); G.chap[id] = (G.chap[id] || 0) + 1; autosave(); stShow(id); }
/* the big button: the heroes walk on across the picture (drawWorld asks stWalkX), then the step the chapter has reached is played */
const ST_WALK_MS = 1000;
function stGo() {
  if (mode !== 'chapter' || stWalk || !STORIES[stNow]) return;
  stWalk = { t0: now() }; sound('step'); const scr = $('screen'), b = scr && scr.querySelector ? scr.querySelector('.side button.primary') : null; if (b) b.disabled = true;
  setTimeout(() => { stWalk = null; if (mode === 'chapter') stDo(); }, ST_WALK_MS);
}
/* how far the standing heroes have walked (pixels to the right), and how high they bob */
function stWalkX(t) { if (!stWalk || mode !== 'chapter') return [0, 0]; const p = Math.min(1, (t - stWalk.t0) / ST_WALK_MS); return [p * 230, Math.abs(Math.sin(p * 14)) * 6]; }
function stDo() {
  const id = stNow, ch = STORIES[id]; if (!ch || mode !== 'chapter') return; stState();
  const i = G.chap[id] || 0, step = ch.steps[i], back = () => stShow(id), next = () => stNext(id); if (!step) return stFinish(id);
  if (step.kind === 'scene') return stPlay(step.scene, next);
  if (step.kind === 'fight') { const key = id + i; if (step.pre && !stSeen[key]) { stSeen[key] = true; return stPlay(step.pre, () => stFight(ch, step, next, back)); } return stFight(ch, step, next, back); }
  if (step.kind === 'ask') return stAsk(ch, step, next, back);
  if (step.kind === 'choose') return stChoose(ch, step, next, back);
  if (step.kind === 'evolve') return stEvolve(ch, step, next);
}
/* the robot playtest (local only) presses on: the card button, or the big button of the chapter screen */
function stAuto() { if (!TEST_LOCAL) return; if (mode === 'card') return stCardGo(); if (mode === 'chapter') { if (stWalk || (stPlaceNow && stPlaceNow.going)) return; if (G.party.some(m => !stOut(G, m.id) && m.hp < statsFor(G, m).hp * 0.7)) stRest(); if (stPlaceNow) stDo(); else stGo(); } }
/* which of the replies on screen is the right one (a question of a hero story, or the reply that moves a choice on); -1 = not ours.
   For the test tools (local only). */
function stPick(texts) {
  if (!TEST_LOCAL) return -1;
  const q = ST_QUIZ.find(x => x.a.every(a => texts.includes(a))); if (q) return texts.indexOf(q.a[0]);
  let k = -1; Object.keys(STORIES).forEach(id => STORIES[id].steps.forEach(s => { if (s.kind === 'choose' && s.options.every(o => texts.includes(o.t))) k = texts.indexOf(s.options.find(o => o.ok).t); }));
  return k;
}

/* --- fights: the monsters are sized to the heroes who fight --- */
/* what one hero of the team does with one action (the better of ATTACK and a spell), how much damage one can take, the top level */
function stRef() {
  const ms = teamOf(G).map(id => G.party.find(m => m.id === id)); let dmg = 0, hp = 0, lvl = 1;
  ms.forEach(m => { const st = statsFor(G, m); dmg += Math.max(st.atk * 1.3, TIERS[spellTier(m.lvl)].pow * st.mag / 100); hp += st.hp / st.guard; lvl = Math.max(lvl, m.lvl); });
  return { dmg: dmg / ms.length, hp: hp / ms.length, lvl };
}
/* scale: { hp: how many such actions it takes, atk: the share of a hero's HP one hit removes, sp: the same for its
   special attack, xp: a share of the XP of one level, gil: Sol for each level }. ease: 15% weaker for each lost fight, down to 55%. */
const stEase = id => Math.max(0.55, Math.pow(0.85, (G.lost && G.lost[id]) || 0));
function stScale(foeIds, id) {
  const r = stRef(), ease = stEase(id);
  foeIds.forEach(k => {
    const e = ENEMIES[k], s = e.scale; if (!s) return;
    e.hp = Math.max(50, Math.round(s.hp * r.dmg * ease)); e.atk = Math.max(5, Math.round(s.atk * r.hp * ease));
    e.xp = Math.round((s.xp || 0) * xpNeed(r.lvl)); e.gil = Math.round((s.gil || 0) * r.lvl);
    if (e.special && s.sp) e.special.power = Math.round(s.sp * r.hp * ease);
  });
  return r;
}
/* the bag as it was when the fight began (battleSnap, js/battle.js) */
function stGiveBack() { try { const o = JSON.parse(battleSnap); if (o && o.items) Object.keys(G.items).forEach(k => { G.items[k] = Math.max(G.items[k], Math.round(Number(o.items[k]) || 0)); }); } catch (e) { /* nothing to give back */ } }
function stFight(ch, step, next, back) {
  if (teamOf(G).every(k => G.party.find(m => m.id === k).hp < 1)) fullHeal();
  stScale(step.foes, ch.id); const solo = ch.mode === 'switch', who = solo ? stName(ch.hero) : 'The party';
  startBattle({ foes: step.foes, bg: step.bg || ch.bg, state: G, boss: !!step.boss, canRun: true, ally: step.ally ? ch.ally : null, story: ch.id,
    fall: () => who + ' is carried back to the fire, and nothing is lost. Rest, and try again: the monsters will be a little weaker.',
    onLose: () => { G.lost[ch.id] = Math.min(9, (G.lost[ch.id] || 0) + 1); stGiveBack(); fullHeal(); autosave(); back(); },
    onRun: back,
    onWin: () => { autosave(); if (step.post) stPlay(step.post, next); else next(); } });
  if (solo) B.summoned = true;                                         // the dragon stays with Kai: this road is the hero's own
}
/* --- a question that decides something in the story. A wrong answer costs nothing: it is asked again. --- */
function stAsk(ch, step, next, back) {
  const x = ST_Q[step.q], order = [0, 1, 2, 3].sort(() => Math.random() - 0.5), by = step.by || 'Kai', bg = SCENES[step.scene].bg;
  const pick = order.map(n => ({ t: x.a[n], go: () => {
    const said = Object.assign(stV(step.q + '_a_' + n), { w: by, t: x.a[n] });
    if (n !== 0) return playLines([said].concat(stLines(step.wrong)), bg, () => stAsk(ch, step, next, back));
    const pay = 30 * stLvl(); G.gil += pay; sound('buy');
    playLines([said].concat(stLines(step.right), [Object.assign(stV(step.q + '_q_1'), { w: '', t: x.why }), { w: '', t: 'Right answer. Received: ' + pay + ' Sol.' }]), bg, next);
  } }));
  playLines(stLines(step.scene).concat([Object.assign(stV(step.q + '_q_0'), { w: step.who, t: x.q, pick })]), bg, back);          // a skipped question is not answered: it is asked again
}
/* --- a choice that is not a question: every reply has its own short scene; the one marked ok moves the story on --- */
function stChoose(ch, step, next, back) {
  const bg = SCENES[step.scene].bg, ask = short => playLines((short ? [] : stLines(step.scene)).concat([Object.assign(stV(ch.id + '_choose_0'), { w: step.who, t: step.ask, pick: step.options.map(o => ({ t: o.t, go: () => stPlay(o.scene, o.ok ? next : () => ask(true)) })) })]), bg, back);
  ask(false);
}
/* --- the evolution: always shown, in a full scene with the new look --- */
function stEvolve(ch, step, next) {
  const m = G.party.find(p => p.id === ch.hero), before = statsFor(G, m);
  G.evo[ch.hero] = 1; const st = statsFor(G, m); m.hp = Math.max(1, m.hp) + st.hp - before.hp; fullHeal(); autosave();
  if (typeof artPic === 'function') { artPic(EVO[ch.hero].art); if (ART[EVO[ch.hero].art + '_stand']) artPic(EVO[ch.hero].art + '_stand'); }
  const lines = stLines(step.scene), nm = stName(ch.hero);
  if (lines.length) lines[0] = Object.assign({}, lines[0], { art: Object.assign({ [nm]: PORTRAITS[nm] || HEROES[ch.hero].art || ch.hero }, lines[0].art) });
  playLines(lines, SCENES[step.scene].bg, () => { next(); toast(stName(ch.hero) + ' evolved: ' + EVO[ch.hero].title + '. New finishing move: ' + EVO[ch.hero].od + '.'); });
}
/* --- the end of a chapter --- */
function stReward(ch) {
  const r = Object.assign({}, ch.reward, { gil: Math.round((ch.reward.gilPerLevel || 0) * Math.max(1, G.party.find(m => m.id === ch.hero).lvl)) }); delete r.gilPerLevel;
  return giveReward(r);
}
function stFinish(id) {
  const ch = STORIES[id]; stState(); if (G.flags[id + '_done']) return showMap();
  G.flags[id + '_done'] = true; if (ch.spot) G.flags['side_' + ch.spot] = true; delete G.lost[id];
  const got = stReward(ch); sound('evolve');
  if (ch.mode !== 'switch') { autosave(); return playLines(stLines(ch.endScene).concat([{ w: '', t: 'Story complete: ' + ch.name + '. Received: ' + got + '.' }]), SCENES[ch.endScene].bg, showMap); }
  /* a switch chapter: back to Kai. The hero has gone ahead and comes back when the party needs them (or at once: ret.now). */
  delete G.solo; G.gone[ch.hero] = true; autosave();
  stCard('Back with Kai', stName(ch.hero) + '\'s story is told: ' + stName(ch.hero) + ' is the ' + EVO[ch.hero].title + ' now, and keeps everything earned on the way (' + got + '). ' + stLate(ch, 'backText'), NODES[G.node].bg,
    () => { if (ch.ret.now()) stReturn(id, showMap); else { showMap(); toast(stName(ch.hero) + ' will be back when the party needs ' + ch.them + '.'); } });
}
/* the hero comes back, in the new look the player has already seen them earn: a scene, one fight with the finishing move ready, a scene */
function stReturn(id, go) {
  const ch = STORIES[id], r = ch.ret, late = !!(r.late && r.late()), scene = late && r.lateScene ? r.lateScene : r.scene; stState();
  const fight = () => {
    delete G.gone[ch.hero];
    const m = G.party.find(p => p.id === ch.hero), st = statsFor(G, m), others = teamOf(G).filter(k => k !== ch.hero && k !== 'kai');
    m.hp = st.hp; m.mp = st.mp; m.od = 100; G.team = ['kai', ch.hero].concat(others).slice(0, 3);
    stScale(r.foes, id);
    startBattle({ foes: r.foes, bg: SCENES[scene].bg, state: G, canRun: false, story: id,
      fall: () => 'The party falls back, and nothing is lost. They try again at once: the monsters are a little weaker.',
      onLose: () => { G.lost[id] = Math.min(9, (G.lost[id] || 0) + 1); stGiveBack(); fullHeal(); fight(); },
      onWin: () => { G.flags[id + '_back'] = true; delete G.lost[id]; autosave(); stPlay(late && r.lateAfter ? r.lateAfter : r.after, () => { go(); toast(stName(ch.hero) + ' is back with the party.'); }); } });
  };
  stPlay(scene, fight);
}

/* ---------- A4. places you can walk in ---------- */
/* A chapter can give each of its parts a place: a painted background with a walk area, the people who stand there, and the
   thing or the person to click to begin the part (step.place, step.at). It is shown with the town-walk engine (js/town3d.js,
   js/townwalk.js): in a switch chapter the hero of the chapter is the one who walks; in a chapter played with the party Kai
   walks and the others follow. Without 3D, or from "Menu", the same part is shown as the list with one big button. */
const ST_WALK_AREA = { farY: 352, nearY: 522, farH: 118, nearH: 240, farX: [70, 890], nearX: [50, 910] };
let stPlaceNow = null, stPlaceTok = 0;                                 // the place on screen: { id, i, people, who, x, y }
const stPlaceOn = () => mode === 'chapter' && !!stPlaceNow;
const stWalkable = (ch, step) => !!(ch.places && step && step.place && ch.places[step.place] && step.at) && typeof window !== 'undefined' && !!window.Town3D && Town3D.ok && !window.stMenuOnce;
const stPeopleAt = (ch, i, key) => Object.keys(ch.people || {}).map(k => Object.assign({ id: k }, ch.people[k])).filter(p => p.place === key && i >= (p.from || 0) && i <= (p.to == null ? 99 : p.to));
function stShowPlace(ch, i, step) {
  const pl = ch.places[step.place], solo = ch.mode === 'switch', people = stPeopleAt(ch, i, step.place), walkAs = {}, team = teamOf(G), lead = solo ? ch.hero : team.includes('kai') ? 'kai' : team[0];
  team.forEach(k => { if (evoWalk(G, k)) walkAs[k] = evoWalk(G, k); });
  Town3D.enter({ town: 'st_' + ch.id + '_' + step.place, lead: lead === 'kai' ? null : [walkAs[lead], lead + '_walk', HEROES[lead].art || lead].filter(Boolean), leadName: stName(lead), party: team.filter(k => k !== lead), walkAs,
    bg: 'art/' + BACKGROUNDS[pl.bg] + '.png', walk: pl.walk || ST_WALK_AREA, start: pl.start || [300, 486],
    people: people.map(p => ({ id: p.id, name: p.name, file: 'art/' + ART[p.art].file + '.png', model: 'models/' + p.art + '.glb', speaker: p.speaker, x: p.x, y: p.y, rel: p.rel, flip: p.flip })) });
  Town3D.unfocus(); Town3D.blur(false); Town3D.say(false); Town3D.speaker(''); Town3D.with(null);
  const who = typeof step.at === 'string' ? people.find(p => p.id === step.at) : null, x = who ? who.x : step.at[0], y = who ? who.y : step.at[1], label = who ? who.name : step.at[2];
  stPlaceNow = { id: ch.id, i, people, who: who ? who.id : '', x, y }; stPlaceTok++;
  const top = who ? Math.max(118, y - Town3D.heightAt(y) * (who.rel || 0.95) - 26) : y - 6, lost = G.lost[ch.id] || 0;
  $('screen').innerHTML = stBar(ch) + '<div class="win goalbar"><b>Next:</b> ' + esc(step.goal) + '. <span class="gold">Click ' + esc(label.replace(/^The /, 'the ')) + '.</span>' + (step.kind === 'fight' && lost ? ' <small>The monsters are a little weaker now.</small>' : '') + '</div>' +
    '<div class="node spot goal" style="left:' + x + 'px;top:' + top + 'px" onclick="stPlaceGo()"><i></i><span>' + esc(label) + '</span></div>' +
    '<div class="walkbtns"><button class="inline primary" onclick="stPlaceGo()">Go there</button><button class="inline" onclick="stRest()">Rest (free)</button>' + (solo ? '' : '<button class="inline" onclick="showMap()">Back to the map</button>') +
    '<button class="inline" onclick="stMenu()">Menu</button></div><div id="walkName" class="win"></div>';
}
/* what the people of a chapter say when they are clicked and it is not their part: each different line once (voice files <chapter>_idle_<n>) */
const stIdles = ch => Object.keys(ch.people || {}).map(k => ch.people[k].idle).filter((t, i, a) => t && a.indexOf(t) === i);
/* the list with one big button, for the part that is on screen (and back: stShow) */
function stMenu() { window.stMenuOnce = true; try { stShow(stNow); } finally { window.stMenuOnce = false; } }
/* walk to the thing or the person of this part, then begin the part */
function stPlaceGo() {
  const p = stPlaceNow, tok = stPlaceTok; if (!stPlaceOn() || p.going) return; p.going = true; sound('step');
  const then = () => { if (tok !== stPlaceTok || !stPlaceOn() || p.done) return; p.done = true; stDo(); };
  const person = p.who && Town3D.people.find(q => q.id === p.who);
  if (person) Town3D.standBy(person, then); else Town3D.walkTo(p.x, p.y + 16, then);
  setTimeout(then, 9000);                                              // the walk was held up (the window is hidden): begin anyway
}
/* a click in the place (js/townwalk.js): the person of this part begins it; another person says their line; the ground is walked on */
function stPlaceClick(hit, x, y) {
  const p = stPlaceNow; if (!stPlaceOn() || p.going) return;
  if (!hit) return Town3D.walkTo(x, y);
  if (hit.id === p.who) return stPlaceGo();
  const def = p.people.find(q => q.id === hit.id), ch = STORIES[p.id], tok = stPlaceTok;
  let said = false; const say = () => {
    if (said || tok !== stPlaceTok || !stPlaceOn() || p.going) return; said = true;
    if (!def || !def.idle) return toast('Next: ' + ch.steps[p.i].goal + '.');
    playLines([Object.assign(stV(ch.id + '_idle_' + stIdles(ch).indexOf(def.idle)), { w: def.speaker, t: def.idle })], ch.places[ch.steps[p.i].place].bg, () => stShow(p.id));
    story.over3d = true; Town3D.blur(!!PORTRAITS[def.speaker]); Town3D.with(hit.id); const k = Town3D.kaiPos; Town3D.focus((k.x + hit.x) / 2, Math.min(k.y, hit.y) - Town3D.heightAt(hit.y) * 0.45, 1.45);
  };
  Town3D.standBy(hit, say); setTimeout(say, 9000);                    // the walk was held up: they speak anyway
}

/* --- the Party screen and the quest log --- */
const stPartyList = () => (G.solo ? G.party.filter(m => !stOut(G, m.id)) : G.party);
function stPartyNote() {
  if (!G) return ''; stState();
  if (G.solo) return '<p class="small">This is ' + esc(stName(G.solo.hero)) + '\'s own story. Kai and the others are waiting at ' + esc(NODES[G.node].name) + ', with everything they have.</p>';
  const away = Object.keys(G.gone).filter(id => G.gone[id]);
  return away.length ? '<p class="small">' + away.map(id => esc(stName(id))).join(' and ') + ' ' + (away.length > 1 ? 'have' : 'has') + ' gone ahead, and will be back when the party needs them.</p>' : '';
}
function stQuestHtml() {
  if (!G) return ''; stState(); const list = Object.keys(STORIES).map(k => STORIES[k]); let h = '<h3>Hero stories</h3>';
  const on = list.filter(c => G.flags[c.id + '_open'] && !G.flags[c.id + '_done']), done = list.filter(c => G.flags[c.id + '_done']), open = list.filter(c => c.start && stCanStart(c));
  if (on.length) h += '<table class="list">' + on.map(c => '<tr><td><b>' + esc(c.name) + '</b><br><small>' + esc((c.steps[G.chap[c.id] || 0] || {}).goal || '') + '</small></td><td><small>' + (c.spot ? 'Go to ' + esc(SIDE[c.spot].name) + ' on the map.' : '') + '</small></td></tr>').join('') + '</table>';
  if (open.length) h += '<p class="small">' + open.map(c => esc(c.start.hint)).join(' &nbsp;&middot;&nbsp; ') + '</p>';
  if (done.length) h += '<p>' + done.map(c => esc(c.name) + ' &#10003;').join(' &nbsp;&middot;&nbsp; ') + '</p>';
  return on.length || open.length || done.length ? h : '';
}
/* the Story scenes viewer (js/cutscene.js): every scene of a chapter has a title; a question's pieces are shown as one scene */
function stTitles(titles, next, pieces) {
  if (typeof SCENE_TITLES !== 'undefined') Object.assign(SCENE_TITLES, titles);
  if (typeof SCENE_NEXT !== 'undefined') Object.assign(SCENE_NEXT, next);
  if (typeof SCENE_PIECES !== 'undefined') pieces.forEach(p => { if (!SCENE_PIECES.includes(p)) SCENE_PIECES.push(p); });
}
/* monsters of the hero stories: a Book One or Book Two picture with another name (a stronger form), or a new painting */
function stFoe(id, spec, artFrom, size) {
  ENEMIES[id] = Object.assign({ hp: 100, atk: 10, xp: 0, gil: 0, drop: null }, spec);
  if (artFrom && ART[artFrom]) ART[id] = Object.assign({}, ART[artFrom], size ? { h: Math.round(ART[artFrom].h * size) } : {});
}
/* ============================================ END OF PART A ====================================================== */

/* ==================================================================================================================
   PART B: BOOK ONE. Lyra's chapter (ids ly_) and Ren's chapter (ids rn_).

   LYRA: THE TWO FLAMES      played WITH the whole party, on a side road. Opens when Lyra has joined and the Water
                             Shrine is awake (flags lyra, shrine1). Bram in Tidewatch starts it. A new place appears on
                             the map of the Sunken Coast: Ember Light, the old lighthouse.
   REN: THE LONG WATCH       a SWITCH chapter: the game follows Ren alone to Greywatch Post, with old Sergeant Bors as
                             his companion, and comes back to Kai when it is told. Opens when the Metal Shrine is awake
                             (flag shrine3). Captain Hale in Ironhold starts it. Ren comes back at once, in a fight at
                             the gate of Ironhold, so Book One never has fewer than three heroes on the road.
   Both cope with a party that has sailed back from Book Two at level 30 or more: every fight is sized when it starts.
   ================================================================================================================== */

/* ---------- B1. pictures, people, places ---------- */
Object.assign(BACKGROUNDS, { ly_light: 'ly_bg_light', ly_lamp: 'ly_bg_lamp', rn_post: 'rn_bg_post' });
/* until a background is painted, a Book One picture stands in for it */
const ST_BG_STANDIN = { ly_light: 'bg_ruins', ly_lamp: 'bg_shrine', rn_post: 'bg_peaks' };
if (typeof Image !== 'undefined') Object.keys(ST_BG_STANDIN).forEach(k => { const im = new Image(); im.onerror = () => { BACKGROUNDS[k] = ST_BG_STANDIN[k]; }; im.src = 'art/' + BACKGROUNDS[k] + '.png'; });
Object.assign(ART, {
  rn_bors: { file: 'rn_bors_cut', h: 200, face: [0.54, 0.085, 0.24] },
  ly_moth: { file: 'ly_moth_cut', h: 150, face: [0.24, 0.52, 0.3], hover: true },
  ly_snuffer: { file: 'ly_snuffer_cut', h: 270, face: [0.36, 0.44, 0.2], hover: true }
});
Object.assign(PORTRAITS, { Bors: 'rn_bors' });

/* monsters. scale: see stScale() in part A. None of them puts a status on a hero. */
stFoe('ly_soot', { name: 'Soot Imp', el: 'Fire', spd: 12, tint: '#8a8f98', scale: { hp: 6, atk: 0.12, xp: 0.07, gil: 20 } }, 'imp');
stFoe('ly_moth', { name: 'Snuffer Moth', el: 'Metal', spd: 14, flying: true, scale: { hp: 5, atk: 0.11, xp: 0.07, gil: 20 } });
stFoe('ly_snuffer', { name: 'The Great Snuffer', el: 'Metal', spd: 10, flying: true, boss: true, scale: { hp: 34, atk: 0.18, sp: 0.28, xp: 0.5, gil: 120 },
  special: { name: 'Lights Out', power: 100, chance: 0.3, color: '#cfd6e6' } });
stFoe('rn_digger', { name: 'Rusted Digger', el: 'Metal', spd: 6, armoured: true, tint: '#b5651d', scale: { hp: 6, atk: 0.1, xp: 0.12, gil: 40 } }, 'golem');
stFoe('rn_imp', { name: 'Coat Imp', el: 'Water', spd: 12, tint: '#6aa8ff', scale: { hp: 3, atk: 0.05, xp: 0.06, gil: 20 } }, 'imp');
stFoe('rn_nine', { name: 'Old Number Nine', el: 'Metal', spd: 6, armoured: true, boss: true, tint: '#8a6a4a', scale: { hp: 15, atk: 0.08, sp: 0.16, xp: 0.5, gil: 120 },
  special: { name: 'Rock Slide', power: 100, chance: 0.25, color: '#c9d1d9' } }, 'golem', 1.4);
stFoe('rn_road', { name: 'Road Golem', el: 'Metal', spd: 6, armoured: true, scale: { hp: 7, atk: 0.13, xp: 0.08, gil: 25 } }, 'golem');

/* the new place of Lyra's chapter, on the map of the Sunken Coast. kind 'story': sideEnter() hands it to stShow(). */
SIDE.ly_light = { region: 1, name: 'Ember Light', pos: [828, 232], kind: 'story', story: 'ly', needs: 'coast', bg: 'ly_light', intro: [],
  when: () => !!G.flags.ly_open, reward: {} };

/* ---------- B2. LYRA: THE TWO FLAMES ---------- */
Object.assign(SCENES, {
  /* Bram, the harbour watchman, has a letter */
  ly_start: { bg: 'tidewatch', lines: [
    { w: 'Bram', t: 'Lyra! A boat from the academy left this for you. Red wax and gold string. I did not open it. A watchman never opens other people\'s letters.' },
    { w: 'Lyra', t: 'Oh no. It is the Choosing letter.' },
    { w: 'Kai', t: 'The what?' },
    { w: 'Lyra', t: 'A flame mage learns two things: fire that burns, and fire that mends. At the end, the academy makes you choose one. Power, or healing. Then you give the other one up.' },
    { w: 'Kai', t: 'Give it up? Why?' },
    { w: 'Lyra', t: 'They say a mage with two flames has two half flames. I have put this letter off for a year.' },
    { w: 'Bram', t: 'There is more bad news, I am afraid. The fog came in this morning, and four fishing boats are still out. And the old lighthouse has been dark for years.' },
    { w: 'Lyra', t: 'Ember Light. I know it. I was born there.' },
    { w: '', t: 'Lyra looked at the letter. Then she looked at the fog. Then she put the letter inside her hat.' },
    { w: 'Lyra', t: 'The Choosing can wait. The boats cannot. Come on. I will show you where my fire comes from.' },
    { w: 'Ren', t: 'A lighthouse with no light is a gate with no guard. I am coming too.', has: 'ren' }
  ] },
  ly_light: { bg: 'ly_light', lines: [
    { w: '', t: 'On a rock at the far end of the coast stood a tall white lighthouse. Its lamp was dark, and its door hung open.', cam: [520, 200, 1.25, 4200] },
    { w: 'Lyra', t: 'My father kept this light. One night, when I was five, a storm blew the lamp out. His boat was still at sea.' },
    { w: 'Lyra', t: 'I was too small to reach the oil. So I held up my hands and wished as hard as I could. And there was fire.' },
    { w: 'Kai', t: 'Your first spell.' },
    { w: 'Lyra', t: 'My first light. I did not want to burn anything. I wanted my father to find his way home. And he did.' },
    { w: 'Ren', t: 'A fire lit to bring someone home. That is a good start for a mage.', has: 'ren' },
    { w: 'Lyra', t: 'The academy says that was a healing wish in the shape of a fire, and that I must pick which one it was. I never could.' },
    { w: '', t: 'High above, something grey and soft bumped against the lamp room window. Then another. Then a great many.' },
    { w: 'Lyra', t: 'Snuffer moths. They eat light. No wonder the lamp is dark. Up the stairs, everyone. And mind the third step. It was always loose.' }
  ] },
  ly_lamp: { bg: 'ly_lamp', lines: [
    { w: '', t: 'The lamp room was round, with glass all the way around it. In the middle stood the great lamp, cold and dusty. Beside it stood two small bronze bowls.' },
    { w: 'Lyra', t: 'My practice bowls! Father made them when the academy first wrote. One for the flame that burns. One for the flame that mends.' },
    { w: 'Kai', t: 'And you practised with both.' },
    { w: 'Lyra', t: 'Every night. The red one for power. The gold one for healing. I was meant to grow out of one of them.' },
    { w: '', t: 'Lyra lit both bowls. A red flame, tall and loud. A gold flame, small and steady.', fx: 'glow', snd: 'awaken' }
  ] },
  ly_q1ask: { bg: 'ly_lamp', lines: [
    { w: 'Lyra', t: 'Before I light the big lamp, I must say what a fire needs. Father made me say it every night. Help me, Kai. It has been a long time.' }
  ] },
  ly_q1right: { bg: 'ly_lamp', lines: [
    { w: 'Lyra', t: 'Fuel, air and heat. That is it! And the moths have been shutting out the air with their wings. Clever, horrible, fluffy things.' },
    { w: 'Kai', t: 'So the lamp is not broken. It only needs room to breathe.' }
  ] },
  ly_q1wrong: { bg: 'ly_lamp', lines: [
    { w: 'Lyra', t: 'Hmm. No, that is not how Father said it. Think of a candle under a glass. What does it run out of?' }
  ] },
  ly_preSnuffer: { bg: 'ly_lamp', lines: [
    { w: '', t: 'The glass shook. Outside the window hung a moth as big as a fishing boat, with wings like grey blankets and a face like a sleepy owl.', fx: 'shake', cast: [{ k: 'ly_snuffer', x: 520, y: 470, h: 420, from: 'fade' }] },
    { w: 'Lyra', t: 'The Great Snuffer. It is rather sweet, for something that eats lighthouses.' },
    { w: 'Kai', t: 'It is looking at your two flames.' },
    { w: 'Lyra', t: 'Then it can have the red one, right on the nose. Its wing dust is Metal, and Fire melts Metal.' },
    { w: 'Lyra', t: 'But when it claps its wings, every light goes out at once. I will mend what I can. GUARD when it lifts them.' }
  ] },
  ly_postSnuffer: { bg: 'ly_lamp', lines: [
    { w: '', t: 'The Great Snuffer sneezed out a cloud of silver dust, turned round twice, and flew off over the sea to look for an easier supper.' },
    { w: 'Lyra', t: 'Go and eat the moon! It is bigger than my lamp, and nobody needs it tonight.' }
  ] },
  ly_choice: { bg: 'ly_lamp', lines: [
    { w: '', t: 'The lamp room was quiet. The red flame and the gold flame burned side by side.' },
    { w: 'Lyra', t: 'Here it is, then. The big lamp takes one flame. So does the academy. Power, or healing.' }
  ] },
  ly_red: { bg: 'ly_lamp', lines: [
    { w: '', t: 'Lyra lifted the red bowl. The gold flame shrank down to a spark.' },
    { w: 'Lyra', t: 'With this I could melt the Iron Peaks. And the next time you fell down, I could do nothing but watch.' },
    { w: 'Lyra', t: 'No. Not like that. Ask me again.' }
  ] },
  ly_gold: { bg: 'ly_lamp', lines: [
    { w: '', t: 'Lyra lifted the gold bowl. The red flame sank low and sulked.' },
    { w: 'Lyra', t: 'With this I could mend anything. And when the monsters came, I could only say sorry to them, very nicely.' },
    { w: 'Lyra', t: 'No. Not that either. Ask me again.' }
  ] },
  ly_both: { bg: 'ly_lamp', lines: [
    { w: 'Lyra', t: 'Both. Of course it is both. Fuel, air and heat. It was never two fires. It was one fire, doing two jobs.' },
    { w: 'Lyra', t: 'The night I was five, I did not choose. I only wanted someone to come home.' }
  ] },
  /* the evolution */
  ly_evolve: { bg: 'ly_lamp', lines: [
    { w: '', t: 'Lyra tipped both bowls into the great lamp. Red and gold ran together, and the lamp roared awake.', fx: ['flash', 'glow'], snd: 'awaken' },
    { w: '', t: 'Light swung out over the sea like a long warm arm. Far off in the fog, a horn answered. Then another. Four boats turned for home.', bg: 'ly_light', cam: [640, 170, 1.3, 5000], fx: 'day' },
    { w: '', t: 'The light ran back along its own beam and poured over Lyra. Her red robe caught it, and kept it.', bg: 'ly_lamp', cam: [480, 250, 1.16, 6000], fx: ['flash', 'glow'], snd: 'evolve', art: { Lyra: 'lyra_evo' },
      cast: [{ k: 'lyra_evo', x: 480, y: 523, h: 500, from: 'fade' }] },
    { w: '', t: 'Lyra evolved: Lightkeeper. Her Fire is stronger, Water hurts her less, and she has a new finishing move: Lighthouse Blaze.' },
    { w: 'Kai', t: 'Your hat is glowing.' },
    { w: 'Lyra', t: 'Do not look at me like that. It suits me. I said so first.' },
    { w: 'Lyra', t: 'I am going to write back to the academy. One line. "I choose fire. All of it."' },
    { w: 'Ren', t: 'They will not like that.', has: 'ren' },
    { w: 'Lyra', t: 'Then they can come and tell me so. It is a long way, and I have a very bright lamp.', has: 'ren' }
  ] },
  ly_home: { bg: 'tidewatch', lines: [
    { w: 'Bram', t: 'Four boats, all home, and every hand counted! The light came on just as we were starting to fear the worst.' },
    { w: 'Bram', t: 'The fishers want you to have these. And Lyra, the lighthouse door needs a keeper\'s name on it. Shall I write yours?' },
    { w: 'Lyra', t: 'Write "Lyra, when she is home." And leave the door open. It always was.' }
  ] }
});
stAdd({
  id: 'ly', hero: 'lyra', book: 1, mode: 'party', name: 'Lyra: The Two Flames', bg: 'ly_light', spot: 'ly_light',
  opens: () => !!G.flags.lyra && !!G.flags.shrine1,
  start: { town: 'tidewatch', person: 'bram', offer: 'Lyra, a boat from the academy left a letter for you. And there is trouble out in the fog. Have you a moment?',
    yes: 'What is it, Bram?', button: 'Bram has a letter for Lyra', hint: 'Bram in Tidewatch has a letter for Lyra' },
  startScene: 'ly_start', endScene: 'ly_home',
  /* the places the party walks in: the rock of the lighthouse, and the lamp room at the top */
  places: { light: { bg: 'ly_light', start: [300, 490] }, lamp: { bg: 'ly_lamp', start: [300, 490] } },
  questions: {
    ly_q1: { q: 'What three things does a fire need, to keep burning?', a: ['Fuel, air and heat', 'Fuel, water and wind', 'Wood, smoke and light', 'Oil, glass and a wish'],
      why: 'A fire needs something to burn, air to breathe, and enough heat to keep going. Take one of the three away and the fire goes out. A candle snuffer works by shutting out the air.' }
  },
  steps: [
    { kind: 'scene', scene: 'ly_light', place: 'light', at: [512, 352, 'The lighthouse door'], label: 'Walk up to the lighthouse', goal: 'Go to Ember Light, the old lighthouse where Lyra was born' },
    { kind: 'fight', foes: ['ly_soot', 'ly_moth', 'ly_moth'], place: 'light', at: [512, 352, 'The lighthouse stairs'], label: 'Climb the lighthouse stairs', goal: 'Clear the snuffer moths off the lighthouse stairs' },
    { kind: 'scene', scene: 'ly_lamp', bg: 'ly_lamp', place: 'light', at: [512, 352, 'The top of the stairs'], label: 'Step into the lamp room', goal: 'Reach the lamp room at the top' },
    { kind: 'ask', q: 'ly_q1', scene: 'ly_q1ask', who: 'Lyra', right: 'ly_q1right', wrong: 'ly_q1wrong', bg: 'ly_lamp', place: 'lamp', at: [424, 356, 'The bronze bowls'], label: 'Help Lyra remember what a fire needs', goal: 'Help Lyra remember what a fire needs' },
    { kind: 'fight', foes: ['ly_snuffer', 'ly_soot'], boss: true, pre: 'ly_preSnuffer', post: 'ly_postSnuffer', bg: 'ly_lamp', place: 'lamp', at: [810, 372, 'The lamp room window'], label: 'Face the Great Snuffer', goal: 'Drive the Great Snuffer away from the lamp' },
    { kind: 'choose', scene: 'ly_choice', who: 'Lyra', ask: 'Kai. You have seen me use both. Which one is me?', bg: 'ly_lamp', place: 'lamp', at: [556, 356, 'The two flames'], label: 'Lyra must choose her flame', goal: 'Help Lyra choose: power, or healing',
      options: [{ t: 'The red flame. Power.', scene: 'ly_red' }, { t: 'The gold flame. Healing.', scene: 'ly_gold' }, { t: 'Both. It is one fire.', scene: 'ly_both', ok: true }] },
    { kind: 'evolve', scene: 'ly_evolve', bg: 'ly_lamp', place: 'lamp', at: [490, 362, 'The great lamp'], label: 'Light the great lamp', goal: 'Light the great lamp and bring the boats home' }
  ],
  reward: { gilPerLevel: 150, items: { hiether: 2, elixir: 1 }, mats: { ember: 3 } }
});

/* ---------- B3. REN: THE LONG WATCH ---------- */
Object.assign(SCENES, {
  /* the goodbye, at the gate of Ironhold */
  rn_start: { bg: 'ironhold', lines: [
    { w: 'Hale', t: 'Guard Ren. Stand straight. I have a thing to say, and I have waited weeks to say it.' },
    { w: 'Ren', t: 'Captain.' },
    { w: 'Hale', t: 'You went into the forest with a patrol. You walked out alone, and you did not come back to your post. You went off with a boy and a sword.' },
    { w: 'Lyra', t: 'And a very good mage.', has: 'lyra' },
    { w: 'Hale', t: 'Greywatch Post has stood empty since that day. Its bell has not rung once. The miners on the pass have had no warning of anything.' },
    { w: 'Ren', t: 'I swore the gate oath. "I hold my post until I am relieved." Nobody relieved me. I broke it, Captain. I know I did.' },
    { w: 'Kai', t: 'He broke it to help me. If there is a price, I will share it.' },
    { w: 'Hale', t: 'That is kind, and it is not how an oath works. Nobody can keep it for him. One night at Greywatch, alone, bell to bell. That closes it.' },
    { w: 'Ren', t: 'Kai. I have to do this by myself. It is one night.' },
    { w: 'Lyra', t: 'One night. We will be at Tam\'s inn, eating your share of the pie. Go on.', has: 'lyra' },
    { w: 'Kai', t: 'We will be here when the bell rings.' },
    { w: '', t: 'Ren shook Kai\'s hand, took his spear, and walked out of the north gate alone.', cast: [{ k: 'ren', x: 700, y: 480, h: 190, from: 'left' }], cam: [640, 260, 1.15, 4000] }
  ] },
  rn_post: { bg: 'rn_post', lines: [
    { w: '', t: 'Greywatch Post was a small stone tower on a cold shoulder of the mountain. Its door was shut. Smoke rose from its chimney.', cam: [520, 220, 1.2, 4200] },
    { w: 'Ren', t: 'Smoke? The post is empty. It has been empty since I left it.' },
    { w: 'Bors', t: 'Empty! Do I look empty to you, lad? Wipe your boots.' },
    { w: '', t: 'In the doorway stood an old man with a stiff arm, a grey moustache and a soup ladle.', cast: [{ k: 'rn_bors', x: 620, y: 480, h: 230, from: 'fade' }] },
    { w: 'Ren', t: 'Sergeant Bors? You retired ten years ago.' },
    { w: 'Bors', t: 'And I came back the day I saw this chimney cold. Somebody had to keep the fire in. A post with no fire is only a pile of stones.' },
    { w: 'Ren', t: 'You have kept my watch. All this time.' },
    { w: 'Bors', t: 'I have kept the soup. The watch is a young man\'s job. I cannot ring the bell with this arm, and my knees will not climb the ladder. The bell is yours, lad. It always was.' },
    { w: 'Ren', t: 'Then I will start where I stopped. What is on the pass tonight?' },
    { w: 'Bors', t: 'A rusty old digger from the mine has been bumping into the wall since noon. Go and tell it we are closed.' }
  ] },
  rn_gate: { bg: 'rn_post', lines: [
    { w: '', t: 'Ren had only just shut the gate when someone knocked on it. Three knocks, very polite.' },
    { w: 'Stranger', t: 'Open up, guard! I am the relief from Ironhold. Captain Hale sent me to take over. You can go home to your friends.' },
    { w: '', t: 'Ren\'s heart jumped. Relieved! The oath closed, the night over, a warm inn.' },
    { w: 'Bors', t: 'Hm. Hale did not say one word to me about any relief.' },
    { w: 'Stranger', t: 'It was decided in a hurry. Here is my order, with the captain\'s seal on it. Now tell me tonight\'s watchword, quickly, so that I can write it in the book.' },
    { w: 'Ren', t: 'He wants the watchword from me. And he is in a great hurry.' }
  ] },
  rn_q1right: { bg: 'rn_post', lines: [
    { w: 'Ren', t: 'The watchword is for you to tell me. It is not for me to tell you. And I will check your order with the captain myself. By the bell: two rings for a question.' },
    { w: '', t: 'Ren rang the bell twice. Far below, in Ironhold, a lamp flashed back. One, two, three.', snd: 'save' },
    { w: 'Bors', t: 'Three flashes. That means "no relief was sent". Ha!' },
    { w: '', t: 'The stranger\'s coat fell open. Under it were six harpy feathers, and a very embarrassed imp standing on another imp\'s shoulders.' },
    { w: 'Ren', t: 'You are two imps in a coat.' },
    { w: 'Bors', t: 'With a forged seal! Now I have seen everything. Ring the bell properly, lad. Their friends will not be far.' }
  ] },
  rn_q1wrong: { bg: 'rn_post', lines: [
    { w: 'Bors', t: 'Stop, lad! A guard does not hand out the watchword. The one at the gate gives it to us. And a seal can be copied. Think again.' }
  ] },
  rn_soup: { bg: 'rn_post', lines: [
    { w: '', t: 'The imps ran off down the mountain, still arguing about whose idea the coat had been.' },
    { w: 'Bors', t: 'Soup?' },
    { w: 'Ren', t: 'Yes, please. Soup.' },
    { w: '', t: 'They sat on the wall with two bowls. The stars came out over the pass.', fx: 'night' },
    { w: 'Bors', t: 'You think you broke your oath because you are a bad guard.' },
    { w: 'Ren', t: 'I left my post.' },
    { w: 'Bors', t: 'You left one gate to guard a whole island. That is not running away, lad. That is a bigger post. But you did not say so to anyone. You just went. That is the part that itches.' },
    { w: 'Ren', t: 'Yes. That is exactly the part.' },
    { w: 'Bors', t: 'Then finish the night, and say it properly in the morning. Eat up. It is turnip.' },
    { w: '', t: 'Far up the pass, something very large began to walk. The soup shook in the bowls.', fx: 'shake', snd: 'storm' }
  ] },
  rn_preNine: { bg: 'rn_post', lines: [
    { w: '', t: 'Out of the dark came a mine machine as tall as the tower, with nine great rivets across its chest.', fx: 'shake', cast: [{ k: 'rn_nine', x: 560, y: 523, h: 470, from: 'fade' }] },
    { w: 'Bors', t: 'Old Number Nine. The first digger the mine ever built. It is walking straight for the miners\' camp, and we are the only wall in its way.' },
    { w: 'Ren', t: 'Ring for help.' },
    { w: 'Bors', t: 'I rang. Ironhold is an hour away. Until then, lad, the post is you.' },
    { w: 'Ren', t: '"I hold my post until I am relieved." Then I hold it. Stand behind me, Sergeant.' },
    { w: 'Bors', t: 'Behind you? I am beside you. I have a ladle.' },
    { w: '', t: 'Sergeant Bors fights beside Ren. He acts by himself: he throws his ladle, and he hands out hot soup to heal. GUARD when Old Number Nine is CHARGING.' }
  ] },
  rn_postNine: { bg: 'rn_post', lines: [
    { w: '', t: 'Old Number Nine stopped. It sat down in the snow with a long hiss of steam, like a tired old horse, and did not get up again.' },
    { w: '', t: 'The sun came up over the Iron Peaks. And up the road from Ironhold came Captain Hale, with ten guards behind her.', fx: 'day', cam: [480, 200, 1.2, 4200] }
  ] },
  /* the evolution */
  rn_evolve: { bg: 'rn_post', lines: [
    { w: 'Hale', t: 'Guard Ren. Report.' },
    { w: 'Ren', t: 'One digger turned back. Two imps in a coat sent home. Old Number Nine stopped at the wall. The miners are safe. The post was held all night, Captain. Bell to bell.' },
    { w: 'Hale', t: 'Then hear me. Guard Ren, you are relieved.' },
    { w: '', t: 'Ren had waited a long time to hear those four words. He found that he had to sit down.' },
    { w: 'Ren', t: 'Captain. I should have asked before I went with Kai. I am asking now. The whole island needs guarding, and after it, whatever lies across the sea. Let me go. Properly, this time.' },
    { w: 'Hale', t: 'You may not have the gate oath back. It is too small for you now. Kneel. This one is older.' },
    { w: 'Hale', t: '"I guard the road, and all who walk it. My post is wherever they are."' },
    { w: 'Ren', t: 'I guard the road, and all who walk it. My post is wherever they are.' },
    { w: '', t: 'Hale took the white mantle of the road guard from her own shoulders and laid it on his. The Greywatch bell rang by itself, once.', cam: [480, 250, 1.16, 6000], fx: ['flash', 'glow'], snd: 'evolve', art: { Ren: 'ren_evo' },
      cast: [{ k: 'ren_evo', x: 480, y: 523, h: 510, from: 'fade' }] },
    { w: '', t: 'Ren evolved: Roadguard. His Metal is stronger, Fire hurts him less, and he has a new finishing move: Oath Lance.' },
    { w: 'Bors', t: 'Very fine. Very shiny. Next time, wipe your boots before you kneel.' },
    { w: 'Ren', t: 'Thank you, Sergeant. For the fire. And for the soup.' },
    { w: 'Bors', t: 'It was turnip. Nobody thanks me for turnip. Go on, lad. Your friends are waiting.' }
  ] },
  /* Ren comes back: the gate of Ironhold, the same morning */
  rn_return: { bg: 'ironhold', lines: [
    { w: '', t: 'That same morning, at the north gate of Ironhold, the road began to shake.', fx: 'shake' },
    { w: 'Lyra', t: 'Kai! Golems on the road, and they are coming this way!', has: 'lyra' },
    { w: 'Kai', t: 'The guards all went up to Greywatch with the captain. There is nobody at the gate but us.' },
    { w: 'Lyra', t: 'I do not like those numbers.', has: 'lyra' },
    { w: '', t: 'A bell rang, high above the town. A spear came down out of the morning sky and stood humming in the road, between the golems and the gate.', fx: 'flash', snd: 'awaken' },
    { w: 'Ren', t: 'I guard the road, and all who walk it. And you are standing on a road.', art: { Ren: 'ren_evo' }, cast: [{ k: 'ren_evo', x: 640, y: 500, h: 300, from: 'right' }] },
    { w: 'Lyra', t: 'Ren! You are wearing a cloak! When did you get a cloak?', has: 'lyra' },
    { w: 'Ren', t: 'It is a mantle. I will tell you at the inn. Is there any pie left?' },
    { w: 'Lyra', t: 'Fight first.', has: 'lyra' },
    { w: '', t: 'Ren is back, as the Roadguard. His FINISHER is ready: use it to try his new finishing move, Oath Lance.' }
  ] },
  rn_after: { bg: 'ironhold', lines: [
    { w: 'Lyra', t: 'There is no pie left. I am sorry. I was worried, and I eat when I am worried.', has: 'lyra', art: { Ren: 'ren_evo' } },
    { w: 'Ren', t: 'Then you owe me a pie. I am a road guard now. I will remember.', art: { Ren: 'ren_evo' } },
    { w: 'Kai', t: 'Welcome back, Ren.' }
  ] }
});
stAdd({
  id: 'rn', hero: 'ren', book: 1, mode: 'switch', name: 'Ren: The Long Watch', bg: 'rn_post',
  opens: () => !!G.flags.ren && !!G.flags.shrine3,
  start: { town: 'ironhold', person: 'hale', offer: 'Is Guard Ren with you? I have a word to say to him, about a post he left and an oath he swore. It will take him one night, alone.',
    yes: 'Ren is here, Captain', button: 'Captain Hale wants a word with Ren', hint: 'Captain Hale in Ironhold wants a word with Ren' },
  startScene: 'rn_start',
  /* Greywatch Post: Ren walks here by himself. Bors stands by his fire from the second part on; Captain Hale comes in the morning. */
  places: { post: { bg: 'rn_post', start: [300, 492] } },
  people: {
    bors: { name: 'Sergeant Bors', speaker: 'Bors', art: 'rn_bors', place: 'post', x: 668, y: 392, rel: 0.98, from: 1, idle: 'The soup is on, lad. It will keep. The pass will not: go and see to it.' },
    hale: { name: 'Captain Hale', speaker: 'Hale', art: 'hale', place: 'post', x: 176, y: 424, rel: 0.98, from: 5 }
  },
  meanwhile: 'Kai and the others wait in Ironhold.', backText: 'Now, at the gate of Ironhold...', them: 'him',
  /* the companion of the two last fights */
  ally: { key: 'rn_bors', name: 'Sergeant Bors', art: 'rn_bors', el: 'Metal', spd: 9, hit: 0.6, heal: 0.12, every: 3, moves: ['throws his soup ladle', 'hands Ren a bowl of hot soup'] },
  questions: {
    rn_q1: { q: 'A stranger at your gate says he has come to take over. He shows an order with a seal, and he asks YOU for the secret watchword. What does a careful guard do?',
      a: ['Keep the watchword secret, and check with Captain Hale in a way you already trust', 'Tell him the watchword, because the order has a seal', 'Tell him half of the watchword, to be safe', 'Open the gate first, and ask questions inside'],
      why: 'A secret word is never given to someone who asks for it. The one at the gate must give it. And a seal can be copied, so you check with the real sender in a way you already trust, never through the stranger.' }
  },
  steps: [
    { kind: 'scene', scene: 'rn_post', place: 'post', at: [545, 362, 'The tower door'], label: 'Climb to Greywatch Post', goal: 'Climb to Greywatch Post, the guard post Ren left behind' },
    { kind: 'fight', foes: ['rn_digger'], place: 'post', at: [170, 366, 'The wall'], label: 'Walk the wall', goal: 'Turn the Rusted Digger away from the wall. Ren\'s spear goes through armour' },
    { kind: 'ask', q: 'rn_q1', scene: 'rn_gate', who: 'Stranger', by: 'Ren', right: 'rn_q1right', wrong: 'rn_q1wrong', place: 'post', at: [405, 364, 'The gate'], label: 'Answer the knock at the gate', goal: 'Someone is knocking at the gate. Decide what a careful guard does' },
    { kind: 'fight', foes: ['rn_imp', 'rn_imp', 'rn_imp'], ally: true, post: 'rn_soup', place: 'post', at: [405, 364, 'The gate'], label: 'Ring the bell and hold the gate', goal: 'Hold the gate against the imps, with Sergeant Bors' },
    { kind: 'fight', foes: ['rn_nine'], ally: true, boss: true, pre: 'rn_preNine', post: 'rn_postNine', place: 'post', at: [846, 404, 'The road up the pass'], label: 'Stand in the road', goal: 'Hold the post against Old Number Nine until help comes' },
    { kind: 'evolve', scene: 'rn_evolve', place: 'post', at: 'hale', label: 'Report to Captain Hale', goal: 'Morning: report to Captain Hale' }
  ],
  reward: { gilPerLevel: 150, items: { hipotion: 2, kicrystal: 1 }, mats: { plate: 3 } },
  /* the way back: at once, in a fight at the gate of Ironhold with all three heroes */
  ret: { now: () => true, at: () => false, scene: 'rn_return', foes: ['rn_road', 'rn_road', 'rn_road'], after: 'rn_after' }
});
/* the Story scenes viewer: a title for every scene; a question and its right answer are shown as one scene */
stTitles({ ly_start: 'Lyra: a letter from the academy', ly_light: 'Lyra: Ember Light', ly_lamp: 'Lyra: the lamp room', ly_q1ask: 'Lyra: what a fire needs', ly_preSnuffer: 'Lyra: the Great Snuffer',
  ly_postSnuffer: 'Lyra: the Snuffer flies off', ly_choice: 'Lyra: two flames, and both', ly_red: 'Lyra: the red flame alone', ly_gold: 'Lyra: the gold flame alone', ly_evolve: 'Lyra evolves: Lightkeeper', ly_home: 'Lyra: the boats come home',
  rn_start: 'Ren: the gate oath', rn_post: 'Ren: Greywatch Post', rn_gate: 'Ren: a knock at the gate', rn_soup: 'Ren: soup on the wall', rn_preNine: 'Ren: Old Number Nine', rn_postNine: 'Ren: sunrise on the pass',
  rn_evolve: 'Ren evolves: Roadguard', rn_return: 'Ren: back on the road', rn_after: 'Ren: a pie is owed' },
  { ly_q1ask: 'ly_q1right', ly_choice: 'ly_both', rn_gate: 'rn_q1right' }, ['ly_q1right', 'ly_q1wrong', 'ly_both', 'rn_q1right', 'rn_q1wrong']);
